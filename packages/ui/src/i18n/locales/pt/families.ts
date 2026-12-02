export default {
  detail: {
    addChild: "Adicionar filho",
    addEvent: "Adicionar evento",
    addPartner: "Adicionar",
    children: "Filhos",
    delete: {
      description:
        "Os eventos da família também serão excluídos. As pessoas são mantidas.",
      title: "Excluir esta família?",
    },
    events: "Eventos da família",
    moveDown: "Mover {{name}} para baixo",
    moveUp: "Mover {{name}} para cima",
    noChildren: "Ainda não há filhos.",
    noEvents:
      "Ainda não há eventos. Adicione, por exemplo, o casamento ou os proclamas.",
    partnerActions: "Ações para {{name}}",
    partners: "Cônjuges",
    relationTo: "Relação de {{child}} com {{parent}}",
    removeChild: {
      description:
        "A pessoa é mantida; só o vínculo dela com esta família é desfeito.",
      label: "Remover {{name}} da família",
      title: "Remover {{name}} desta família?",
    },
    removePartner: {
      description: "A pessoa é mantida; o lugar dela nesta família fica vago.",
      title: "Remover {{name}} desta família?",
    },
    replacePartner: "Substituir por outra pessoa",
    swapPartners: "Trocar de posição",
    type: "Tipo de união",
  },
  link: {
    description: "Procure a pessoa no projeto ou crie-a com o nome dela.",
    existingPerson: "Vincular pessoa existente…",
    newPerson: "Nova pessoa…",
    person: "Pessoa",
    placeholder: "Buscar pessoa…",
    refused: {
      "already-linked": "Essas duas pessoas já estão vinculadas.",
      "family-full": "Esta família já tem dois cônjuges.",
      self: "Uma pessoa não pode ser vinculada a si mesma.",
    },
    submit: "Vincular",
    title: {
      child: "Adicionar filho",
      parent: "Adicionar pai ou mãe",
      partner: "Adicionar cônjuge",
    },
  },
  new: {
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
  edit: {
    childrenHint:
      "A ordem é definida com as setas. Cada alteração é salva na hora.",
    partnersHint:
      "Quem é removido daqui continua existindo como pessoa; só o lugar nesta família fica vago.",
  },
  page: {
    elsewhere: "Você altera isso na página da respectiva família.",
    figures: {
      ages: "Idades no casamento",
      and: "e",
      children_one: "{{count}} filho",
      children_other: "{{count}} filhos",
      diedYoung_one: "um morreu na infância",
      diedYoung_other: "{{count}} morreram na infância",
      inFamily: "nesta família",
      span: "entre o primeiro e o último filho",
      untilDeath: "de casamento, até a morte de {{name}}",
      untilDivorce: "de casamento, até o divórcio",
      years_one: "{{count}} ano",
      years_other: "{{count}} anos",
    },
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
