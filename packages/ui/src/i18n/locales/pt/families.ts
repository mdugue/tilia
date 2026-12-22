export default {
  detail: {
    addChild: "Adicionar filho",
    addEvent: "Adicionar evento",
    children: "Filhos",
    delete: {
      description:
        "Os eventos da família também serão excluídos. As pessoas são mantidas.",
      title: "Excluir esta família?",
    },
    frame: {
      addEnd: "Adicionar fim",
      addStart: "Adicionar início",
      death: "Morte de {{name}}",
      end: "Fim",
      start: "Início",
      title: "Início e fim",
    },
    move: "Mover {{name}}",
    relationTo: "Relação de {{child}} com {{parent}}",
    removeChild: {
      label: "Remover {{name}} da família",
    },
    swapPartners: "Trocar de posição",
    type: "Tipo de união",
  },
  link: {
    description: "Procure a pessoa no projeto ou crie-a com o nome dela.",
    person: "Pessoa",
    placeholder: "Buscar pessoa…",
    merged:
      "{{first}} e {{second}} já tinham uma família em comum. Agora todos os filhos estão nela.",
    refused: {
      "couple-exists": "Essas duas pessoas já têm uma família em comum.",
      "already-linked": "Essas duas pessoas já estão vinculadas.",
      "family-full": "Esta família já tem dois cônjuges.",
      self: "Uma pessoa não pode ser vinculada a si mesma.",
    },
    submit: "Vincular",
    title: {
      child: "Adicionar filho",
      parent: "Adicionar pai ou mãe",
      partner: "Adicionar cônjuge",
      sibling: "Adicionar irmão ou irmã",
    },
  },
  new: {
    coupleExists:
      "{{first}} e {{second}} já têm uma família em comum. Aqui está ela.",
    action: "Nova família",
    description:
      "Escolha os cônjuges que já existem. Quem faltar pode ser adicionado depois, diretamente na família.",
    partner1: "Primeira pessoa",
    partner2: "Segunda pessoa",
    title: "Nova família",
  },
  register: {
    children: "Filhos",
    empty: "Ainda não há famílias",
    emptyHint:
      "As famílias surgem sozinhas assim que você vincula pais, cônjuges ou filhos. Você também pode começar uma aqui.",
    marriage: "Casamento",
    noMatch: "Nenhuma família corresponde à sua busca.",
    partners: "Cônjuges",
    place: "Lugar",
    search: "Buscar famílias",
    type: "Tipo",
  },
  title: "Famílias",
  unknownPartner: "cônjuge desconhecido",
  page: {
    elsewhere: "Você altera isso na página da respectiva família.",
    generations: {
      openFamily: "Ver família",
      title: "Pais",
      unknownParents: "Pais desconhecidos",
    },
    otherUnions: "Outras uniões",
    showInTree: "Mostrar na árvore",
    story: {
      foreign:
        "As entradas esmaecidas pertencem a uma pessoa. Você as altera na página dela.",
      child_birth: "Nasce {{name}}",
      child_death: "Morre {{name}}",
      empty:
        "Ainda não há eventos. Adicione um casamento ou o nascimento dos filhos, e os anos em comum aparecem aqui.",
      partner_death: "Morre {{name}}",
      title: "A vida em comum",
      yearsIn_one: "após {{count}} ano",
      yearsIn_other: "após {{count}} anos",
    },
  },
} as const;
