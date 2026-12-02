export default {
  scan: {
    label: "Digitalizações da fonte",
    add: "Adicionar digitalização",
    remove: "Remover digitalização",
    previous: "Digitalização anterior",
    next: "Próxima digitalização",
    position: "{{current}} de {{total}}",
    closer: "Ampliar",
    fit: "Mostrar inteiro",
  },
  problems: {
    title: "Uma fonte precisa de um título.",
  },
  citations: {
    add: "Adicionar citação",
    proves: "Comprova",
    more: "Mais dados",
    unlink: "Desvincular {{name}}",
    count_one: "{{count}} citação",
    count_other: "{{count}} citações",
    empty: "Ainda não há nenhuma citação desta fonte.",
    new: "Nova citação",
    noPage: "Sem página ou registro",
    quality: "Confiabilidade",
    title: "Citações",
    unlinked: "Ainda não documenta nada",
  },
  delete: {
    description_one: "Uma citação desta fonte também será excluída.",
    description_other: "{{count}} citações desta fonte também serão excluídas.",
    title: "Excluir “{{title}}”?",
  },
  empty: {
    description:
      "Adicione a primeira fonte, por exemplo um livro paroquial ou uma bíblia de família. Depois, você pode anotar cada registro dela como uma citação.",
    title: "Ainda não há fontes",
  },
  fields: {
    abbreviation: "Título abreviado",
    author: "Autor",
    callNumber: "Código de referência",
    noRepository: "Sem acervo",
    note: "Nota",
    publication: "Publicação",
    repository: "Acervo",
    text: "Texto ou descrição",
    title: "Título",
    type: "Tipo",
  },
  list: {
    anyType: "Todos os tipos",
    search: "Buscar fontes",
    withoutRepository: "Sem acervo",
  },
  new: {
    action: "Nova fonte",
    description: "Os demais dados e as citações podem ser adicionados depois.",
    title: "Nova fonte",
  },
  noMatch: {
    description: "Altere a busca ou o filtro.",
    title: "Nenhuma fonte encontrada",
  },
  repositories: {
    delete: {
      description_one:
        "Há uma fonte neste acervo. Ela é mantida, mas deixa de estar associada a um acervo.",
      description_other:
        "Há {{count}} fontes neste acervo. Elas são mantidas, mas deixam de estar associadas a um acervo.",
      title: "Excluir “{{name}}”?",
    },
    description:
      "Onde as fontes são guardadas: arquivo público, paróquia, biblioteca ou coleção particular.",
    edit: "Editar acervo",
    fields: {
      address: "Endereço",
      email: "E-mail",
      name: "Nome",
      note: "Nota",
      phone: "Telefone",
      url: "Site",
    },
    new: "Novo acervo",
  },
  sections: {
    facts: "Dados",
    details: "Dados da fonte",
  },
  subtitle: "{{sources}} fontes · {{citations}} citações",
  title: "Fontes",
  edit: {
    hint: "Título, autor e localização da fonte. As citações são gerenciadas na página da fonte.",
  },
} as const;
