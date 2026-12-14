/* Camada de dados: lê window.PIX_CE e window.CE_GEO e calcula tudo que a página mostra.
   Nenhum número do texto é digitado à mão: tudo vem daqui. */
(function () {
  const raw = window.PIX_CE;
  const geo = window.CE_GEO;
  const meses = raw.meses;
  const parciais = new Set(raw.meses_parciais || []);

  // Último mês completo (ref) e primeiro mês completo (ini).
  let ref = meses.length - 1;
  while (parciais.has(meses[ref])) ref--;
  let ini = 0;
  while (parciais.has(meses[ini])) ini++;
  const ref12 = ref - 12;

  const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const rotuloMes = (i) => {
    const [a, m] = meses[i].split('-');
    return `${NOMES_MES[+m - 1]} de ${a}`;
  };
  const rotuloMesCurto = (i) => {
    const [a, m] = meses[i].split('-');
    return `${NOMES_MES[+m - 1].slice(0, 3)}/${a}`;
  };

  // ---------- formatação em português ----------
  const nInt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  const nDec = (d) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtInt = (n) => nInt.format(Math.round(n));
  const fmtDec = (n, d = 1) => nDec(d).format(n);
  // 75_300_000_000 -> "R$ 75,3 bi"
  const brl = (v) => {
    if (v >= 1e9) return `R$ ${fmtDec(v / 1e9, 1)} bi`;
    if (v >= 1e6) return `R$ ${fmtDec(v / 1e6, v >= 1e8 ? 0 : 1)} mi`;
    return `R$ ${fmtInt(v / 1e3)} mil`;
  };
  const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  // ---------- municípios ----------
  const ms = raw.municipios;
  const porId = new Map(ms.map((m) => [m.id, m]));
  const popTotal = ms.reduce((a, m) => a + m.pop, 0);

  const soma = (k, i, f = () => true) => ms.reduce((a, m) => a + (f(m) ? m[k][i] || 0 : 0), 0);
  const adocao = (m, i) => (100 * m.pf[i]) / m.pop; // pessoas que fizeram Pix a cada 100 moradores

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

  const grupos = ['fortaleza', 'rmf', 'interior'];
  const recGrupo = (g, i) => soma('rec', i, (m) => m.grupo === g);
  const popGrupo = (g) => ms.filter((m) => m.grupo === g).reduce((a, m) => a + m.pop, 0);
  const recTotal = (i) => soma('rec', i);

  const waffle = repartir100(grupos.map((g) => recGrupo(g, ref)));

  const ordenadoRec = [...ms].sort((a, b) => b.rec[ref] - a.rec[ref]);
  const top10 = (100 * ordenadoRec.slice(0, 10).reduce((a, m) => a + m.rec[ref], 0)) / recTotal(ref);

  // mais valor por morador (fora Fortaleza): sinal de cadastro concentrado
  const porMorador = [...ms].sort((a, b) => b.rec[ref] / b.pop - a.rec[ref] / a.pop);
  const medianaPorMorador = (() => {
    const v = ms.map((m) => m.rec[ref] / m.pop).sort((a, b) => a - b);
    return v[Math.floor(v.length / 2)];
  })();
  const curioso = porMorador[0].grupo === 'fortaleza' ? porMorador[1] : porMorador[0];

  // adoção em três momentos
  const acima50 = (i) => ms.filter((m) => adocao(m, i) > 50).length;
  const adocaoMedia = (i) => (100 * soma('pf', i)) / popTotal;

  // empresas
  const empresas = (i) => soma('pj', i);
  const empresasCresc = (g) => {
    const f = g ? (m) => m.grupo === g : () => true;
    return 100 * (soma('pj', ref, f) / soma('pj', ref12, f) - 1);
  };
  // % de crescimento por cidade (só cidades com 100+ empresas no início, para as pequenas não distorcerem)
  const crescEmpresa = (m) => (m.pj[ref12] >= 100 ? 100 * (m.pj[ref] / m.pj[ref12] - 1) : null);
  const maisCresceram = ms
    .map((m) => [m, crescEmpresa(m)])
    .filter(([, c]) => c !== null)
    .sort((a, b) => b[1] - a[1]);

  // ranking de adoção (1 = maior)
  const rankAdocao = new Map([...ms].sort((a, b) => adocao(b, ref) - adocao(a, ref)).map((m, i) => [m.id, i + 1]));
  const rankValor = new Map(ordenadoRec.map((m, i) => [m.id, i + 1]));

  const serieMeses = [];
  for (let i = ini; i <= ref; i++) serieMeses.push(i);

  window.PIX = {
    raw, geo, meses, ref, ini, ref12, ms, porId, popTotal, serieMeses,
    rotuloMes, rotuloMesCurto, fmtInt, fmtDec, brl, semAcento,
    soma, adocao, recGrupo, popGrupo, recTotal, grupos, waffle, top10,
    curioso, medianaPorMorador, acima50, adocaoMedia, empresas, empresasCresc, crescEmpresa,
    maisCresceram, rankAdocao, rankValor, ordenadoRec,
    fortaleza: porId.get('2304400'),
  };
})();
