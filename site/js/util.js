/* Funções comuns às páginas de estado e do Brasil: meses de referência e números em português. */
(function () {
  const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  // Último mês completo (ref), primeiro mês completo (ini) e o mesmo mês um ano antes (ref12).
  function referencias(meses, mesesParciais) {
    const parciais = new Set(mesesParciais || []);
    let ref = meses.length - 1;
    while (parciais.has(meses[ref])) ref--;
    let ini = 0;
    while (parciais.has(meses[ini])) ini++;
    const serieMeses = [];
    for (let i = ini; i <= ref; i++) serieMeses.push(i);
    return {
      ref, ini, ref12: ref - 12, serieMeses,
      rotuloMes: (i) => { const [a, m] = meses[i].split('-'); return `${NOMES_MES[+m - 1]} de ${a}`; },
      rotuloMesCurto: (i) => { const [a, m] = meses[i].split('-'); return `${NOMES_MES[+m - 1].slice(0, 3)}/${a}`; },
    };
  }
  const nomeMesLongo = (aaaamm) => { const [a, m] = aaaamm.split('-'); return `${NOMES_MES[+m - 1]} de ${a}`; };

  const nInt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  const nDec = (d) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtInt = (n) => nInt.format(Math.round(n));
  const fmtDec = (n, d = 1) => nDec(d).format(n);
  // 75_300_000_000 -> "R$ 75,3 bi"; 1_270_000_000_000 -> "R$ 1,27 tri"
  const brl = (v) => {
    if (v >= 1e12) return `R$ ${fmtDec(v / 1e12, 2)} tri`;
    if (v >= 1e9) return `R$ ${fmtDec(v / 1e9, 1)} bi`;
    if (v >= 1e6) return `R$ ${fmtDec(v / 1e6, v >= 1e8 ? 0 : 1)} mi`;
    return `R$ ${fmtInt(v / 1e3)} mil`;
  };
  const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const maiuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const sinal = (v) => `${v >= 0 ? '+' : '−'}${fmtInt(Math.abs(v))}%`;
  // "6,0 milhões", "1,2 milhão", "51,8 mil", "850"
  const mil = (n) => (n >= 2e6 ? `${fmtDec(n / 1e6, 1)} milhões` : n >= 1e6 ? `${fmtDec(n / 1e6, 1)} milhão` : n >= 1e3 ? `${fmtDec(n / 1e3, 1)} mil` : fmtInt(n));
  // "6,0 milhões de pessoas", "51,8 mil pessoas"
  const quantos = (n, coisa) => `${mil(n)} ${n >= 1e6 ? 'de ' : ''}${coisa}`;
  const popTxt = (n) => (n >= 2e6 ? `${fmtDec(n / 1e6, 1)} milhões` : n >= 1e6 ? `${fmtDec(n / 1e6, 1)} milhão` : n >= 1e4 ? `${fmtInt(n / 1e3)} mil` : fmtInt(n));
  const reaisMil = (v) => (v >= 1e4 ? `R$ ${fmtInt(v / 1e3)} mil` : `R$ ${fmtDec(v / 1e3, 1)} mil`);
  const NUM = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
  const porExtenso = (n) => NUM[n] || fmtInt(n);
  const listaE = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);

  // cores do mapa de adoção (as mesmas nas páginas de estado e do Brasil)
  const RAMPA = ['#DCE9E5', '#BEDBD3', '#97C8BE', '#6DB1A5', '#3F978A', '#1B7468', '#0A4D45'];
  const CORTES = [10, 25, 40, 50, 60, 70];
  const corAdocao = (v) => RAMPA[CORTES.filter((c) => v >= c).length];

  window.UTIL = {
    referencias, nomeMesLongo, fmtInt, fmtDec, brl, semAcento, maiuscula, esc, sinal, mil, quantos, popTxt, reaisMil,
    porExtenso, listaE, RAMPA, corAdocao,
  };
})();
