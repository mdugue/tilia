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
  ties: {
    action: "Mesclar",
    description:
      "Os dois registros desta família dizem coisas diferentes sobre estes filhos. O que você escolher é mantido.",
    inMerge: "Os registros não coincidem sobre estes filhos",
    question: "{{child}} como filho ou filha de {{parent}}",
    title: "O que está certo?",
  },
  title: "Famílias",
  unknownPartner: "cônjuge desconhecido",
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
      until: {
        civil: {
          annulment: "de união civil, até a anulação",
          death: "de união civil, até a morte de {{name}}",
          divorce: "de união civil, até a dissolução",
          separation: "de união civil, até a separação",
        },
        married: {
          annulment: "de casamento, até a anulação",
          death: "de casamento, até a morte de {{name}}",
          divorce: "de casamento, até o divórcio",
          separation: "de casamento, até a separação",
        },
        together: {
          annulment: "juntos, até a anulação",
          death: "juntos, até a morte de {{name}}",
          divorce: "juntos, até o divórcio",
          separation: "juntos, até a separação",
        },
      },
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
    ways: {
      birth: "Nascimento de {{name}}",
      label: "Os caminhos de {{names}}",
      play: "Ver os dois caminhos",
      title: "Dois caminhos que se encontram",
    },
  },
} as const;
