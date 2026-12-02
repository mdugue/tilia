export default {
  problems: {
    name: "Um lugar precisa de um nome.",
    emptyName:
      "Um dos outros nomes está vazio. Digite o nome ou remova a linha.",
  },
  count_one: "{{count}} lugar",
  count_other: "{{count}} lugares",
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
    events: "Eventos",
    govId: "Identificador GOV",
    lat: "Latitude",
    latInvalid: "Um número de −90 a 90",
    lng: "Longitude",
    lngInvalid: "Um número de −180 a 180",
    name: "Nome",
    parent: "Fica em",
    parentNone: "Nível mais alto",
    type: "Tipo",
  },
  geocode: {
    failed: "A busca não funcionou. Você está online?",
    hint: "Consulta o nome do lugar no OpenStreetMap (Nominatim).",
    none: "Nenhum lugar encontrado com este nome.",
    results: "Resultados",
    search: "Buscar coordenadas",
  },
  links: {
    gov: "Abrir no GOV",
    osm: "Abrir no OpenStreetMap",
  },
  map: {
    approximate:
      "Localização aproximada: este lugar não tem coordenadas próprias; é exibido o lugar ao qual ele pertence.",
    label: "Mapa de {{name}}",
    none: "Ainda sem coordenadas. Digite-as abaixo ou busque pelo nome do lugar.",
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
    edit: "Editar nome",
    editNamed: "Editar “{{name}}”",
    empty: "Ainda não há outros nomes.",
    language: "Idioma (p.\u00A0ex. la, pl)",
    name: "Nome",
    period: "Período (p.\u00A0ex. de 1350 a 1650)",
    removeNamed: "Remover “{{name}}”",
    title: "Outros nomes",
  },
  new: {
    action: "Novo lugar",
    description:
      "As coordenadas, o identificador GOV e outros nomes podem ser adicionados depois.",
    title: "Novo lugar",
  },
  noMatch: {
    description: "Nenhum lugar ou nome histórico corresponde à busca.",
    title: "Nenhum lugar encontrado",
  },
  search: "Buscar lugares",
  sections: {
    details: "Dados do lugar",
  },
  title: "Lugares",
  tree: {
    eventCount_one: "{{count}} evento (incluindo lugares subordinados)",
    eventCount_other: "{{count}} eventos (incluindo lugares subordinados)",
    label: "Todos os lugares",
  },
  edit: {
    hint: "Os nomes em outros idiomas e de outras épocas ficam mais abaixo.",
  },
  page: {
    withinNote:
      "O que fica neste lugar é definido na página de cada um desses lugares.",
    coordinates: "Coordenadas",
    within: "Lugares que contém",
  },
} as const;
