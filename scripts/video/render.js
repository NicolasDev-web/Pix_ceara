// Renderiza o vídeo quadro a quadro (30 fps) a partir de video.html. Cada quadro é função do tempo (setT).
// Uso (na raiz do repositório):  python3 -m http.server 8765 --bind 127.0.0.1 &   node scripts/video/render.js
const pw = require('playwright-core'); // npm i playwright-core (e um Chromium instalado)
const fs = require('fs'), path = require('path');
const AQUI = __dirname, SAIDA = path.join(AQUI, 'quadros'), FPS = 30, NW = 3;
(async () => {
  fs.rmSync(SAIDA, { recursive: true, force: true }); fs.mkdirSync(SAIDA);
  const R = JSON.parse(fs.readFileSync(path.join(AQUI, 'roteiro.json'), 'utf8'));
  const N = Math.ceil(R.duracao * FPS), b = await pw.chromium.launch({ args: ['--hide-scrollbars'] });
  await Promise.all([...Array(NW).keys()].map(async (w) => {
    const p = await (await b.newContext({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 })).newPage();
    await p.goto('http://127.0.0.1:8765/scripts/video/video.html'); await p.waitForFunction(() => window.pronto);
    for (let i = w; i < N; i += NW) { await p.evaluate((t) => setT(t), i / FPS); await p.screenshot({ path: path.join(SAIDA, `f${String(i).padStart(5, '0')}.png`) }); }
  }));
  await b.close(); console.log('quadros:', N);
})();
