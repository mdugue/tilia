export default {
  chart: {
    addParent: "Adicionar pai ou mãe",
    description: "Antepassados de {{name}} ao longo de {{count}} gerações",
    fanTitle: "Leque: {{name}}",
    pedigreeTitle: "Árvore de ascendência: {{name}}",
    repeated: "{{count}}× entre os antepassados",
  },
  detail: {
    empty:
      "Escolha uma pessoa no diagrama. As setas do teclado levam aos pais, ao filho e às casas vizinhas.",
    makeRoot: "Usar como pessoa de partida",
    occurrences: "Aparece {{count}}× (n.º\u00A0Sosa {{numbers}})",
    open: "Abrir pessoa",
    relation: "Parentesco",
    root: "Pessoa de partida",
    showInGraph: "Mostrar na árvore",
    sosa: "N.º Sosa",
    title: "Pessoa selecionada",
  },
  generations: {
    label: "Gerações",
    option_one: "{{count}} geração",
    option_other: "{{count}} gerações",
  },
  implex: {
    distinct: "distintos",
    generation: "Ger.",
    known: "conhecidos",
    legend:
      "As casas hachuradas mostram a mesma pessoa em vários lugares. Passe o cursor sobre uma casa ou selecione-a para destacar todas as ocorrências.",
    possible: "possíveis",
    title: "Implexo",
    total: "Implexo total: {{percent}}%",
  },
} as const;
