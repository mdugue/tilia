export default {
  actions: {
    open: "Abrir {{name}}",
    showInGraph: "Mostrar {{name}} na árvore",
  },
  empty: {
    noPersons: "Ainda não há pessoas",
    noPersonsHint:
      "Assim que houver pessoas, você poderá ver aqui qual é o parentesco entre elas.",
    pick: "Escolha duas pessoas",
    pickHint:
      "Escolha a pessoa A e a pessoa B, e o Urahn mostra qual é o parentesco entre elas, com o caminho exato que as liga.",
    same: "A mesma pessoa duas vezes",
    sameHint: "Escolha outra pessoa em um dos dois campos.",
  },
  facts: {
    commonAncestors: "Antepassados comuns",
    degree: "Grau de parentesco (direito civil)",
    down: "Gerações para baixo",
    half: "Parentesco unilateral: um único antepassado comum.",
    kind: {
      blood: "Consanguinidade",
      "in-law": "Afinidade",
      partner: "União",
      self: "A mesma pessoa",
      step: "Família recomposta",
    },
    nonBiological:
      "O caminho passa por relações não biológicas (adoção, criação, família recomposta ou tutela).",
    share: "Ascendência em comum",
    title: "Em números",
    type: "Tipo",
    up: "Gerações para cima",
  },
  headline: "{{b}} é {{term}} de {{a}}",
  notRelated: {
    description:
      "Em {{count}} gerações, não há nenhum parentesco entre essas duas pessoas.",
    hint: "Se faltarem vínculos com pais, filhos ou cônjuges, um parentesco pode passar despercebido.",
    title: "Nenhum parentesco encontrado",
  },
  path: {
    branch: "Linha de {{name}}",
    parentLink: "Filho/a de",
    partner: "Cônjuge",
    partnerLink: "Cônjuge de",
    title: "É assim que são parentes",
  },
  personA: "Pessoa A",
  personB: "Pessoa B",
  relationships: {
    distance: "{{up}} ↑ / {{down}} ↓",
    label: "Escolha qual parentesco mostrar",
    title_one: "Parentes de {{count}} maneira",
    title_other: "Parentes de {{count}} maneiras",
  },
  subtitle: "Qual é o parentesco entre duas pessoas?",
  swap: "Trocar as pessoas",
  title: "Parentesco",
} as const;
