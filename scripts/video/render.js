// Renderiza o vídeo quadro a quadro (30 fps) a partir de uma página com setT(t). Cada quadro é função do tempo.
// Uso (na raiz do repositório):  python3 -m http.server 8765 --bind 127.0.0.1 &
//   node scripts/video/render.js [pagina] [pasta_saida]
// Padrão: scripts/video/video.html e scripts/video/quadros. O roteiro.json lido é o da pasta da página.
// Ex.: node scripts/video/render.js scripts/video/brasil/video.html scripts/video/brasil/quadros
const pw = require('playwright-core'); // npm i playwright-core (e um Chromium instalado)
const fs = require('fs'), path = require('path');
const AQUI = __dirname, RAIZ = path.resolve(AQUI, '..', '..'), FPS = 30, NW = 3;
const PAGINA = path.resolve(process.argv[2] || path.join(AQUI, 'video.html'));
const SAIDA = path.resolve(process.argv[3] || path.join(AQUI, 'quadros'));
const URL = 'http://127.0.0.1:8765/' + path.relative(RAIZ, PAGINA).split(path.sep).join('/');
(async () => {
  fs.rmSync(SAIDA, { recursive: true, force: true }); fs.mkdirSync(SAIDA, { recursive: true });
  const R = JSON.parse(fs.readFileSync(path.join(path.dirname(PAGINA), 'roteiro.json'), 'utf8'));
  const N = Math.ceil(R.duracao * FPS), b = await pw.chromium.launch({ args: ['--hide-scrollbars'] });
  await Promise.all([...Array(NW).keys()].map(async (w) => {
    const p = await (await b.newContext({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 })).newPage();
    await p.goto(URL); await p.waitForFunction(() => window.pronto);
    for (let i = w; i < N; i += NW) { await p.evaluate((t) => setT(t), i / FPS); await p.screenshot({ path: path.join(SAIDA, `f${String(i).padStart(5, '0')}.png`) }); }
  }));
  await b.close(); console.log('quadros:', N, '→', path.relative(RAIZ, SAIDA) || SAIDA);
})();
