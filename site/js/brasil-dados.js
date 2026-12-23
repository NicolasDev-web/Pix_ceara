/* Camada de dados da página do Brasil: lê window.PIX_BR (totais por estado), window.PIX_BR_CIDADES
   (as cidades em três meses) e window.GEO_ESTADOS, e calcula o que a página mostra.
   Também monta window.PIX no formato que mapa.js e graficos.js esperam (o mapa 3D usa os 27 estados). */
(function () {
  const U = window.UTIL;
  const raw = window.PIX_BR;
  const meses = raw.meses;
  const R = U.referencias(meses, raw.meses_parciais);
  const { ref, ini, ref12, serieMeses } = R;

  const ufs = raw.ufs;
  const porSigla = new Map(ufs.map((u) => [u.sigla, u]));
  const porCod = new Map(ufs.map((u) => [String(u.cod), u]));
  const somaUf = (k, i, f = () => true) => ufs.reduce((a, u) => a + (f(u) ? u[k][i] || 0 : 0), 0);
  const recTotal = (i) => somaUf('rec', i);
  const popTotal = ufs.reduce((a, u) => a + u.pop, 0);
  const nCidades = ufs.reduce((a, u) => a + u.n, 0);
  const adocaoUf = (u, i) => (100 * u.pf[i]) / u.pop;
  const adocaoBr = (i) => (100 * somaUf('pf', i)) / popTotal;
  const acima50 = (i) => somaUf('c50', i);
  const empresas = (i) => somaUf('pj', i);
  const crescEmpUf = (u) => 100 * (u.pj[ref] / u.pj[ref12] - 1);
  const nomes = (u) => {
    const a = u.artigo;
    return {
      o: a ? `${a} ${u.nome}` : u.nome,
      no: `${{ o: 'no', a: 'na', '': 'em' }[a]} ${u.nome}`,
      do: `${{ o: 'do', a: 'da', '': 'de' }[a]} ${u.nome}`,
    };
  };

  // regiões (todas no masculino: "no Sudeste", "do Norte")
  const regioes = Object.keys(raw.regioes).map((k) => ({ k, nome: raw.regioes[k] }));
  const recRegiao = (r, i) => somaUf('rec', i, (u) => u.regiao === r);
  const popRegiao = (r) => ufs.filter((u) => u.regiao === r).reduce((a, u) => a + u.pop, 0);
  const adocaoRegiao = (r, i) => (100 * somaUf('pf', i, (u) => u.regiao === r)) / popRegiao(r);

  // cidades: [id, nome, uf, pop, pf_ini, pf_ref12, pf_ref, rec_ref, pj_ref12, pj_ref]
  const C = window.PIX_BR_CIDADES;
  const cidades = C.linhas.map((l) => ({
    id: l[0], nome: l[1], uf: l[2], pop: l[3], pf: { ini: l[4], ref12: l[5], ref: l[6] }, rec: l[7], pj12: l[8], pj: l[9],
  }));
  const cidadePorId = new Map(cidades.map((c) => [c.id, c]));
  const comPop = cidades.filter((c) => c.pop);
  const adocaoCidade = (c, m = 'ref') => (c.pop ? (100 * (c.pf[m] || 0)) / c.pop : null);
  const cidadesPorValor = [...cidades].sort((a, b) => b.rec - a.rec);
  const rankAdocao = new Map([...comPop].sort((a, b) => adocaoCidade(b) - adocaoCidade(a)).map((c, k) => [c.id, k + 1]));

  window.BR = {
    raw, meses, ...R, ufs, porSigla, porCod, somaUf, recTotal, popTotal, nCidades, adocaoUf, adocaoBr, acima50,
    empresas, crescEmpUf, nomes, regioes, recRegiao, popRegiao, adocaoRegiao,
    cidades, cidadePorId, comPop, adocaoCidade, cidadesPorValor, rankAdocao,
  };

  // o que mapa.js e graficos.js leem
  window.PIX = {
    geo: window.GEO_ESTADOS, meses, ref, ini, ref12, serieMeses,
    rotuloMes: R.rotuloMes, rotuloMesCurto: R.rotuloMesCurto, recTotal,
    fmtInt: U.fmtInt, fmtDec: U.fmtDec, brl: U.brl, nomes: { no: 'no Brasil', do: 'do Brasil' },
  };
})();
