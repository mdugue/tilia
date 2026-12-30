export default {
  complete: {
    title: "Completar lugares",
    ready_one: "{{count, number}} lugar pode ser completado",
    ready_other: "{{count, number}} lugares podem ser completados",
    text: "O Urahn só preenche o que está vazio: coordenadas, tipo e onde o lugar fica. A busca é feita neste dispositivo.",
    action_one: "Completar {{count, number}} lugar",
    action_other: "Completar {{count, number}} lugares",
    done_one: "{{count, number}} lugar completado",
    done_other: "{{count, number}} lugares completados",
    groups: {
      certain: "Encontrados com certeza",
      choice: "Para conferir",
      unknown: "Fora do diretório de lugares",
    },
    unknownHint:
      "Na página de um lugar, você pode pesquisá-lo ou preencher os dados.",
    busy: "Procurando lugares…",
    failed: {
      title: "O diretório de lugares ainda não está aqui",
      text: "Na primeira vez, o Urahn o baixa da internet. Você está online?",
      retry: "Tentar de novo",
    },
    empty: "Não falta mais nada aqui",
    choose: "Que lugar é “{{name}}”?",
    take: "Completar “{{name}}”",
    credit: "Dados de lugares do GeoNames",
  },
  list: {
    all: "Todos",
    count: "{{shown, number}} de {{total, number}}",
    located: "Com coordenadas",
    locatedNo: "Sem coordenadas, não aparece no mapa",
    locatedShort: "Mapa",
    locatedYes: "Tem coordenadas e aparece no mapa",
    unlocated: "Sem coordenadas",
  },
  picker: {
    create: "Criar o lugar “{{name}}”",
    within: "em {{place}}",
  },
  problems: {
    position:
      "Não foi possível ler as coordenadas. Digite a latitude e a longitude, por exemplo “51.016, 13.65”.",
    name: "Um lugar precisa de um nome.",
    emptyName:
      "Um dos outros nomes está vazio. Digite o nome ou remova a linha.",
  },
  count_one: "{{count, number}} lugar",
  count_other: "{{count, number}} lugares",
  delete: {
    title: "Excluir “{{name}}”?",
    children_one: "O lugar subordinado sobe um nível.",
    children_other: "Os {{count}} lugares subordinados sobem um nível.",
    events_one: "Um evento fica sem lugar.",
    events_other: "{{count}} eventos ficam sem lugar.",
  },
  empty: {
    description: "Adicione o primeiro lugar, por exemplo um país ou uma vila.",
    title: "Ainda não há lugares",
  },
  events: {
    note: "Você altera os eventos na página da pessoa ou da família.",
    empty: "Ainda não há nenhum evento aqui.",
    more_one: "Mostrar mais {{count}}",
    more_other: "Mostrar mais {{count}}",
    title: "Eventos",
  },
  fields: {
    persons: "Pessoas",
    place: "Lugar",
    years: "Período",
    govId: "Identificador GOV",
    position: "Coordenadas",
    positionHint: "51.016, 13.65",
    name: "Nome",
    parent: "Fica em",
    parentNone: "Nível mais alto",
    type: "Tipo",
  },
  geocode: {
    credit: "Dados do OpenStreetMap",
    differs: "O resultado diz outra coisa:",
    failed: "A busca não funcionou. Você está online?",
    moved:
      "Os lugares agora são buscados em {{host}}. Clique de novo se o nome do lugar puder ser enviado para lá.",
    none: "Nenhum lugar encontrado com este nome.",
    off: "No momento não é possível buscar lugares. Tente de novo mais tarde.",
    results: "Resultados",
    search: "Buscar dados do lugar",
    take: "Usar",
    takeNamed: "Usar para {{field}}",
  },
  map: {
    all: "Mapa dos lugares",
    regions: "Área do mapa",
    approximate:
      "Localização aproximada: este lugar não tem coordenadas próprias; é exibido o lugar ao qual ele pertence.",
    label: "Mapa de {{name}}",
    move: "O lugar fica em outro ponto? Arraste o marcador até lá.",
    put: "Clique no mapa para colocar o lugar ali.",
  },
  matches_one: "{{count}} resultado",
  matches_other: "{{count}} resultados",
  mode: {
    label: "Visualização",
    list: "Lista",
    tree: "Árvore",
  },
  names: {
    languageShort: "Idioma",
    add: "Adicionar nome",
    description:
      "Nomes históricos ou em outros idiomas, se quiser com o período em que estiveram em uso.",
    language: "Idioma (p.\u00A0ex. la, pl)",
    name: "Nome",
    period: "Período (p.\u00A0ex. de 1350 a 1650)",
    removeNamed: "Remover “{{name}}”",
    title: "Outros nomes",
  },
  new: {
    action: "Novo lugar",
    around: "Também será criado: {{places}}",
    description:
      "Com “Buscar dados do lugar”, o Urahn preenche o tipo, a localização e outros nomes. Você também pode adicioná-los depois.",
    title: "Novo lugar",
  },
  noMatch: {
    description: "Nenhum lugar ou nome histórico corresponde à busca.",
    title: "Nenhum lugar encontrado",
  },
  research: {
    gov: "Buscar no GOV",
    govEntry: "Abrir no GOV",
    matricula: "Livros paroquiais no Matricula",
    osm: "Abrir no OpenStreetMap",
    title: "Procurar em outros sites",
  },
  search: "Buscar lugares",
  sections: {
    details: "Dados do lugar",
  },
  title: "Lugares",
  tree: {
    label: "Todos os lugares",
  },
  moves: {
    from: "Vieram de",
    label: "De onde as pessoas vieram para {{place}} e para onde foram",
    title: "De onde e para onde",
    to: "Foram para",
  },
  page: {
    withinNote:
      "O que fica neste lugar é definido na página de cada um desses lugares.",
    within: "Lugares que contém",
  },
} as const;
