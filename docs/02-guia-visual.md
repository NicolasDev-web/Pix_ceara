# Guia visual

## Cores

Inspiradas no estilo de Sanzo Wada (*A Dictionary of Color Combinations*), **como adaptação**: não citamos página nem número de combinação do livro porque não foi possível confirmá-los.

| Papel | Hex | Contraste sobre o fundo | Uso |
|---|---|---|---|
| Fundo | `#EEF3F0` | — | página inteira |
| Texto e títulos | `#14323A` | 12,1 | texto corrido, títulos |
| Gráficos | `#0E8A7D` | 3,8 | barras, áreas, linhas grossas (nunca letra pequena) |
| Rótulos verdes | `#0B6F65` | 5,4 | texto e links em verde |
| Destaque | `#E8A33D` | 1,9 | só áreas preenchidas, com borda escura ou texto escuro por cima (6,3) |
| Destaque em texto | `#9A5E10` | 4,7 | rótulos e linhas finas de destaque |

Tons auxiliares: `#A9D3CB` (verde claro, interior), `#DCE9E5` (chão do mapa) e uma rampa de 7 tons de verde para o mapa de adoção (`#DCE9E5` → `#0A4D45`).

**Daltonismo:** verde-água e dourado foram simulados (protanopia, deuteranopia, tritanopia) e continuam distinguíveis (diferença de cor ΔE entre 60 e 80). O mapa usa uma escala de um só tom, que varia pela intensidade. Nenhuma informação depende só da cor: nomes e valores ficam escritos nos gráficos.

## Letras

- **Fraunces** (serifa) nos títulos e nos números grandes; **Inter** (sem serifa) no texto corrido.
- Títulos de 1,7 a 2,45 rem; título de abertura até 5,2 rem; números grandes até 5,4 rem.
- Fontes gratuitas (SIL Open Font License), servidas localmente em `site/fonts/`.

## 3D

Usado só onde a altura significa um número: a abertura, a concentração em Fortaleza, o valor por morador e o crescimento de empresas. Mapas de adoção e busca são planos (vistos de cima). Se o aparelho não tiver WebGL, o mapa vira um SVG plano com círculos no lugar das colunas.

Na página do Brasil, as colunas são estados, e o mapa de adoção das 5.570 cidades é um canvas 2D (não 3D), com as divisas dos estados por cima na cor do fundo. O gráfico das fatias por região usa linhas de uma cor só, com destaque em dourado escuro (`#9A5E10`) e o nome escrito na ponta de cada linha, porque a rampa de verdes não separa cinco categorias.

## Movimento

- O texto aparece ao entrar na tela; o gráfico fica fixo.
- A câmera do mapa se move com suavidade entre as cenas.
- Com "reduzir movimento" ativado no sistema, as transições são instantâneas.

## Celular

Uma coluna. O mapa ou gráfico fica fixo na metade de cima da tela (56% da altura) e os cartões de texto sobem por baixo. O contador e a legenda do mapa ficam compactos.

## Barra do topo e ranking

- **Barra fixa** (`.topo`): fundo igual ao da página, nome do estado em Fraunces itálico verde e a parte atual sublinhada em dourado. A altura fica em `--topo-h`, e o palco desconta esse valor para nada ficar por baixo dela. No celular são duas linhas.
- **Ranking** (página do Brasil): barras em verde e os três primeiros em dourado com contorno `#9A5E10`, também em negrito, para não depender só da cor. Todas as barras começam no zero.
