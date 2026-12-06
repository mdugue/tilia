export default {
  title: "Pôster",
  empty: "Ainda não há ninguém para um pôster",
  emptyHint:
    "Assim que houver pessoas na árvore, você pode criar um pôster aqui.",
  print: "Imprimir ou salvar como PDF",
  aroundWhom: "Em torno de",
  previewLabel: "Prévia do pôster “{{title}}”",
  sections: {
    what: "O que vai no pôster",
    look: "Visual",
    paper: "Tamanho do papel",
    print: "Impressão",
  },
  scope: {
    label: "Parte da árvore",
    ancestors: "Antepassados",
    fan: "Antepassados em leque",
    descendants: "Descendentes",
    all: "Todas as pessoas",
    lines: "Todos os ramos em leque",
  },
  highlight: "Destacar os antepassados de",
  linesHint:
    "Cada ramo é um leque: no centro quem o fundou, para fora os descendentes. Quando o sobrenome do ramo já aparece no centro, o leque mostra só o prenome. Em cor forte: os antepassados de {{name}}.",
  linesReadable: "Neste formato, {{percent}} % dos nomes têm pelo menos 6 pt.",
  laying: "Montando os leques…",
  layingHint:
    "Cada ramo ganha um leque, e todos são aproximados o máximo possível. Em uma família grande isso leva um ou dois segundos.",
  generations: "Gerações",
  generationCount_one: "{{count}} geração",
  generationCount_other: "{{count}} gerações",
  natural_one:
    "{{count}} pessoa, cerca de {{width}} × {{height}} cm em tamanho real.",
  natural_other:
    "{{count}} pessoas, cerca de {{width}} × {{height}} cm em tamanho real.",
  allLarge:
    "Com todas as pessoas, o pôster fica muito grande. Nos tamanhos comuns os nomes ficam pequenos; uma parte da árvore ou a impressão em várias folhas ajuda.",
  titleField: "Título",
  theme: {
    label: "Cores",
    parchment: "Pergaminho",
    white: "Branco",
    sage: "Sálvia",
    night: "Azul-noite",
  },
  font: {
    label: "Fonte",
    classic: "Clássica",
    modern: "Moderna",
    typewriter: "Máquina de escrever",
  },
  subtitle_one: "{{count}} pessoa",
  subtitle_other: "{{count}} pessoas",
  defaultTitle: {
    ancestors: "Os antepassados de {{name}}",
    fan: "Os antepassados de {{name}}",
    descendants: "Os descendentes de {{name}}",
  },
  paper: {
    A4: "A4",
    A3: "A3",
    A2: "A2",
    A1: "A1",
    A0: "A0",
    "2A0": "2A0",
    readable: "Tamanho legível",
    "50x70": "50 × 70 cm",
    "70x100": "70 × 100 cm",
  },
  recommended: "Recomendado",
  readability: {
    roomy: "muita margem",
    good: "legível ({{points}} pt)",
    small: "pequeno ({{points}} pt)",
    tooSmall: "pequeno demais ({{points}} pt)",
  },
  paperHint:
    "Legível significa nomes com pelo menos 8 pt. Quase toda impressora aceita A4 e A3; tamanhos maiores precisam de uma gráfica.",
  output: {
    label: "Saída",
    sheet: "Uma folha em tamanho real",
    A4: "Dividir em folhas A4",
    A3: "Dividir em folhas A3",
  },
  readableInfo:
    "Nesse tamanho ({{width}} × {{height}} cm), os nomes ficam fáceis de ler. Divida o pôster em folhas A4 ou A3, ou peça a uma gráfica uma impressão em rolo.",
  sheetInfo: "Um PDF em {{paper}}, do jeito que uma gráfica precisa.",
  tilesInfo_one: "{{count}} folha {{paper}}.",
  tilesInfo_other:
    "{{count}} folhas {{paper}} ({{columns}} × {{rows}}), com marcas de corte e 1 cm para colar. A primeira página mostra onde vai cada folha.",
  printHint:
    "Na janela de impressão, escolha “Tamanho real” ou 100 %, senão as medidas não batem.",
  tiles: {
    heading: "{{title}}: como montar o pôster",
    step1:
      "Disponha as folhas pelo nome: letras da esquerda para a direita, números de cima para baixo.",
    step2:
      "Em cada folha, exceto as da coluna da esquerda, corte a margem esquerda nas marcas; em cada folha abaixo da primeira fileira, também a margem de cima.",
    step3:
      "Sobreponha cada folha {{overlap}} cm à vizinha até as marcas tracejadas ficarem na borda, e cole.",
    label:
      "Folha {{name}} · fileira {{row}} de {{rows}}, coluna {{column}} de {{columns}}",
  },
};
