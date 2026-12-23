# Dados

## Fontes

| Dado | Fonte | Observação |
|---|---|---|
| Pix por município | Banco Central, *Estatísticas do Pix*, recurso `TransacoesPixPorMunicipio` (mensal, desde nov/2020) | <https://dadosabertos.bcb.gov.br/dataset/pix> |
| População | IBGE, estimativa anual (tabela 6579, todos os municípios); se faltar, Censo 2022 (tabela 4714) | O mesmo número é usado para todos os meses. Um município sem a estimativa mais recente pega a do ano anterior |
| Nomes dos municípios | IBGE, API de localidades (`/municipios?view=nivelado`) | Grafia oficial, com acentos e minúsculas ("Pau d'Arco") |
| Regiões metropolitanas | IBGE, API de localidades (`/regioes-metropolitanas`) | Usada para separar capital, região metropolitana e interior |
| Malhas | IBGE, API de malhas v3 | Estados com 300 municípios ou mais na qualidade "mínima"; os demais na "intermediária" |

## Como atualizar

```bash
python3 scripts/coletar_dados.py     # Pix, população, nomes e RMs; ~2 min, 27 pedidos ao BC
python3 scripts/coletar_malhas.py    # mapas
python3 scripts/gerar_paginas.py     # páginas do Brasil e dos estados
```

Os dois coletores aceitam `--cache`, que reaproveita as respostas guardadas em `dados_brutos/` (fora do git). Para publicar, a pasta `site/` é estática (GitHub Pages, Vercel, Netlify).

## Arquivos gerados

| Arquivo | Variável | Conteúdo |
|---|---|---|
| `site/dados/uf/<uf>.js` | `PIX_UF` | Dados do estado (nome, artigo, capital, RM) e, para cada município, `id`, `nome`, `grupo` (`capital`, `rm`, `interior`), `pop` e as séries mensais `rec`, `pf`, `pj` |
| `site/dados/brasil.js` | `PIX_BR` | Totais por estado, mês a mês (`rec`, `pag`, `pf`, `pj`, `rec_cap`, `c50` = cidades acima de 50 a cada 100), e a linha "não informado" |
| `site/dados/br-cidades.js` | `PIX_BR_CIDADES` | As 5.571 cidades em três meses (primeiro completo, um ano antes da referência, referência) |
| `site/dados/geo/<uf>.js` | `GEO_UF` | Malha dos municípios do estado |
| `site/dados/geo/estados.js` | `GEO_ESTADOS` | Malha dos 27 estados (id = sigla) |
| `site/dados/geo/br-municipios.js` | `GEO_BR_MUNICIPIOS` | Malha leve de todas as cidades, para o mapa plano nacional (2,7 MB, carregada depois da página) |

Todos são `window.<VAR> = <json>;`, para a página abrir com dois cliques, sem servidor. O valor pago (`pag`) só entra no arquivo do Brasil; as séries por município estão completas em `dados_brutos/bc/`.

## Armadilhas encontradas

1. **O parâmetro `DataBase` da API do BC não é "o mês"**: a API devolve a série inteira **a partir** dele, e o `$top` corta o resultado. Pedimos tudo desde `202011` e lemos o mês de cada linha (`AnoMes`). A API também não aceita `$skip`, então o pedido é feito estado por estado (São Paulo: 47,7 mil linhas, 21 MB).
2. **Há uma linha "NAO INFORMADO"**, sem município nem estado (R$ 10,7 bi em nov/2026, 0,3% do total). Ela fica fora de todas as contas e aparece como aviso no rodapé da página do Brasil.
3. **O IBGE segue a regra do GeoJSON** (anel externo no sentido anti-horário) e o D3 espera o contrário. Sem reorientar, o D3 entende cada município como "o mundo inteiro menos o município". `coletar_malhas.py` reorienta e confere.
4. **Um município não tem malha**: Boa Esperança do Norte (MT, 5101837), criado há pouco. Aparece na tabela, na busca e no cartão, mas não no mapa. No arredondamento da malha nacional leve, mais um município muito pequeno some do mapa plano.
5. **A RIDE da Grande Teresina** está cadastrada no Maranhão e inclui cidades dos dois estados: a "região metropolitana" de cada estado usa só os municípios do próprio estado. Rio Branco (AC) e Campo Grande (MS) não têm RM no IBGE, e esses estados têm só capital e interior.
6. **Cadastro fora do lugar**: há cidades com mais de 100 pessoas fazendo Pix a cada 100 moradores (Pacaraima, RR, com 752; Águas de São Pedro, SP, com 110). As páginas avisam quando isso acontece.

## Campos usados

| Campo | O que é | Onde entra |
|---|---|---|
| `VL_RecebedorPF` + `VL_RecebedorPJ` | Valor recebido por pessoas e empresas da cidade | valor recebido |
| `VL_PagadorPF` + `VL_PagadorPJ` | Valor pago | totais por estado, para análises futuras |
| `QT_PES_PagadorPF` | Pessoas físicas que fizeram Pix | "a cada 100 moradores" |
| `QT_PES_RecebedorPJ` | Empresas que receberam Pix | Parte 4 |

## Cuidados (os mesmos do rodapé das páginas)

1. Valor de Pix não é venda nem renda: inclui transferências entre pessoas.
2. A cidade é a do cadastro no banco, não onde a compra aconteceu. Exemplo nos dados: Eusébio, com 84 mil moradores, recebe R$ 3,3 bi por mês.
3. Pode haver dupla contagem se a mesma pessoa aparecer em mais de um cadastro, e cadastros de quem vive em outro lugar (ver armadilha 6).
4. Meses incompletos ficam de fora (`meses_parciais` nos arquivos de dados): nov/2020 e o mês corrente.
5. Os dados do BC são revisados de vez em quando; rode os scripts de novo antes de publicar.
6. A população é uma só (estimativa mais recente) para todos os meses, então a série "a cada 100 moradores" assume população constante.
