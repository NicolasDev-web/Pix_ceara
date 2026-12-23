/* Mapa plano das cidades do Brasil (canvas 2D), usado nas cenas de hábito da página nacional.
   São 5.570 polígonos: desenhar em SVG pesaria, e em 3D não acrescentaria nada (o mapa é visto de cima).
   Para saber qual cidade está sob o mouse, um segundo canvas, invisível, pinta cada cidade com uma
   cor que é o seu número. */
(function () {
  const COR_FUNDO = '#EEF3F0';
  const COR_CHAO = '#DCE9E5';

  function criar(container, { geoCidades, geoEstados, aoPassar }) {
    const camadas = [0, 1].map(() => {
      const c = document.createElement('canvas');
      c.setAttribute('aria-hidden', 'true');
      c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;transition:opacity .7s ease;opacity:0';
      container.appendChild(c);
      return c;
    });
    camadas[0].style.opacity = 1;
    const pick = document.createElement('canvas');
    const feats = geoCidades.features;
    const ids = feats.map((f) => f.properties.id);
    let caminhos = [], bordas = null, largura = 0, altura = 0, dpr = 1, frente = 0;
    let coresAtuais = new Map();

    function medir() {
      largura = container.clientWidth || 1;
      altura = container.clientHeight || 1;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      // folga em cima para o contador e embaixo para a legenda
      const m = Math.min(largura, altura) * 0.03;
      const topo = Math.min(altura * 0.2, 118), base = Math.min(altura * 0.1, 56);
      const proj = d3.geoMercator().fitExtent([[m, topo], [largura - m, altura - base]], geoEstados);
      const gp = d3.geoPath(proj);
      caminhos = feats.map((f) => new Path2D(gp(f) || ''));
      bordas = new Path2D(gp(geoEstados) || '');
      [...camadas, pick].forEach((c) => { c.width = Math.round(largura * dpr); c.height = Math.round(altura * dpr); });
      // canvas de busca: cor = número da cidade + 1 (sem suavização de borda, para não misturar números)
      const p = pick.getContext('2d', { willReadFrequently: true });
      p.setTransform(dpr, 0, 0, dpr, 0, 0);
      p.imageSmoothingEnabled = false;
      p.clearRect(0, 0, largura, altura);
      caminhos.forEach((c, k) => {
        const n = k + 1;
        p.fillStyle = `rgb(${n & 255},${(n >> 8) & 255},${(n >> 16) & 255})`;
        p.fill(c);
      });
      desenhar(camadas[frente], coresAtuais);
    }

    function desenhar(canvas, cores) {
      const g = canvas.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, largura, altura);
      caminhos.forEach((c, k) => { g.fillStyle = cores.get(ids[k]) || COR_CHAO; g.fill(c); });
      // divisas dos estados por cima, na cor do fundo (como as bordas do mapa 3D)
      g.strokeStyle = COR_FUNDO;
      g.lineWidth = 1.4;
      g.lineJoin = 'round';
      g.stroke(bordas);
    }

    // troca as cores com uma transição: desenha no canvas de trás e cruza a opacidade
    function pintar(cores) {
      coresAtuais = cores;
      const tras = 1 - frente;
      desenhar(camadas[tras], cores);
      camadas[tras].style.opacity = 1;
      camadas[frente].style.opacity = 0;
      frente = tras;
    }

    function achar(ev) {
      const r = camadas[0].getBoundingClientRect();
      const x = Math.round((ev.clientX - r.left) * dpr), y = Math.round((ev.clientY - r.top) * dpr);
      if (x < 0 || y < 0 || x >= pick.width || y >= pick.height) return null;
      const p = pick.getContext('2d', { willReadFrequently: true });
      const [a, b, c, alfa] = p.getImageData(x, y, 1, 1).data;
      if (alfa < 255) return null;
      const n = a + (b << 8) + (c << 16);
      // na divisa entre duas cidades o canvas mistura as cores; confere se o ponto está mesmo dentro
      return n >= 1 && n <= ids.length && p.isPointInPath(caminhos[n - 1], x, y) ? ids[n - 1] : null;
    }
    container.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse') aoPassar(achar(ev), ev); });
    container.addEventListener('pointerleave', () => aoPassar(null));
    container.addEventListener('click', (ev) => { if (ev.pointerType !== 'mouse') aoPassar(achar(ev), ev); });

    let adiar;
    new ResizeObserver(() => { clearTimeout(adiar); adiar = setTimeout(medir, 120); }).observe(container);
    medir();
    return { pintar };
  }

  window.MAPA_CIDADES = { criar };
})();
