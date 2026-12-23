# Ficha do projeto: Como o Ceará usa o Pix

Aprovada em 14/12/2026, ao fim das etapas de conversa (projeto, cores, estética, roteiro).

1. **Objetivo e público:** relatório animado, para portfólio, que mostra como o Pix cresce nos municípios do Ceará e compara as cidades. Quem vê é o público geral. A pessoa deve entender os dados e aprender algo novo.
2. **Dados:** Banco Central (Pix por município, desde nov/2020) e IBGE (população e mapa). Aproveitados do zip: a ideia da coleta, o mapa dos 184 municípios e os textos de cuidado, depois de testar tudo com dados reais. O visual foi refeito do zero.
3. **Cores:** fundo `#EEF3F0`, texto e títulos `#14323A`, gráficos `#0E8A7D`, rótulos verdes `#0B6F65`, destaque `#E8A33D`, rótulos e linhas finas de destaque `#9A5E10`.
4. **Estilo:** editorial arejado (A), com números grandes e cartões de resumo (B). Títulos em serifa, texto corrido sem serifa, fontes gratuitas, tom claro e sério com leveza.
5. **Estrutura:** uma página que rola, com o gráfico fixo na tela enquanto o texto passa. O mapa do Ceará é a peça principal.
6. **3D pontual:** só na abertura e na câmera que viaja, quando a altura significa volume de Pix. O resto é 2D, com versão plana automática em aparelho fraco.
7. **Celular:** uma coluna, com o mapa na metade de cima e o texto subindo por baixo.
8. **Roteiro, abertura:** "Em [mês], o Ceará recebeu R$ XX bilhões por Pix". O mapa levanta em 3D.
9. **Partes 1 e 2:** "De cada R$ 100 recebidos por Pix, R$ XX ficam em Fortaleza". Depois: "Em XX anos, o Pix foi de R$ XX milhões para R$ XX bilhões por mês".
10. **Partes 3 e 4:** "Em XX das 184 cidades, mais da metade dos moradores faz Pix todo mês". Depois: "XX mil empresas a mais recebem Pix do que há um ano".
11. **Fim:** "Procure a sua cidade e compare", com busca, cartão da cidade e botão de compartilhar, mais "como ler os números".
12. **Cuidados:** os XX serão trocados pelos números reais, e os títulos serão ajustados ao que os dados mostrarem. Nada será citado sem confirmação.

## O que mudou ao construir (e por quê)

- **Os XX viraram números reais**, calculados no navegador a partir dos dados (nenhum número do texto é digitado à mão). Os títulos finais estão em `01-narrativa.md`.
- **A Parte 3 virou três cenas** (dez/2020, nov/2025, nov/2026), para o leitor ver o hábito se espalhando.
- **Foi acrescentado um "detalhe curioso" (Eusébio)** entre as Partes 1 e 2, porque os dados mostraram um caso em que o valor de Pix não representa o consumo local. Ele ilustra o cuidado "a cidade é a do cadastro".
- **A Parte 4 mostra o crescimento em %** (e não empresas novas em número), porque o número absoluto repetiria a concentração da Parte 1. O contraste é o que torna a parte interessante.
- **Meses parciais ficaram de fora:** nov/2020 (o Pix nasceu no dia 16) e dez/2026 (em andamento).

## Expansão para o Brasil (22/12/2026)

Decidido com o autor: **fazer em fases, com piloto**; **o mesmo roteiro em todos os estados, com títulos que se adaptam aos dados**; e **a cidade como cartão dentro da página do estado** (sem uma página por cidade).

- **Três níveis:** Brasil (`/`), estado (`/<uf>/`) e cidade (`/<uf>/#c=<código IBGE>`). O Ceará virou a primeira instância do modelo; os textos dele saem iguais aos de antes.
- **Piloto:** CE (regressão), SP (645 cidades, desempenho), AM (hábito baixo, capital com 85%), DF (um município só), SC (capital que não é a maior) e RR (cadastros acima de 100 a cada 100). Os ajustes feitos no piloto viraram regras (`docs/01-narrativa.md`).
- **Desempenho:** o mapa 3D desenha o chão numa geometria só e as colunas numa malha instanciada, e os estados com 300 municípios ou mais usam a malha mínima do IBGE. Minas Gerais foi de 20 para 41 quadros por segundo no teste (renderização por software).
- **Enquadramento:** todo estado cabe na mesma caixa do Ceará (100 × 122). Nas vistas inclinadas, estados mais largos que altos ganham um pouco menos de zoom, para a perspectiva não cortar a borda.
- **Endereços:** a página do Brasil ocupa a raiz; links antigos do Ceará (`/#c=<código>`) são redirecionados para `/ce/#c=<código>`.
- **Fora desta etapa:** vídeo e carrossel continuam só do Ceará; imagens de compartilhamento por estado ainda não existem (só o Ceará tem `og:image`).
