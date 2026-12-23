# Vídeo "Como o Ceará usa o Pix" (4:5, 35 s)

Reportagem animada para o LinkedIn. Cada quadro é calculado pelo tempo (`setT(t)` em `video.html`), então não há gravação de tela e o movimento sai fluido. Os números vêm de `site/js/dados.js`.

| Arquivo | Para quê |
|---|---|
| `video.html` | as 6 cenas (título, dinheiro, concentração, hábito, busca, convite) |
| `roteiro.json` | tempos das cenas, compartilhados com a música |
| `render.js` | fotografa os quadros (1080×1350, 30 fps) com Playwright |
| `musica.py` | trilha hip hop lo-fi sintetizada em Python puro, sem dependências: `python3 musica.py roteiro.json trilha.wav` |

Montagem final (ffmpeg), depois de rodar `render.js` e `musica.py`:

```
ffmpeg -framerate 30 -i quadros/f%05d.png -i trilha.wav \
  -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -crf 17 -preset slow -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -af "loudnorm=I=-15:TP=-1.5:LRA=7,afade=t=out:st=33.2:d=1.4" -c:a aac -b:a 192k -shortest -movflags +faststart saida.mp4
```

O resultado pronto está em `social/video/`.

## Vídeo do Brasil: "Quais estados mais usam o Pix?" (4:5, 34,6 s)

Em `brasil/`, no mesmo esquema: `video.html` (abertura, o tamanho, corrida de barras dos 27 estados por pessoas que fazem Pix a cada 100 moradores, pódio, "e o seu?", convite), `roteiro.json` (tempos e efeitos; `corrida` diz quando a corrida começa e termina dentro da cena 2), `musica.py` (arranjo para essas cenas) e `artes/` (as ilustrações). Os números vêm de `site/js/brasil-dados.js`.

```
node scripts/video/render.js scripts/video/brasil/video.html scripts/video/brasil/quadros
python3 scripts/video/brasil/musica.py scripts/video/brasil/roteiro.json scripts/video/brasil/trilha.wav
```

Para montar, use o mesmo comando do ffmpeg acima, com `scripts/video/brasil/quadros/f%05d.png` e `scripts/video/brasil/trilha.wav`. O resultado pronto (vídeo, capa e texto do post) está em `social/video-brasil/`.
