export default {
  actions: {
    showInTree: "Mostrar na árvore",
  },
  empty: {
    noPersons: "Ainda não há pessoas",
    noPersonsHint:
      "Assim que houver pessoas, você poderá ver aqui qual é o parentesco entre elas.",
    pickHint:
      "Escolha a pessoa A e a pessoa B. O Urahn mostra então qual é o parentesco entre elas e o caminho que as liga.",
    sameHint: "É a mesma pessoa duas vezes. Escolha outra para A ou B.",
  },
  facts: {
    commonAncestors: "Antepassados comuns",
    half: "Parentesco unilateral: um único antepassado comum.",
    kind: {
      blood: "Consanguinidade",
      "in-law": "Afinidade",
      partner: "União",
      step: "Família recomposta",
      other: "Ligação distante",
    },
    nonBiological:
      "O caminho passa por relações não biológicas (adoção, criação, família recomposta ou tutela).",
    share: "Ascendência em comum",
  },
  figures: {
    degree: "{{degree}}º grau",
    degreeLabel: "Grau de parentesco segundo o direito civil",
    down: "descendo até {{name}}",
    generations_one: "{{count}} geração",
    generations_other: "{{count}} gerações",
    up: "subindo a partir de {{name}}",
  },
  headline: "{{b}} é {{term}} de {{a}}",
  notRelated: {
    description:
      "Não há nenhuma ligação entre essas duas pessoas em até {{count}} passos.",
    hint: "Se faltarem vínculos com pais, filhos ou cônjuges, um parentesco pode passar despercebido.",
    title: "Nenhum parentesco encontrado",
  },
  path: {
    fold: "Mostrar menos",
    folded_one: "Mais {{count}} geração",
    folded_other: "Mais {{count}} gerações",
    label: "Caminho de {{a}} até {{b}}",
    partnerLink: "cônjuge de",
    step: {
      child: "Filho(a)",
      daughter: "Filha",
      father: "Pai",
      husband: "Marido",
      mother: "Mãe",
      parent: "Genitor",
      partner: "Cônjuge",
      son: "Filho",
      wife: "Esposa",
    },
    title: "É assim que são parentes",
  },
  choose: "Escolher pessoa",
  personA: "Pessoa A",
  personB: "Pessoa B",
  relationships: {
    label: "Escolha qual parentesco mostrar",
    title_one: "Parentes de {{count}} maneira",
    title_other: "Parentes de {{count}} maneiras",
    via: "por {{name}}",
  },
  subtitle: "Qual é o parentesco entre duas pessoas?",
  swap: "Trocar as pessoas",
  title: "Parentesco",
} as const;
