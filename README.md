# Como o Brasil usa o Pix

**Reportagem de dados animada sobre o Pix nos 27 estados e nas 5.570 cidades do Brasil.** Uma página nacional e uma reportagem para cada estado, que rolam, com mapa 3D e gráficos que reagem à rolagem, feitas com dados abertos do Banco Central e do IBGE.

> O dinheiro se concentra no Sudeste; o hábito, não.

O projeto começou pelo Ceará, que continua com a sua reportagem, o teaser e o material de divulgação.

**[Ver a reportagem do Brasil](https://nicolasdev-web.github.io/Pix_ceara/)** ([também no Vercel](https://pix-brasil.vercel.app)) · **[Ceará](https://nicolasdev-web.github.io/Pix_ceara/ce/)** · **[Assistir ao teaser do Ceará (24 s)](https://nicolasdev-web.github.io/Pix_ceara/video/)**

[![Teaser de 24 segundos: clique para assistir](site/video/poster.jpg)](https://nicolasdev-web.github.io/Pix_ceara/video/)

## Três níveis de leitura

| Nível | Endereço | O que mostra |
|---|---|---|
| **Brasil** | `/` | Panorama nacional: mapa 3D com uma coluna por estado, fatia de cada região, mapa plano das 5.570 cidades, ranking dos 27 estados em quatro critérios, busca de qualquer cidade e tabela |
| **Estado** | `/ce/`, `/sp/`, … | O mesmo roteiro da reportagem do Ceará, com os títulos escolhidos pelos números de cada estado |
| **Cidade** | `/ce/#c=2304400` | Cartão da cidade dentro da página do estado: posição no ranking, comparação com o estado, linha do tempo e botão de compartilhar |

## O que a reportagem mostra

Números de novembro de 2026, o último mês completo disponível na coleta (22/12/2026).

| Achado | Número |
|---|---|
| Valor recebido por Pix no Brasil em um mês | **R$ 3,25 trilhões** |
| Crescimento desde dez/2020 (primeiro mês completo) | **30 vezes** (de R$ 107 bi para R$ 3,25 tri por mês) |
| Parte do Sudeste no dinheiro, com 42% dos moradores | **57%** (era 51% em dez/2020) |
| Parte do estado de São Paulo, com 22% dos moradores | **39%**; só a cidade de São Paulo recebe 24% |
| Cidades onde mais da metade dos moradores faz Pix no mês | **5.092 de 5.571** (eram 0 em dez/2020) |
| Pessoas que fizeram Pix a cada 100 moradores, por região | de **65** (Nordeste) a **73** (Sudeste) |
| Empresas a mais recebendo Pix em 12 meses | **1,8 milhão** (+16%) |

O contraste é o mesmo achado do Ceará em escala nacional: o **dinheiro está concentrado** (e se concentrou mais), mas o **hábito está espalhado**. Nos estados, a história muda: em Santa Catarina quem mais recebe é Itajaí, não a capital; a fatia da cidade de São Paulo subiu de 39% para 60% (a de Fortaleza caiu de 58% para 49%); no Amazonas só 29 das 62 cidades passam da metade dos moradores fazendo Pix.

<p align="center">
  <img src="docs/img/02-concentracao.png" width="49%" alt="Coluna dourada de Fortaleza dominando o mapa de valor recebido">
  <img src="docs/img/03-habito.png" width="49%" alt="Mapa em tons de verde com as pessoas que fazem Pix a cada 100 moradores">
</p>

## Funcionalidades

- **Mapa 3D** (Three.js): uma coluna por estado (Brasil) ou por município (estados). A altura é um número, e o mapa se achata em mapa de cores quando a história pede comparação precisa. Chão e colunas são desenhados de uma vez só (3 chamadas de desenho por quadro), para aguentar os 853 municípios de Minas Gerais no celular.
- **Mapa plano das 5.570 cidades** (canvas 2D) na página nacional, carregado depois que a página abre.
- **Barra fixa no topo**: troca de estado de qualquer ponto da página (menu com busca e setas) e atalhos para as partes. Ao trocar de estado, a nova página abre na mesma parte.
- **Gráficos animados** (D3): crescimento do Pix, fatia da capital e do interior (estados) e de cada região (Brasil).
- **Títulos que se adaptam aos dados**: o roteiro é o mesmo em todos os estados, mas cada título é escolhido pelos números (por exemplo, "a fatia da capital encolheu" ou "cresceu"). As regras estão em [`docs/01-narrativa.md`](docs/01-narrativa.md).
- **Todos os números do texto vêm dos dados**: nenhum valor é digitado à mão no HTML.
- **Busca de cidade** no estado e no Brasil inteiro, com link direto. Links antigos do Ceará (`/#c=<código IBGE>`) continuam abrindo a cidade certa.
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
# http://127.0.0.1:8000/  (Brasil)   http://127.0.0.1:8000/ce/  (Ceará)
```

Bibliotecas e fontes ficam em `site/vendor/` e `site/fonts/`, então a página funciona offline.

### Atualizar os dados

```bash
python3 scripts/coletar_dados.py     # Pix (BC), população, nomes e regiões metropolitanas (IBGE): ~2 min
python3 scripts/coletar_malhas.py    # mapas do IBGE (só precisa rodar de novo se a malha mudar)
python3 scripts/gerar_paginas.py     # escreve site/index.html e site/<uf>/index.html
```

Só usa a biblioteca padrão do Python 3. Os dados brutos ficam em `dados_brutos/`, fora do git; com `--cache`, os dois coletores reaproveitam o que já foi baixado.

## Estrutura do repositório

```text
site/
  index.html                  página do Brasil (gerada a partir de scripts/modelos/brasil.html)
  ac/ … to/index.html         uma página por estado (gerada a partir de scripts/modelos/estado.html)
  css/, js/
    js/util.js                meses de referência e números em português
    js/dados.js               leitura dos dados de um estado e todos os cálculos
    js/narrativa.js           regras que escolhem os títulos de cada estado
    js/app.js                 cenas, rolagem, busca e tabela (estados)
    js/brasil-dados.js        cálculos da página do Brasil
    js/brasil.js              cenas, rolagem, busca e tabela (Brasil)
    js/topo.js                barra fixa: menu de estados, setas e atalhos para as partes
    js/mapa.js                mapa 3D (Three.js) com plano B em SVG
    js/mapa-cidades.js        mapa plano das 5.570 cidades (canvas)
    js/graficos.js            gráficos 2D (D3)
  dados/
    brasil.js, br-cidades.js  totais por estado e as cidades em três meses
    uf/<uf>.js                municípios de cada estado, mês a mês
    geo/                      malhas dos estados e dos municípios
  vendor/, fonts/             D3, Three.js e fontes locais
  video/                      teaser de 24 s do Ceará (MP4 + página + pôster)
scripts/                      coleta de dados, malhas e geração das páginas
  modelos/                    modelos HTML das páginas e da barra do topo
  video/                      código que gera os vídeos de divulgação (o do Brasil fica em brasil/)
social/                       material de divulgação
  video/, carrossel/          Ceará: vídeo de 35 s, texto do post e carrossel
  video-brasil/               Brasil: vídeo do ranking dos estados e texto do post
.github/workflows/            publicação automática no GitHub Pages
docs/                         ficha do projeto, narrativa, guia visual, referências e dados
```

## Decisões de projeto

A ficha do projeto está em [`docs/00-ficha-do-projeto.md`](docs/00-ficha-do-projeto.md). Resumo:

- **Cores** inspiradas no estilo de Sanzo Wada, como adaptação (sem citar páginas do livro, que não foram confirmadas). Contraste e daltonismo foram medidos: [`docs/02-guia-visual.md`](docs/02-guia-visual.md).
- **Estilo** editorial arejado, com títulos em serifa (Fraunces) e texto em Inter.
- **3D só onde a altura significa um número.** O restante é plano.
- **Cada título é a conclusão da parte**, escolhido pelos dados de cada estado: [`docs/01-narrativa.md`](docs/01-narrativa.md).

## Dados, métodos e limitações

| Dado | Fonte |
|---|---|
| Pix por município (mensal, desde nov/2020) | [Banco Central do Brasil, Estatísticas do Pix](https://dadosabertos.bcb.gov.br/dataset/pix) |
| População (estimativa), nomes e regiões metropolitanas | [IBGE](https://www.ibge.gov.br/), APIs de dados |
| Malhas dos estados e municípios | IBGE, API de malhas |

Como ler os números (o mesmo aviso aparece no rodapé das páginas):

- **Valor de Pix não é venda nem renda.** Inclui transferências entre pessoas.
- **A cidade é a do cadastro no banco**, não onde a compra aconteceu. Exemplos nos dados: Eusébio (CE), com 84 mil moradores, recebe R$ 3,3 bi por mês; em Pacaraima (RR), na fronteira, há mais gente fazendo Pix com cadastro na cidade do que moradores.
- **"A cada 100 moradores"** divide as pessoas físicas que pagaram Pix no mês pela população estimada, de todas as idades, e usa a mesma população para todos os meses.
- **Parte do Pix não tem cidade** (R$ 10,7 bi em nov/2026, 0,3%): fica fora das contas.
- **Meses incompletos ficam de fora** (nov/2020 e o mês corrente).

Detalhes, fórmulas e as armadilhas encontradas (o parâmetro `DataBase` da API do BC, a orientação dos polígonos do IBGE, o município sem malha) estão em [`docs/04-dados.md`](docs/04-dados.md).

## Publicar

O site é publicado automaticamente no **GitHub Pages** a cada push na `main`, pelo workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml), que envia a pasta `site/` como está (sem build):

- Brasil: <https://nicolasdev-web.github.io/Pix_ceara/>
- Ceará: <https://nicolasdev-web.github.io/Pix_ceara/ce/>
- Teaser em vídeo: <https://nicolasdev-web.github.io/Pix_ceara/video/>

O site também está no **Vercel**, em <https://pix-brasil.vercel.app>. Lá a publicação é manual, a partir da pasta `site/`:

```bash
cd site && npx vercel deploy --prod
```

## Créditos e licenças de terceiros

- Dados: Banco Central do Brasil e IBGE.
- [D3](https://d3js.org/) (ISC) e [Three.js](https://threejs.org/) r149 (MIT), com as licenças em `site/vendor/`.
- Fontes [Fraunces](https://github.com/undercasetype/Fraunces) e [Inter](https://rsms.me/inter/), sob a SIL Open Font License 1.1.
- O repositório ainda não define uma licença própria.
