export default {
  chart: {
    description: "Antepassados de {{name}} ao longo de {{count}} gerações",
    fanTitle: "Leque: {{name}}",
    pedigreeTitle: "Árvore de ascendência: {{name}}",
    repeated: "{{count}}× entre os antepassados",
  },
  detail: {
    occurrences: "Aparece {{count}}× (n.º\u00A0Sosa {{numbers}})",
    sosa: "N.º Sosa",
  },
  implex: {
    distinct: "distintos",
    generation: "Ger.",
    known: "conhecidos",
    legend:
      "As casas hachuradas mostram a mesma pessoa em vários lugares. Passe o cursor sobre uma casa para destacar todas as ocorrências.",
    possible: "possíveis",
    title: "Implexo",
    total: "Implexo total: {{percent}}%",
  },
} as const;
