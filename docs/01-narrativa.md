# Narrativa

**Mensagem central:** o Pix chegou ao Ceará inteiro, mas não da mesma forma em todo lugar. O dinheiro se concentra num lugar; o hábito, não.

**Tom:** claro e sério, como reportagem de dados, com leveza nas frases curtas. Cada título é a conclusão da parte.

Os números abaixo são os do mês de referência **novembro de 2026** (último mês completo), com dados baixados em 14/12/2026. O site recalcula tudo a partir de `site/dados/pix-ceara.js`.

| Cena | Pergunta | Título | Peça principal | Conta |
|---|---|---|---|---|
| Abertura | Qual o tamanho disso? | "Em novembro de 2026, o Ceará recebeu R$ 75,3 bilhões por Pix" | Mapa levanta em 3D, uma coluna por município. Cartões: R$ 75,3 bi · 6,0 milhões de pessoas · 331,9 mil empresas | soma de `VL_RecebedorPF + VL_RecebedorPJ` |
| Parte 1 | Onde o dinheiro fica? | "Fortaleza tem 28% dos moradores e recebe 49% de todo o Pix" | Coluna dourada de Fortaleza + 100 quadradinhos de R$ 1 | valor de Fortaleza ÷ total do estado. As 10 maiores cidades somam 70%. Em dez/2020 Fortaleza tinha 58% |
| Detalhe | Todo número significa o que parece? | "Eusébio tem 84 mil moradores e recebeu R$ 3,3 bi em um mês" | Colunas de valor por morador | R$ 39 mil por morador contra R$ 3,8 mil na cidade mediana. Pelo cadastro, não pelo consumo |
| Parte 2a | Quanto cresceu? | "Em seis anos, o Pix cresceu 26 vezes: de R$ 2,9 bi para R$ 75,3 bi por mês" | Linha que se desenha | dez/2020 contra nov/2026 |
| Parte 2b | Quem ganhou espaço? | "A fatia de Fortaleza encolheu: de 58% para 49%" | Áreas empilhadas por região | Interior de 26% para 31%; região metropolitana de 16% para 20% |
| Parte 3a | O Pix chegou? | "Em dezembro de 2020, o Pix mal tinha chegado: 9 a cada 100 moradores" | Mapa de verdes, quase todo claro | `QT_PES_PagadorPF ÷ população × 100` |
| Parte 3b | E um ano atrás? | "Em novembro de 2025, 146 cidades já passavam de 50 a cada 100 moradores" | Mesmo mapa, mais escuro | Média do estado: 61 |
| Parte 3c | E hoje? | "Hoje, em 176 das 184 cidades, mais da metade dos moradores faz Pix todo mês" | Mapa + contador animado | Fora a capital (79): maior Guaramiranga (77), menor Piquet Carneiro (43) |
| Parte 4 | O comércio entrou? | "Em um ano, 51,8 mil empresas passaram a receber Pix, e o ritmo é parecido na capital e no interior" | Colunas de crescimento em %; as 5 maiores em dourado, com nome | `QT_PES_RecebedorPJ` (nov/2026 ÷ nov/2025). Fortaleza +17%, região metropolitana +23%, interior +18%. Só cidades com 100+ empresas no início entram no ranking |
| Fim | E a minha cidade? | "Procure a sua cidade e compare" | Busca com cartão, posição no ranking, linha da cidade contra o estado e botão de compartilhar | link direto: `#c=<código IBGE>` |

## Por que a história funciona

O contraste entre as Partes 1 e 3 é o achado: **o dinheiro está concentrado (Fortaleza 49%, dez cidades 70%), mas o hábito está espalhado** (176 de 184 cidades acima de 50 a cada 100 moradores). A Parte 4 reforça: o comércio entra no Pix em todo lugar.
