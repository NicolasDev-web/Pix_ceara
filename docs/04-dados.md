# Dados

## Fontes

| Dado | Fonte | Observação |
|---|---|---|
| Pix por município | Banco Central, *Estatísticas do Pix*, recurso `TransacoesPixPorMunicipio` (mensal, desde nov/2020) | <https://dadosabertos.bcb.gov.br/dataset/pix> |
| População | IBGE, estimativa anual (tabela 6579); se faltar, Censo 2022 (tabela 4714) | O mesmo número é usado para todos os meses |
| Malha dos municípios | IBGE, via [tbrugz/geodata-br](https://github.com/tbrugz/geodata-br), coordenadas arredondadas | `site/dados/ce-municipios.*` |

## Como atualizar

```bash
python3 scripts/coletar_dados.py   # só biblioteca padrão; sobrescreve site/dados/pix-ceara.js e .json
```

Abra `site/index.html` no navegador (funciona com dois cliques, sem servidor). Para publicar, a pasta `site/` é estática (GitHub Pages, Vercel, Netlify).

## Armadilha da API do BC (descoberta ao testar)

O parâmetro `DataBase` **não é "o mês"**: a API devolve a série inteira **a partir** dele, e o `$top` corta o resultado. A versão anterior do script, que pedia um mês por vez e rotulava as linhas com o mês pedido, teria misturado os meses. O script atual pede tudo desde `202011` de uma vez (13,6 mil linhas para o Ceará) e lê o mês de cada linha (`AnoMes`). A API também não aceita `$skip`.

## Campos usados

| Campo | O que é | Onde entra |
|---|---|---|
| `VL_RecebedorPF` + `VL_RecebedorPJ` | Valor recebido por pessoas e empresas da cidade | valor recebido |
| `VL_PagadorPF` + `VL_PagadorPJ` | Valor pago | guardado para análises futuras |
| `QT_PES_PagadorPF` | Pessoas físicas que fizeram Pix | "a cada 100 moradores" |
| `QT_PES_RecebedorPJ` | Empresas que receberam Pix | Parte 4 |

## Cuidados (os mesmos do rodapé da página)

1. Valor de Pix não é venda nem renda: inclui transferências entre pessoas.
2. A cidade é a do cadastro no banco, não onde a compra aconteceu. Exemplo nos dados: Eusébio, com 84 mil moradores, recebe R$ 3,3 bi por mês.
3. Pode haver dupla contagem se a mesma pessoa aparecer em mais de um cadastro. Nenhuma cidade passa de 100 a cada 100 moradores.
4. Meses incompletos ficam de fora (`meses_parciais` no arquivo de dados): nov/2020 e o mês corrente.
5. Os dados do BC são revisados de vez em quando; rode o script de novo antes de publicar.
6. A lista da Região Metropolitana de Fortaleza (19 municípios) está em `scripts/comum.py`. Os nomes batem com os dados (Fortaleza + 18); confira se a composição oficial mudou.
7. A população é uma só (estimativa mais recente) para todos os meses, então a série "a cada 100 moradores" assume população constante.
