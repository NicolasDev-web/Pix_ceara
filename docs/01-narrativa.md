# Narrativa

O roteiro abaixo é o do Ceará, o primeiro estado. Ele virou o modelo dos 27: as regras que adaptam cada título aos números estão em [Regras para os 27 estados](#regras-para-os-27-estados), e o roteiro da página nacional, em [Página do Brasil](#página-do-brasil).

**Mensagem central:** o Pix chegou ao Ceará inteiro, mas não da mesma forma em todo lugar. O dinheiro se concentra num lugar; o hábito, não.

**Tom:** claro e sério, como reportagem de dados, com leveza nas frases curtas. Cada título é a conclusão da parte.

Os números abaixo são os do mês de referência **novembro de 2026** (último mês completo), com dados baixados em 14/12/2026. O site recalcula tudo a partir de `site/dados/uf/ce.js`.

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

## Regras para os 27 estados

Todo estado segue o roteiro do Ceará. Os títulos são escolhidos no navegador por `site/js/narrativa.js`, a partir dos números; nenhum é escrito à mão. No Ceará, as regras produzem exatamente os títulos acima (conferido texto a texto contra a versão anterior).

| Cena | Regra | Exemplos (nov/2026) |
|---|---|---|
| Frase de abertura | Combina dois testes. **Dinheiro concentrado**: a capital é a cidade que mais recebe e tem pelo menos 1,3 vez a sua parte da população. **Hábito espalhado**: fração das cidades acima de 50 a cada 100 moradores (90% ou mais; de 60% a 90%; menos de 60%) | CE: "O dinheiro se concentra num lugar; o hábito, não." RR: "O dinheiro segue a população, mas o hábito ainda não chegou a muitas cidades." |
| Parte 1, concentração | Capital concentrada: "X tem a% dos moradores e recebe **b%** de todo o Pix". Capital proporcional: "… do Pix, quase na mesma proporção". A maior cidade não é a capital: "A cidade que mais recebe Pix não é a capital: Y fica com …" | SC: Itajaí 12%, Florianópolis 11%. AP, RO, RR, AC, MS: "quase na mesma proporção" |
| Parte 1, parágrafo | "As 10 maiores cidades" em estado com 50 cidades ou mais; senão, "as três maiores" | AP: "As três maiores cidades juntas recebem 87%" |
| Detalhe curioso | Só aparece quando a cidade com mais valor por morador (fora a capital) tem 3 vezes a mediana ou mais | Sai em AM, AP, RO e RN |
| Parte 2, fatias | A fatia da capital "encolheu" (caiu 2 pontos ou mais), "cresceu" (subiu 2 ou mais) ou "quase não mudou" | SP: "cresceu: de 39% para 60%". PR e SC: "quase não mudou" |
| Parte 3, hoje | 90% das cidades ou mais: "em N das M cidades, mais da metade…"; todas: "em todas as M cidades"; de 60% a 90%: "N das M cidades já passam…"; menos de 60%: "só N das M…" | RJ e RO: todas. AM: "só 29 das 62" |
| Parte 3, valor acima de 100 | Avisa que há mais gente com cadastro na cidade do que moradores | Pacaraima (RR), 752; Águas de São Pedro (SP), 110 |
| Parte 4, ritmo | Crescimento de empresas no interior contra a capital: diferença de até 3 pontos é "parecido"; mais que isso, diz quem cresce mais rápido | BA, MA, MT, PE, AL: interior mais rápido. RR: capital mais rápida |
| Parte 4, ranking | Entram cidades com 100 empresas ou mais um ano antes; se sobrarem menos de 10, o mínimo cai para 50 e depois 20. Dourado nas 5 que mais cresceram (3 se houver menos de 30 cidades no ranking) | |
| Casos à parte | Distrito Federal (um município só): sem concentração, curiosidade, fatias, os dois primeiros mapas de hábito e a busca; o hábito vira "Hoje, 81 a cada 100 moradores do Distrito Federal fazem Pix todo mês". Capital com o nome do estado (SP, RJ): "a cidade de São Paulo" | |

## Página do Brasil

Mesma estrutura, com estados e regiões no lugar de capital e interior (`site/js/brasil.js`).

| Cena | Título (nov/2026) | Peça principal |
|---|---|---|
| Abertura | "Em novembro de 2026, o Brasil recebeu R$ 3,25 tri por Pix" | Mapa 3D, uma coluna por estado |
| Parte 1 | "São Paulo tem 22% dos moradores do país e recebe 39% de todo o Pix" | Coluna dourada de SP, Sudeste destacado no chão e barras "de cada R$ 100" por região, com a parte dos moradores ao lado |
| Parte 2a | "Em seis anos, o Pix cresceu 30 vezes: de R$ 107,1 bi para R$ 3,25 tri por mês" | Linha que se desenha |
| Parte 2b | "A fatia do Sudeste cresceu: de 51% para 57%" | Uma linha por região; a que mais mudou em dourado, todas com o nome na ponta |
| Parte 3 | "Hoje, em 5.092 das 5.571 cidades, mais da metade dos moradores faz Pix todo mês" | Mapa plano das 5.570 cidades em três momentos, com contador |
| Parte 4 | "Em um ano, 1,8 milhão de empresas passaram a receber Pix no Brasil" | Colunas de crescimento por estado, as três maiores em dourado |
| Ranking | "Roraima é onde mais gente faz Pix: 93 a cada 100 moradores" (muda com o critério) | Lista dos 27 estados por uso, valor, valor por morador ou crescimento de empresas; o mapa acompanha, com os três primeiros nomeados |
| Fim | "Procure a sua cidade ou escolha um estado" | Busca nacional (o cartão leva à página do estado) e a grade dos 27 estados |

O achado nacional repete o do Ceará com um contraste mais forte: **o dinheiro se concentrou ainda mais** (o Sudeste foi de 51% para 57%), enquanto **o hábito se espalhou** (de 65 a 73 pessoas a cada 100 moradores, conforme a região).

**Por que linhas e não áreas empilhadas na Parte 2b:** com cinco regiões, a rampa de verdes do projeto não separa as cores (dois tons vizinhos ficam com ΔE 12,6, abaixo do mínimo de 15, medido com o validador de paleta). As linhas usam uma cor só, com destaque em dourado e o nome escrito em cada uma.
