/* Regras de narrativa: escolhem cada título a partir dos números do estado.
   O roteiro é o mesmo em todos os estados (o do Ceará); só muda o que os dados mostram.
   As regras estão documentadas em docs/01-narrativa.md. */
(function () {
  const P = window.PIX;
  const { uf, nomes, ref, ini, ref12 } = P;

  // ---------------------------------------------------------------- formatação de texto
  const { esc, sinal, mil, popTxt, reaisMil, porExtenso, listaE, nomeMesLongo } = window.UTIL;
  const pct0 = (v) => P.fmtInt(v);
  const M = P.maiuscula;
  // "Fortaleza" / "a cidade de São Paulo"; "de Fortaleza" / "da cidade de São Paulo"
  const cap = uf.cap_frase;
  const deCap = cap.startsWith('a ') ? `da ${cap.slice(2)}` : `de ${cap}`;

  // ---------------------------------------------------------------- números
  const n = P.ms.length;
  const unico = n === 1; // Distrito Federal: um município só
  const C = P.capital;
  const share = (g, i) => (100 * P.recGrupo(g, i)) / P.recTotal(i);
  const shareCap = share('capital', ref), shareCap0 = share('capital', ini);
  const popCap = (100 * C.pop) / P.popTotal;
  const maior = P.ordenadoRec[0];
  const capMaior = maior.id === C.id;
  const concentrado = capMaior && shareCap >= 1.3 * popCap;
  const c50 = P.acima50(ref), c50_12 = P.acima50(ref12);
  const fracHabito = c50 / P.comPop.length;
  const ad0 = P.adocaoMedia(ini), ad12 = P.adocaoMedia(ref12), adR = P.adocaoMedia(ref);
  const anos = Math.round((ref - ini + 1) / 12);

  const semCap = P.comPop.filter((m) => m.id !== C.id).sort((a, b) => P.adocao(b, ref) - P.adocao(a, ref));
  const topo = semCap[0], baixo = semCap[semCap.length - 1];
  const cur = P.curioso;
  const curRazao = cur.rec[ref] / cur.pop / P.medianaPorMorador;
  const destaqueEmp = P.maisCresceram.slice(0, P.nDestaqueEmp).map(([m]) => m.nome);
  const gCap = P.empresasCresc('capital'), gInt = unico ? 0 : P.empresasCresc('interior');
  const gRm = P.temRm ? P.empresasCresc('rm') : null;
  const empNovas = P.empresas(ref) - P.empresas(ref12);
  const parcial = (P.raw.meses_parciais || []).filter((m) => m !== P.meses[0]).pop();
  // exemplo na busca: a maior cidade do interior (ou a segunda maior do estado)
  const exemplo = [...P.comPop].sort((a, b) => b.pop - a.pop).find((m) => m.grupo === 'interior') || C;

  // ---------------------------------------------------------------- cenas que não se aplicam
  const fora = new Set();
  if (unico) ['concentracao', 'curioso', 'fatias', 'hab20', 'hab25', 'busca'].forEach((c) => fora.add(c));
  // a "cidade curiosa" só vale a pena quando destoa de verdade (3 vezes a mediana ou mais)
  if (curRazao < 3) fora.add('curioso');

  // ---------------------------------------------------------------- textos simples (data-v)
  const V = {
    mesRef: P.rotuloMes(ref), mesIni: P.rotuloMes(ini), mes12: P.rotuloMes(ref12), mesRefCurto: P.rotuloMesCurto(ref),
    totalRec: P.brl(P.recTotal(ref)), valorIni: P.brl(P.recTotal(ini)),
    vezes: P.fmtInt(P.recTotal(ref) / P.recTotal(ini)),
    pessoas: mil(P.soma('pf', ref)), empresas: mil(P.empresas(ref)),
    pessoasDd: P.soma('pf', ref) >= 1e6 ? 'de pessoas fizeram Pix' : 'pessoas fizeram Pix',
    empresasDd: P.empresas(ref) >= 1e6 ? 'de empresas receberam Pix' : 'empresas receberam Pix',
    curNome: cur.nome, curPop: popTxt(cur.pop), curValor: P.brl(cur.rec[ref]),
    curPorMorador: reaisMil(cur.rec[ref] / cur.pop), medPorMorador: reaisMil(P.medianaPorMorador),
    nCidades: P.fmtInt(n),
    popAno: P.raw.fonte.match(/\(([^)]*)\)\s*$/)[1].replace('estimativa ', 'estimativa de '),
    mesParcial: parcial ? nomeMesLongo(parcial) : 'o mês corrente',
    geradoEm: P.raw.gerado_em.slice(0, 10).split('-').reverse().join('/'),
  };

  // ---------------------------------------------------------------- títulos e parágrafos (data-h)
  const H = {};
  const b = (x) => `<b>${x}</b>`;

  // abertura do texto: a tese do estado, em uma frase
  const habitoFrase = fracHabito >= 0.9 ? 'todo' : fracHabito >= 0.6 ? 'quase' : 'pouco';
  const tese = unico
    ? `${M(nomes.o)} chegou a ${pct0(adR)} pessoas fazendo Pix a cada 100 moradores.`
    : concentrado
      ? { todo: 'O dinheiro se concentra num lugar; o hábito, não.', quase: 'O dinheiro se concentra num lugar; o hábito já chegou a quase todo canto.', pouco: 'O dinheiro se concentra na capital, e o hábito ainda não chegou a muitas cidades.' }[habitoFrase]
      : { todo: 'O dinheiro se espalha pelo estado, e o hábito também.', quase: 'O dinheiro se espalha pelo estado, e o hábito já chegou a quase todo canto.', pouco: 'O dinheiro segue a população, mas o hábito ainda não chegou a muitas cidades.' }[habitoFrase];
  H.lede = unico ? `${M(porExtenso(anos))} anos de Pix. ${tese}` : `${M(porExtenso(anos))} anos de Pix, ${P.fmtInt(n)} cidades. ${tese}`;

  H.tAbertura = `Em ${V.mesRef}, ${nomes.o} recebeu ${b(V.totalRec)} por Pix`;

  // Parte 1: concentração
  if (!capMaior) {
    H.tConc = `A cidade que mais recebe Pix não é a capital: ${esc(maior.nome)} fica com ${b(pct0((100 * maior.rec[ref]) / P.recTotal(ref)))}%, e ${esc(cap)}, com ${pct0(shareCap)}%`;
  } else if (concentrado) {
    H.tConc = `${esc(M(cap))} tem ${pct0(popCap)}% dos moradores e recebe ${b(pct0(shareCap))}% de todo o Pix`;
  } else {
    H.tConc = `${esc(M(cap))} tem ${pct0(popCap)}% dos moradores e recebe ${b(pct0(shareCap))}% do Pix, quase na mesma proporção`;
  }
  const nTopTxt = P.nTop === 10 ? '10' : porExtenso(P.nTop);
  H.pConc = `De cada R$ 100 que entram por Pix ${nomes.no}, ${b(`R$ ${pct0(shareCap)}`)} ficam na capital. Em ${V.mesIni}, eram R$ ${pct0(shareCap0)}. As ${nTopTxt} maiores cidades juntas recebem ${pct0(P.topN)}%.`;
  const chips = { capital: ['ouro', uf.cap_legenda], rm: ['teal', 'Região metropolitana'], interior: ['claro', 'Interior'] };
  H.waffleCap = P.grupos.map((g) => `<span class="chip ${chips[g][0]}"></span> ${esc(chips[g][1])} ${b(`${pct0(share(g, ref))}%`)} <br>`).join('') +
    `<small>Se o Pix ${nomes.do} fosse R$ 100, cada quadradinho seria R$ 1.</small>`;

  // detalhe curioso
  H.tCur = `${esc(cur.nome)} tem ${V.curPop} moradores e recebeu ${b(V.curValor)} em um mês`;

  // Parte 2: crescimento e fatias
  H.tCresc = `Em ${porExtenso(anos)} anos, o Pix cresceu ${b(V.vezes)} vezes: de ${V.valorIni} para ${V.totalRec} por mês`;
  const dCap = shareCap - shareCap0;
  const verbo = dCap <= -2 ? 'encolheu' : dCap >= 2 ? 'cresceu' : 'quase não mudou';
  H.tFatias = `A fatia ${esc(deCap)} ${verbo}: de ${pct0(shareCap0)}% para ${pct0(shareCap)}%`;
  H.pFatias = `No mesmo período, o interior foi de ${pct0(share('interior', ini))}% para ${pct0(share('interior', ref))}% do Pix do estado` +
    (P.temRm ? `, e a região metropolitana, de ${pct0(share('rm', ini))}% para ${pct0(share('rm', ref))}%.` : '.') +
    (dCap <= -2 ? ' O bolo cresceu, e mais gente comeu um pedaço.' : dCap >= 2 ? ' O bolo cresceu, e a capital ficou com um pedaço maior.' : '');

  // Parte 3: hábito em três momentos
  H.tH20 = ad0 < 20
    ? `Em ${V.mesIni}, o Pix mal tinha chegado: ${b(pct0(ad0))} a cada 100 moradores`
    : `Em ${V.mesIni}, ${b(pct0(ad0))} a cada 100 moradores já faziam Pix`;
  H.tH25 = c50_12 === 0
    ? `Em ${V.mes12}, nenhuma cidade passava ainda de 50 a cada 100 moradores`
    : `Em ${V.mes12}, ${b(P.fmtInt(c50_12))} ${c50_12 === 1 ? 'cidade já passava' : 'cidades já passavam'} de 50 a cada 100 moradores`;
  H.pH25 = `Era ${pct0(ad12)} a cada 100 no estado inteiro.`;
  if (unico) {
    H.tH26 = `Hoje, ${b(pct0(adR))} a cada 100 moradores ${nomes.do} fazem Pix todo mês`;
    H.pH26 = `Em ${V.mesIni}, eram ${pct0(ad0)}. Em ${V.mes12}, ${pct0(ad12)}.`;
  } else {
    const nTxt = P.fmtInt(P.comPop.length);
    H.tH26 = c50 === P.comPop.length
      ? `Hoje, em todas as ${nTxt} cidades, mais da metade dos moradores faz Pix todo mês`
      : fracHabito >= 0.9
        ? `Hoje, em ${b(P.fmtInt(c50))} das ${nTxt} cidades, mais da metade dos moradores faz Pix todo mês`
        : fracHabito >= 0.6
          ? `Hoje, ${b(P.fmtInt(c50))} das ${nTxt} cidades já passam da metade dos moradores fazendo Pix todo mês`
          : `Hoje, só ${b(P.fmtInt(c50))} das ${nTxt} cidades passam da metade dos moradores fazendo Pix todo mês`;
    const topVal = P.adocao(topo, ref);
    H.pH26 = `Fora a capital (${pct0(P.adocao(C, ref))}), o maior valor é de ${b(esc(topo.nome))} (${pct0(topVal)} a cada 100). O menor, ${b(esc(baixo.nome))} (${pct0(P.adocao(baixo, ref))}).` +
      (topVal > 100 ? ' Acima de 100, há mais gente fazendo Pix com cadastro na cidade do que moradores: sinal de cadastros de quem vive em outro lugar.' : '') +
      ' Passe o dedo ou o mouse no mapa para ver cada cidade.';
  }

  // Parte 4: empresas
  const dif = gInt - gCap;
  const ritmo = unico ? '' : Math.abs(dif) <= 3 ? ', e o ritmo é parecido na capital e no interior'
    : dif > 0 ? ', e o interior cresce mais rápido que a capital' : ', e a capital cresce mais rápido que o interior';
  H.tEmp = empNovas >= 0
    ? `Em um ano, ${b(mil(empNovas))} ${empNovas >= 1e6 ? 'de ' : ''}empresas passaram a receber Pix${ritmo}`
    : `Em um ano, ${b(mil(-empNovas))} ${-empNovas >= 1e6 ? 'de ' : ''}empresas a menos receberam Pix`;
  H.pEmp = unico
    ? `Crescimento em 12 meses: ${b(sinal(gCap))}, de ${P.fmtInt(P.empresas(ref12))} para ${P.fmtInt(P.empresas(ref))} empresas recebendo Pix.`
    : `Crescimento em 12 meses: ${esc(uf.cap_legenda)} ${b(sinal(gCap))}, ${P.temRm ? `região metropolitana ${b(sinal(gRm))}, ` : ''}interior ${b(sinal(gInt))}. ` +
      `Cada coluna é o crescimento da cidade (só entram as com ${P.limiarEmp} empresas ou mais no início). ` +
      `Em dourado, as ${porExtenso(destaqueEmp.length)} que mais cresceram: ${esc(listaE(destaqueEmp))}.`;

  window.TEXTO = {
    V, H, fora, esc, pct0, sinal, mil, popTxt, reaisMil, listaE, unico,
    exemplo: exemplo.nome,
    rotulosConc: capMaior ? [C.id] : [C.id, maior.id],
  };
})();
