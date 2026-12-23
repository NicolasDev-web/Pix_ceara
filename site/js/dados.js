/* Camada de dados: lê window.PIX_UF (um estado) e window.GEO_UF (malha dos municípios)
   e calcula tudo que a página mostra. Nenhum número do texto é digitado à mão: tudo vem daqui. */
(function () {
  const raw = window.PIX_UF;
  const geo = window.GEO_UF;
  const uf = raw.uf;
  const meses = raw.meses;
  const U = window.UTIL;
  const { ref, ini, ref12, serieMeses, rotuloMes, rotuloMesCurto } = U.referencias(meses, raw.meses_parciais);
  const { fmtInt, fmtDec, brl, semAcento, maiuscula } = U;

  // "o Ceará", "no Ceará", "do Ceará"; "a Bahia", "na Bahia"; "São Paulo", "em São Paulo", "de São Paulo"
  const art = uf.artigo;
  const nomes = {
    o: art ? `${art} ${uf.nome}` : uf.nome,
    no: `${{ o: 'no', a: 'na', '': 'em' }[art]} ${uf.nome}`,
    do: `${{ o: 'do', a: 'da', '': 'de' }[art]} ${uf.nome}`,
  };

  // ---------- municípios ----------
  const ms = raw.municipios;
  const porId = new Map(ms.map((m) => [m.id, m]));
  // Município novo pode chegar sem população: fica fora das contas "a cada 100 moradores".
  const comPop = ms.filter((m) => m.pop);
  const popTotal = comPop.reduce((a, m) => a + m.pop, 0);
  const capital = porId.get(uf.capital);

  const soma = (k, i, f = () => true) => ms.reduce((a, m) => a + (f(m) ? m[k][i] || 0 : 0), 0);
  const adocao = (m, i) => (m.pop ? (100 * (m.pf[i] || 0)) / m.pop : null); // pessoas que fizeram Pix a cada 100 moradores

  // maiores restos: reparte 100 quadradinhos sem passar nem faltar
  const repartir100 = (partes) => {
    const total = partes.reduce((a, b) => a + b, 0);
    const exatos = partes.map((p) => (100 * p) / total);
    const base = exatos.map(Math.floor);
    let falta = 100 - base.reduce((a, b) => a + b, 0);
    exatos
      .map((e, i) => [e - Math.floor(e), i])
      .sort((a, b) => b[0] - a[0])
      .forEach(([, i]) => { if (falta-- > 0) base[i]++; });
    return base;
  };

  // capital, região metropolitana da capital e interior (só os grupos que existem no estado)
  const grupos = ['capital', 'rm', 'interior'].filter((g) => ms.some((m) => m.grupo === g));
  const temRm = grupos.includes('rm');
  const recGrupo = (g, i) => soma('rec', i, (m) => m.grupo === g);
  const popGrupo = (g) => comPop.filter((m) => m.grupo === g).reduce((a, m) => a + m.pop, 0);
  const recTotal = (i) => soma('rec', i);

  const waffle = repartir100(grupos.map((g) => recGrupo(g, ref)));

  const ordenadoRec = [...ms].sort((a, b) => b.rec[ref] - a.rec[ref]);
  // "as 10 maiores" só faz sentido em estado com muitas cidades
  const nTop = ms.length >= 50 ? 10 : 3;
  const topN = (100 * ordenadoRec.slice(0, nTop).reduce((a, m) => a + m.rec[ref], 0)) / recTotal(ref);

  // mais valor por morador (fora a capital): sinal de cadastro concentrado
  const porMorador = [...comPop].sort((a, b) => b.rec[ref] / b.pop - a.rec[ref] / a.pop);
  const medianaPorMorador = (() => {
    const v = comPop.map((m) => m.rec[ref] / m.pop).sort((a, b) => a - b);
    return v[Math.floor(v.length / 2)];
  })();
  const curioso = porMorador.find((m) => m.id !== uf.capital) || porMorador[0];

  // adoção em três momentos
  const acima50 = (i) => comPop.filter((m) => adocao(m, i) > 50).length;
  const adocaoMedia = (i) => (100 * soma('pf', i, (m) => m.pop)) / popTotal;

  // empresas
  const empresas = (i) => soma('pj', i);
  const empresasCresc = (g) => {
    const f = g ? (m) => m.grupo === g : () => true;
    return 100 * (soma('pj', ref, f) / soma('pj', ref12, f) - 1);
  };
  // % de crescimento por cidade, só com cidades que já tinham um mínimo de empresas (para as pequenas
  // não distorcerem). O mínimo é 100; em estado pequeno, desce até sobrarem ao menos 10 cidades.
  const limiarEmp = [100, 50, 20].find((l) => ms.filter((m) => m.pj[ref12] >= l).length >= Math.min(10, ms.length)) || 20;
  const crescEmpresa = (m) => (m.pj[ref12] >= limiarEmp ? 100 * (m.pj[ref] / m.pj[ref12] - 1) : null);
  const maisCresceram = ms
    .map((m) => [m, crescEmpresa(m)])
    .filter(([, c]) => c !== null)
    .sort((a, b) => b[1] - a[1]);
  const nDestaqueEmp = maisCresceram.length >= 30 ? 5 : 3;

  // ranking de adoção (1 = maior)
  const rankAdocao = new Map([...comPop].sort((a, b) => adocao(b, ref) - adocao(a, ref)).map((m, i) => [m.id, i + 1]));
  const rankValor = new Map(ordenadoRec.map((m, i) => [m.id, i + 1]));

  window.PIX = {
    raw, geo, uf, nomes, maiuscula, meses, ref, ini, ref12, ms, comPop, porId, popTotal, serieMeses,
    rotuloMes, rotuloMesCurto, fmtInt, fmtDec, brl, semAcento,
    soma, adocao, recGrupo, popGrupo, recTotal, grupos, temRm, waffle, nTop, topN,
    curioso, medianaPorMorador, acima50, adocaoMedia, empresas, empresasCresc, crescEmpresa, limiarEmp,
    maisCresceram, nDestaqueEmp, rankAdocao, rankValor, ordenadoRec, capital,
  };
})();
