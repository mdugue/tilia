export default {
  title: "Póster",
  empty: "Aún no hay nadie para un póster",
  emptyHint:
    "En cuanto haya personas en el árbol, podrás diseñar aquí un póster.",
  print: "Imprimir o guardar como PDF",
  aroundWhom: "En torno a",
  previewLabel: "Vista previa del póster «{{title}}»",
  sections: {
    what: "Qué va en el póster",
    look: "Diseño",
    paper: "Tamaño de papel",
    print: "Impresión",
  },
  scope: {
    label: "Parte del árbol",
    ancestors: "Antepasados",
    fan: "Antepasados en abanico",
    descendants: "Descendientes",
    all: "Todas las personas",
    lines: "Todas las ramas en abanico",
  },
  highlight: "Resaltar los antepasados de",
  linesHint:
    "Cada rama es un abanico: en el centro quien la fundó, hacia fuera los descendientes. Cuando el apellido de la rama ya figura en el centro, el abanico muestra solo el nombre de pila. En color intenso: los antepasados de {{name}}.",
  linesReadable:
    "En este formato, el {{percent}} % de los nombres mide al menos 6 pt.",
  laying: "Colocando los abanicos…",
  layingHint:
    "Cada rama recibe un abanico y todos se juntan lo más posible. En una familia grande tarda uno o dos segundos.",
  generations: "Generaciones",
  generationCount_one: "{{count}} generación",
  generationCount_other: "{{count}} generaciones",
  natural_one:
    "{{count}} persona, unos {{width}} × {{height}} cm a tamaño real.",
  natural_other:
    "{{count}} personas, unos {{width}} × {{height}} cm a tamaño real.",
  allLarge:
    "Con todas las personas el póster se vuelve muy grande. En los tamaños habituales los nombres quedan pequeños; ayuda elegir una parte del árbol o imprimir en varias hojas.",
  titleField: "Título",
  theme: {
    label: "Colores",
    parchment: "Pergamino",
    white: "Blanco",
    sage: "Salvia",
    night: "Azul noche",
  },
  font: {
    label: "Fuente",
    classic: "Clásica",
    modern: "Moderna",
    typewriter: "Máquina de escribir",
  },
  subtitle_one: "{{count}} persona",
  subtitle_other: "{{count}} personas",
  defaultTitle: {
    ancestors: "Los antepasados de {{name}}",
    fan: "Los antepasados de {{name}}",
    descendants: "Los descendientes de {{name}}",
  },
  paper: {
    A4: "A4",
    A3: "A3",
    A2: "A2",
    A1: "A1",
    A0: "A0",
    "2A0": "2A0",
    readable: "Tamaño legible",
    "50x70": "50 × 70 cm",
    "70x100": "70 × 100 cm",
  },
  recommended: "Recomendado",
  readability: {
    roomy: "mucho margen",
    good: "legible ({{points}} pt)",
    small: "pequeño ({{points}} pt)",
    tooSmall: "demasiado pequeño ({{points}} pt)",
  },
  paperHint:
    "Legible significa nombres de al menos 8 pt. Casi cualquier impresora admite A4 y A3; los tamaños mayores, una imprenta o copistería.",
  output: {
    label: "Salida",
    sheet: "Una hoja a tamaño real",
    A4: "Repartir en hojas A4",
    A3: "Repartir en hojas A3",
  },
  readableInfo:
    "Con este tamaño ({{width}} × {{height}} cm) los nombres se leen bien. Reparte el póster en hojas A4 o A3, o pide a una imprenta una impresión en rollo.",
  sheetInfo: "Un PDF en {{paper}}, tal como lo necesita una imprenta.",
  tilesInfo_one: "{{count}} hoja {{paper}}.",
  tilesInfo_other:
    "{{count}} hojas {{paper}} ({{columns}} × {{rows}}), con marcas de corte y 1 cm para pegar. La primera página muestra dónde va cada hoja.",
  printHint:
    "En el diálogo de impresión elige «Tamaño real» o 100 %, o las medidas no coincidirán.",
  tiles: {
    heading: "{{title}}: cómo montar el póster",
    step1:
      "Coloca las hojas según su nombre: letras de izquierda a derecha, números de arriba abajo.",
    step2:
      "En cada hoja, salvo las de la columna izquierda, corta el margen izquierdo por las marcas; en cada hoja bajo la fila superior, también el margen superior.",
    step3:
      "Superpón cada hoja {{overlap}} cm sobre su vecina hasta que las marcas discontinuas queden en el borde, y pégala.",
    label:
      "Hoja {{name}} · fila {{row}} de {{rows}}, columna {{column}} de {{columns}}",
  },
};
