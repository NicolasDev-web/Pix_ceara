/* Mapa do estado em 3D (Three.js). Cada município é um polígono no chão e,
   quando a cena pede, uma coluna cuja altura é um número.
   Se o aparelho não tiver WebGL, cai para um mapa plano em SVG (mesma interface). */
(function () {
  const { geo } = window.PIX;
  const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Projeção: o estado cabe numa caixa de 100 x 122 "unidades de mapa" (o Ceará a preenche;
  // estados mais largos ocupam a largura toda e ficam mais baixos).
  const projecao = d3.geoMercator().fitExtent([[-50, -61], [50, 61]], geo);
  const caminho = d3.geoPath(projecao);
  const [[bx0, by0], [bx1, by1]] = caminho.bounds(geo);
  const centro = new Map(); // id -> [x, z] no mundo 3D
  let areaTotal = 0;
  geo.features.forEach((f) => {
    const [x, y] = caminho.centroid(f);
    centro.set(f.properties.id, [x, y]);
    areaTotal += caminho.area(f);
  });
  // Largura das colunas proporcional ao tamanho médio de um município no mapa
  // (referência: Ceará, 38 unidades² por município = escala 1).
  const escalaColuna = Math.min(2, Math.max(0.4, Math.sqrt(areaTotal / Math.max(geo.features.length, 1) / 38)));

  const dist2 = (a, b) => (a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2;
  const COR_FUNDO = '#EEF3F0';
  const COR_CHAO = '#DCE9E5';

  // ---------------------------------------------------------------- 3D
  function criar3D(container, { aoPassar, aoClicar }) {
    let renderer;
    try {
      const teste = document.createElement('canvas');
      if (!(teste.getContext('webgl2') || teste.getContext('webgl'))) return null;
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch (e) {
      return null;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const cena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 1, 2000);
    camera.up.set(0, 1, 0); // ajustado a cada quadro: vertical do mundo (inclinado) ou norte (visto de cima)

    cena.add(new THREE.HemisphereLight(0xffffff, 0xcfdcd6, 0.62));
    const sol = new THREE.DirectionalLight(0xffffff, 0.5);
    sol.position.set(-60, 120, 80);
    cena.add(sol);

    // Tudo numa geometria só (chão) e numa malha instanciada (colunas): são 3 chamadas de desenho
    // por quadro em qualquer estado, mesmo em Minas Gerais, com 853 municípios.
    const porId = new Map();
    const ids = [];
    const pos = [];
    const linhas = [];
    geo.features.forEach((f) => {
      const id = f.properties.id;
      const poligonos = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
      const formas = poligonos.map((poli) => {
        const pts = (anel) => anel.map((c) => { const [x, y] = projecao(c); return new THREE.Vector2(x, -y); });
        const forma = new THREE.Shape(pts(poli[0]));
        poli.slice(1).forEach((b) => forma.holes.push(new THREE.Path(pts(b))));
        poli.forEach((anel) => {
          for (let i = 0; i < anel.length - 1; i++) {
            const [x1, y1] = projecao(anel[i]);
            const [x2, y2] = projecao(anel[i + 1]);
            linhas.push(x1, 0.04, y1, x2, 0.04, y2);
          }
        });
        return forma;
      });
      const g = new THREE.ShapeGeometry(formas).toNonIndexed();
      g.rotateX(-Math.PI / 2);
      const v0 = pos.length / 3;
      const arr = g.getAttribute('position').array;
      for (let i = 0; i < arr.length; i++) pos.push(arr[i]);
      g.dispose();
      porId.set(id, {
        k: ids.length, v0, v1: pos.length / 3,
        cor: new THREE.Color(COR_CHAO), corAlvo: new THREE.Color(COR_CHAO),
        corCol: new THREE.Color(0x0e8a7d), corColAlvo: new THREE.Color(0x0e8a7d),
        hAlvo: 0, h: 0, larg: 1.5 * escalaColuna, moveu: true,
      });
      ids.push(id);
    });

    // chão: cor por vértice; cada município ocupa uma faixa de vértices
    const gChao = new THREE.BufferGeometry();
    gChao.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const cores = new Float32Array(pos.length);
    gChao.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    const chao = new THREE.Mesh(gChao, new THREE.MeshBasicMaterial({ vertexColors: true }));
    cena.add(chao);
    const idDaFace = new Int32Array(pos.length / 9);
    function pintarChao(d) {
      for (let v = d.v0; v < d.v1; v++) { cores[3 * v] = d.cor.r; cores[3 * v + 1] = d.cor.g; cores[3 * v + 2] = d.cor.b; }
    }
    porId.forEach((d) => { pintarChao(d); idDaFace.fill(d.k, d.v0 / 3, d.v1 / 3); });

    // colunas: uma instância por município (escala zero quando não aparece)
    const cg = new THREE.BoxGeometry(1, 1, 1);
    cg.translate(0, 0.5, 0);
    const colunas = new THREE.InstancedMesh(cg, new THREE.MeshLambertMaterial({ color: 0xffffff }), Math.max(ids.length, 1));
    colunas.frustumCulled = false; // o r149 calcula o volume só da caixa na origem, não das instâncias
    const mtx = new THREE.Matrix4(), rot = new THREE.Quaternion(), vPos = new THREE.Vector3(), vEsc = new THREE.Vector3();
    function posicionarColuna(d) {
      const [cx, cz] = centro.get(ids[d.k]);
      const vis = d.h > 0.02 || d.hAlvo > 0.02;
      vPos.set(cx, 0.05, cz);
      if (vis) vEsc.set(d.larg, Math.max(d.h, 0.001), d.larg); else vEsc.set(0, 0, 0);
      colunas.setMatrixAt(d.k, mtx.compose(vPos, rot, vEsc));
      d.moveu = false;
    }
    porId.forEach((d) => { posicionarColuna(d); colunas.setColorAt(d.k, d.corCol); });
    cena.add(colunas);

    const gl = new THREE.BufferGeometry();
    gl.setAttribute('position', new THREE.Float32BufferAttribute(linhas, 3));
    cena.add(new THREE.LineSegments(gl, new THREE.LineBasicMaterial({ color: COR_FUNDO, transparent: true, opacity: 0.9 })));

    // câmera: ponto de mira + distância + ângulos, suavizados a cada quadro
    const cam = { x: 0, y: 0, z: 0, dist: 300, polar: 0.9, azim: 0 };
    let alvoCam = { x: 0, y: 0, z: 0, zoom: 1, polar: 0.9, azim: 0 };
    let deriva = false;
    let t0 = performance.now();
    let sujo = true;
    let largura = 1, altura = 1, distBase = 300;

    function medir() {
      largura = container.clientWidth || 1;
      altura = container.clientHeight || 1;
      renderer.setSize(largura, altura, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = largura / altura;
      camera.updateProjectionMatrix();
      const tg = Math.tan((camera.fov * Math.PI) / 360);
      // a câmera enquadra a caixa inteira (e não o estado), para todo estado ter a mesma folga
      // que o Ceará nas vistas inclinadas
      distBase = Math.max((61 * 1.04) / tg, (50 * 1.04) / (tg * camera.aspect));
      sujo = true;
    }
    new ResizeObserver(medir).observe(container);
    medir();

    function definirCamera(c) {
      const mira = (c.foco && centro.get(c.foco)) || [0, 0];
      alvoCam = { x: mira[0] + (c.dx || 0), y: c.y || 0, z: mira[1] + (c.dz || 0), zoom: c.zoom || 1, polar: c.polar, azim: c.azim || 0 };
      if (reduzMovimento) { Object.assign(cam, { x: alvoCam.x, y: alvoCam.y, z: alvoCam.z, polar: alvoCam.polar, azim: alvoCam.azim, dist: distBase / alvoCam.zoom }); }
      sujo = true;
    }

    function definirCena(cenaDef) {
      porId.forEach((d, id) => {
        d.corAlvo.set(cenaDef.chao.get(id) || COR_CHAO);
        const col = cenaDef.cols && cenaDef.cols.get(id);
        d.hAlvo = col ? col.h : 0;
        if (col) { d.corColAlvo.set(col.cor); d.larg = (col.larg || 1.5) * escalaColuna; }
        d.moveu = true;
      });
      deriva = !!cenaDef.deriva && !reduzMovimento;
      definirCamera(cenaDef.cam);
      definirRotulos(cenaDef.rotulos);
    }

    // rótulos HTML ancorados no topo das colunas
    const rotulosEl = document.createElement('div');
    rotulosEl.className = 'rotulos-mapa';
    container.appendChild(rotulosEl);
    let rotulos = [];
    let tRot;
    function definirRotulos(lista) {
      rotulosEl.classList.remove('on');
      rotulosEl.innerHTML = '';
      rotulos = (lista || []).filter((r) => porId.has(r.id)).map((r) => {
        const el = document.createElement('span');
        el.className = 'rotulo-mapa';
        el.textContent = r.texto;
        rotulosEl.appendChild(el);
        return { el, id: r.id };
      });
      clearTimeout(tRot);
      tRot = setTimeout(() => rotulosEl.classList.add('on'), reduzMovimento ? 0 : 1100);
      sujo = true;
    }
    const vtmp = new THREE.Vector3();
    function posicionarRotulos() {
      const postos = [];
      rotulos.forEach((r) => {
        const d = porId.get(r.id);
        const [cx, cz] = centro.get(r.id);
        vtmp.set(cx, d.h + 0.4, cz).project(camera);
        let x = (vtmp.x * 0.5 + 0.5) * largura, y = (-vtmp.y * 0.5 + 0.5) * altura;
        const w = r.el.offsetWidth || 60, h = r.el.offsetHeight || 20;
        // desvia para cima quando um rótulo cobriria outro
        for (let t = 0; t < 8; t++) {
          const bate = postos.some((q) => Math.abs(q.x - x) < (q.w + w) / 2 + 2 && Math.abs(q.y - y) < h + 3);
          if (!bate) break;
          y -= h + 4;
        }
        postos.push({ x, y, w, h });
        r.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -125%)`;
      });
    }

    let ultimo = performance.now();
    let rodando = true;
    function quadro(agora) {
      requestAnimationFrame(quadro);
      if (!rodando || document.hidden) { ultimo = agora; return; }
      const dt = Math.min((agora - ultimo) / 1000, 0.1);
      ultimo = agora;
      const k = reduzMovimento ? 1 : 1 - Math.exp(-dt * 3.2);
      const kc = reduzMovimento ? 1 : 1 - Math.exp(-dt * 2.2);
      let mexeu = deriva;

      let pintou = false, coloriu = false, subiu = false;
      porId.forEach((d) => {
        if (!d.cor.equals(d.corAlvo)) {
          d.cor.lerp(d.corAlvo, k);
          if (dist2(d.cor, d.corAlvo) < 1e-6) d.cor.copy(d.corAlvo);
          pintarChao(d);
          pintou = true;
        }
        if (!d.corCol.equals(d.corColAlvo)) {
          d.corCol.lerp(d.corColAlvo, k);
          if (dist2(d.corCol, d.corColAlvo) < 1e-6) d.corCol.copy(d.corColAlvo);
          colunas.setColorAt(d.k, d.corCol);
          coloriu = true;
        }
        if (Math.abs(d.h - d.hAlvo) > 0.002) {
          d.h += (d.hAlvo - d.h) * k;
          if (Math.abs(d.h - d.hAlvo) <= 0.002) d.h = d.hAlvo;
          d.moveu = true;
        }
        if (d.moveu) { posicionarColuna(d); subiu = true; }
      });
      if (pintou) gChao.attributes.color.needsUpdate = true;
      if (coloriu) colunas.instanceColor.needsUpdate = true;
      if (subiu) colunas.instanceMatrix.needsUpdate = true;
      mexeu = mexeu || pintou || coloriu || subiu;

      const distAlvo = distBase / alvoCam.zoom;
      const dif = Math.abs(cam.x - alvoCam.x) + Math.abs(cam.y - alvoCam.y) + Math.abs(cam.z - alvoCam.z) + Math.abs(cam.dist - distAlvo) + Math.abs(cam.polar - alvoCam.polar) + Math.abs(cam.azim - alvoCam.azim);
      if (dif > 0.001 || deriva) {
        cam.x += (alvoCam.x - cam.x) * kc;
        cam.z += (alvoCam.z - cam.z) * kc;
        cam.y += (alvoCam.y - cam.y) * kc;
        cam.dist += (distAlvo - cam.dist) * kc;
        cam.polar += (alvoCam.polar - cam.polar) * kc;
        cam.azim += (alvoCam.azim - cam.azim) * kc;
        mexeu = true;
      }
      if (mexeu || sujo) {
        const az = cam.azim + (deriva ? Math.sin((agora - t0) / 4500) * 0.16 : 0);
        const sp = Math.sin(cam.polar);
        camera.position.set(cam.x + cam.dist * sp * Math.sin(az), cam.y + cam.dist * Math.cos(cam.polar), cam.z + cam.dist * sp * Math.cos(az));
        const w = Math.min(1, Math.max(0, 1 - cam.polar / 0.5)); // 1 = visto de cima
        camera.up.set(-Math.sin(az) * w, 1 - w, -Math.cos(az) * w).normalize();
        camera.lookAt(cam.x, cam.y, cam.z);
        renderer.render(cena, camera);
        posicionarRotulos();
        sujo = false;
      }
    }
    requestAnimationFrame(quadro);

    // ponteiro: passar o mouse (desktop) ou tocar (celular)
    const raio = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    function achar(ev) {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      raio.setFromCamera(ndc, camera);
      for (const hit of raio.intersectObjects([colunas, chao], false)) {
        if (hit.object === chao) return ids[idDaFace[hit.faceIndex]];
        const id = ids[hit.instanceId];
        if (id && porId.get(id).h > 0.02) return id;
      }
      return null;
    }
    renderer.domElement.style.pointerEvents = 'auto';
    let evPendente = null;
    renderer.domElement.addEventListener('pointermove', (ev) => {
      if (ev.pointerType !== 'mouse') return;
      if (!evPendente) requestAnimationFrame(() => { const e = evPendente; evPendente = null; aoPassar(achar(e), e); });
      evPendente = ev;
    });
    renderer.domElement.addEventListener('pointerleave', () => aoPassar(null));
    renderer.domElement.addEventListener('click', (ev) => { const id = achar(ev); if (ev.pointerType !== 'mouse') aoPassar(id, ev); aoClicar && aoClicar(id); });

    return {
      tipo: '3d',
      definirCena,
      pausar(p) { rodando = !p; },
    };
  }

  // -------------------------------------------------------------- plano B (SVG)
  function criarSVG(container, { aoPassar, aoClicar }) {
    const svg = d3.select(container).append('svg').attr('viewBox', `${bx0 - 2} ${by0 - 2} ${bx1 - bx0 + 4} ${by1 - by0 + 4}`).attr('aria-hidden', 'true')
      .style('width', '100%').style('height', '100%');
    const caminhos = new Map();
    svg.append('g').selectAll('path').data(geo.features).join('path')
      .attr('d', (f) => caminho(f)).attr('fill', COR_CHAO).attr('stroke', COR_FUNDO).attr('stroke-width', 0.25)
      .style('transition', 'fill .6s').each(function (f) { caminhos.set(f.properties.id, this); })
      .on('pointermove', (ev, f) => aoPassar(f.properties.id, ev)).on('pointerleave', () => aoPassar(null))
      .on('click', (ev, f) => aoClicar && aoClicar(f.properties.id));
    const bolhas = svg.append('g').style('pointer-events', 'none');
    function definirCena(def) {
      caminhos.forEach((el, id) => { el.style.fill = def.chao.get(id) || COR_CHAO; });
      const dados = def.cols ? [...def.cols].map(([id, c]) => ({ id, ...c })).filter((c) => c.h > 0.05 && centro.has(c.id)) : [];
      bolhas.selectAll('circle').data(dados, (d) => d.id).join('circle')
        .attr('cx', (d) => centro.get(d.id)[0]).attr('cy', (d) => centro.get(d.id)[1])
        .attr('r', (d) => Math.max(0.5, Math.sqrt(d.h) * 0.9 * Math.min(escalaColuna, 1))).attr('fill', (d) => d.cor).attr('fill-opacity', 0.75);
    }
    return { tipo: 'svg', definirCena, pausar() {} };
  }

  window.MAPA = {
    criar(container, cb) { return criar3D(container, cb) || criarSVG(container, cb); },
    centro,
    escalaColuna,
    // largura ÷ altura do estado no mapa (Ceará 0,82; Santa Catarina 1,43)
    proporcao: (bx1 - bx0) / Math.max(by1 - by0, 1),
  };
})();
