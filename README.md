# Como o Ceará usa o Pix

**Reportagem de dados animada sobre o Pix nos 184 municípios do Ceará.** Uma página que rola, com mapa 3D e gráficos que reagem à rolagem, construída com dados abertos do Banco Central e do IBGE.

> O dinheiro se concentra num lugar; o hábito, não.

**[Ver a reportagem online](https://nicolasdev-web.github.io/Pix_ceara/)** · **[Assistir ao teaser (24 s)](https://nicolasdev-web.github.io/Pix_ceara/video/)**

[![Teaser de 24 segundos: clique para assistir](site/video/poster.jpg)](https://nicolasdev-web.github.io/Pix_ceara/video/)

## O que a reportagem mostra

Números de novembro de 2026, o último mês completo disponível na coleta (14/12/2026).

| Achado | Número |
|---|---|
| Valor recebido por Pix no Ceará em um mês | **R$ 75,3 bilhões** |
| Crescimento desde dez/2020 (primeiro mês completo) | **26 vezes** (de R$ 2,9 bi para R$ 75,3 bi por mês) |
| Parte de Fortaleza no dinheiro, com 28% dos moradores | **49%** (era 58% em dez/2020) |
| Cidades onde mais da metade dos moradores faz Pix no mês | **176 de 184** (eram 0 em dez/2020) |
| Empresas a mais recebendo Pix em 12 meses | **51,8 mil** (+18,5%), com ritmo parecido na capital e no interior |

O contraste entre a segunda e a quarta linha é o achado central: o **dinheiro está concentrado**, mas o **hábito está espalhado**.

<p align="center">
  <img src="docs/img/02-concentracao.png" width="49%" alt="Coluna dourada de Fortaleza dominando o mapa de valor recebido">
  <img src="docs/img/03-habito.png" width="49%" alt="Mapa em tons de verde com as pessoas que fazem Pix a cada 100 moradores">
</p>

## Funcionalidades

- **Mapa 3D por município** (Three.js): a altura de cada coluna é um número, e o mapa se achata em mapa de cores quando a história pede comparação precisa.
- **Gráficos animados** (D3): crescimento do Pix e fatia de cada região ao longo do tempo.
- **Rolagem narrativa**: o visual fica fixo e o texto passa ao lado. A câmera do mapa viaja entre as cenas.
- **Busca da sua cidade**: posição no ranking, comparação com o estado, linha do tempo e botão de compartilhar, com link direto (`#c=<código IBGE>`).
- **Todos os números do texto vêm dos dados**: nenhum valor é digitado à mão no HTML.
- **Tabela completa** dos 184 municípios, ordenável.
- **Celular em primeiro lugar**: uma coluna, com o mapa na metade de cima e o texto subindo por baixo.
- **Acessível e resiliente**: respeita "reduzir movimento", navega por teclado, não depende só de cor (nomes e valores escritos) e, sem WebGL, cai para um mapa plano em SVG.

<p align="center">
  <img src="docs/img/04-empresas.png" width="62%" alt="Colunas de crescimento de empresas recebendo Pix, com as cinco maiores em dourado">
  <img src="docs/img/05-celular.png" width="26%" alt="Versão para celular">
</p>

## Como rodar

Não há instalação nem etapa de build. A pasta `site/` é estática.

```bash
# opção 1: abrir direto
xdg-open site/index.html            # ou dê dois cliques no arquivo

# opção 2: servidor local
cd site && python3 -m http.server 8000
# http://127.0.0.1:8000/
```

Bibliotecas e fontes ficam em `site/vendor/` e `site/fonts/`, então a página funciona offline.

### Atualizar os dados

```bash
python3 scripts/coletar_dados.py
```

Só usa a biblioteca padrão do Python 3. Baixa o Pix por município (Banco Central) e a população (IBGE) e reescreve `site/dados/pix-ceara.js` e `.json`. Os dados brutos ficam em `dados_brutos/`, fora do git.

## Estrutura do repositório

```
site/
  index.html, css/, js/       a página
    js/dados.js               leitura dos dados e todos os cálculos
    js/mapa.js                mapa 3D (Three.js) com plano B em SVG
    js/graficos.js            gráficos 2D (D3)
    js/app.js                 cenas, rolagem, busca, tabela
  dados/                      Pix + população e malha dos municípios
  vendor/, fonts/             D3, Three.js e fontes locais
  video/                      teaser de 24 s (MP4 + página + pôster)
scripts/                      coleta de dados (Banco Central + IBGE)
  video/                      código que gera o vídeo de divulgação (página animada, render, música)
social/                       material de divulgação: vídeo de 35 s (4:5), texto do post e carrossel em PDF
.github/workflows/            publicação automática no GitHub Pages
docs/                         ficha do projeto, narrativa, guia visual, referências e dados
```

## Decisões de projeto

A ficha aprovada do projeto está em [`docs/00-ficha-do-projeto.md`](docs/00-ficha-do-projeto.md). Resumo:

- **Cores** inspiradas no estilo de Sanzo Wada, como adaptação (sem citar páginas do livro, que não foram confirmadas). Contraste e daltonismo foram medidos: [`docs/02-guia-visual.md`](docs/02-guia-visual.md).
- **Estilo** editorial arejado, com títulos em serifa (Fraunces) e texto em Inter.
- **3D só onde a altura significa um número.** O restante é plano.
- **Cada título é a conclusão da parte**, e o roteiro completo está em [`docs/01-narrativa.md`](docs/01-narrativa.md).

## Dados, métodos e limitações

| Dado | Fonte |
|---|---|
| Pix por município (mensal, desde nov/2020) | [Banco Central do Brasil, Estatísticas do Pix](https://dadosabertos.bcb.gov.br/dataset/pix) |
| População (estimativa) | [IBGE](https://www.ibge.gov.br/) |
| Malha dos municípios | IBGE, via [geodata-br](https://github.com/tbrugz/geodata-br) |

Como ler os números (o mesmo aviso aparece no rodapé da página):

- **Valor de Pix não é venda nem renda.** Inclui transferências entre pessoas.
- **A cidade é a do cadastro no banco**, não onde a compra aconteceu. Exemplo nos dados: Eusébio, com 84 mil moradores, recebe R$ 3,3 bi por mês.
- **"A cada 100 moradores"** divide as pessoas físicas que pagaram Pix no mês pela população estimada, de todas as idades, e usa a mesma população para todos os meses.
- **Meses incompletos ficam de fora** (nov/2020 e o mês corrente).

Detalhes, fórmulas e uma armadilha da API do Banco Central (o parâmetro `DataBase` devolve a série a partir do mês, não só o mês) estão em [`docs/04-dados.md`](docs/04-dados.md).

## Publicar

O site é publicado automaticamente no **GitHub Pages** a cada push na `main`, pelo workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml), que envia a pasta `site/` como está (sem build):

- Reportagem: <https://nicolasdev-web.github.io/Pix_ceara/>
- Teaser em vídeo: <https://nicolasdev-web.github.io/Pix_ceara/video/>

A pasta `site/` também pode ser publicada na Vercel ou na Netlify (diretório raiz: `site`).

## Créditos e licenças de terceiros

- Dados: Banco Central do Brasil e IBGE.
- [D3](https://d3js.org/) (ISC) e [Three.js](https://threejs.org/) r149 (MIT), com as licenças em `site/vendor/`.
- Fontes [Fraunces](https://github.com/undercasetype/Fraunces) e [Inter](https://rsms.me/inter/), sob a SIL Open Font License 1.1.
- O repositório ainda não define uma licença própria.
