export default {
  backup: {
    action: "Salvar como arquivo…",
    description:
      "Um arquivo com todos os dados, as mídias e o histórico de alterações. Com ele você abre o projeto quando quiser, inclusive em outro dispositivo.",
    descriptionInPlace:
      "Você escolhe uma vez onde fica o arquivo. Depois, o Urahn o mantém atualizado sozinho, e você também pode abri-lo em outro dispositivo.",
    done: "Salvo como arquivo",
    last: "Último salvamento como arquivo",
    never: "Nunca",
    remindAction: "Salvar",
    remind_one: "{{count}} alteração está só neste navegador por enquanto.",
    remind_other: "{{count}} alterações estão só neste navegador por enquanto.",
    since: "Desde então",
  },
  changes_one: "{{count}} alteração",
  changes_other: "{{count}} alterações",
  desktopApp: {
    hint: "Sempre no seu computador",
    label: "Urahn para Mac e Windows",
  },
  export: {
    action: "Exportar",
    anyway: "Exportar mesmo assim",
    excludeLiving: "Deixar de fora pessoas vivas e privadas",
    legacy: "Salvar para programas mais antigos",
    legacyHint: "GEDCOM 5.5.1 em vez de 7.0, sem arquivos de mídia.",
    other: {
      description:
        "Em GEDCOM, o formato de intercâmbio da genealogia. O histórico de alterações fica no Urahn.",
      title: "Para outro programa ou um site",
    },
    question: "Para que você precisa do arquivo?",
    telling_one: "Um título ainda cita alguém que fica de fora:",
    telling_other:
      "{{count, number}} títulos de imagens e fontes ainda citam pessoas que ficam de fora:",
    tellingMore_one: "Mais um",
    tellingMore_other: "Mais {{count, number}}",
    title: "Exportar",
    urahn: {
      description:
        "Em um arquivo de projeto com todos os dados e as mídias, também para parentes que usam o Urahn. As entradas excluídas e o histórico de alterações ficam aqui.",
      title: "Para o Urahn em outro dispositivo",
    },
    withMedia: "Incluir os arquivos de mídia",
    withMediaHint: "O resultado é um GEDZIP (.gdz), que nem todo programa lê.",
  },
  file: {
    saved: "Salvo em {{name}}",
    linked: "O Urahn agora mantém “{{name}}” atualizado",
    moveHint: "Mostra a pasta do arquivo",
    leftBehind:
      "O arquivo anterior, “{{name}}”, fica onde está, mas não é mais atualizado.",
    readIn: "“{{name}}” está aberto",
    readInHint:
      "O que você mudar agora fica só neste navegador, ainda não no arquivo.",
    nameKept: "O arquivo ainda se chama “{{name}}”.",
    problem: {
      "changed-outside": {
        action: "Substituir o arquivo",
        line: "Arquivo alterado fora do Urahn",
        load: "Carregar o estado do arquivo",
        text: "“{{name}}” foi alterado fora do Urahn, talvez em outro dispositivo. Você pode carregar o estado dele ou substituir o arquivo pelo que está neste navegador.",
      },
      failed: {
        action: "Tentar de novo",
        line: "Arquivo não salvo",
        text: "O Urahn não conseguiu gravar “{{name}}”. Talvez outro programa esteja usando o arquivo ou o disco esteja cheio. Na próxima alteração, o Urahn tenta de novo sozinho.",
      },
      missing: {
        action: "Escolher outro local…",
        line: "Arquivo inacessível",
        text: "O Urahn não consegue mais gravar “{{name}}”. Talvez o arquivo tenha sido movido ou apagado.",
      },
      "not-allowed": {
        action: "Permitir acesso",
        line: "Permitir acesso ao arquivo",
        text: "Depois que o navegador é reiniciado, o Urahn precisa da sua permissão para continuar gravando “{{name}}”. Até lá, as novas alterações ficam só no navegador.",
      },
    },
  },
  fileState: {
    apart: {
      text: "O arquivo pertence ao projeto “{{project}}”. Desde que se separaram, cada um foi alterado por conta própria; o arquivo, pela última vez em {{date}}.",
      textUndated:
        "O arquivo pertence ao projeto “{{project}}”. Desde que se separaram, cada um foi alterado por conta própria.",
      title: "“{{name}}” seguiu seu próprio caminho",
    },
    older:
      "“{{name}}” é mais antigo que o projeto daqui. O Urahn abriu o estado mais recente.",
    openOld: "Abrir o estado antigo como projeto separado",
    copy: "Abrir como projeto separado",
    merge: "Importar…",
    stay: "Continuar trabalhando aqui",
    took: "Estado de “{{name}}” carregado",
  },
  merge: {
    action: "Importar",
    title: "Importar “{{name}}”",
    into: "Em “{{project}}”",
    fromFile: "No arquivo",
    here: "Aqui",
    summary: {
      new_one: "{{count, number}} pessoa nova será adicionada.",
      new_other: "{{count, number}} pessoas novas serão adicionadas.",
      changed_one: "{{count, number}} pessoa conhecida recebe dados novos.",
      changed_other:
        "{{count, number}} pessoas conhecidas recebem dados novos.",
      deleted_one:
        "{{count, number}} pessoa será removida porque foi excluída no arquivo.",
      deleted_other:
        "{{count, number}} pessoas serão removidas porque foram excluídas no arquivo.",
      open_one: "{{count, number}} pergunta está em aberto.",
      open_other: "{{count, number}} perguntas estão em aberto.",
      nothing: "O arquivo não traz pessoas nem dados novos.",
      nothingOnPersons: "O arquivo não traz nada de novo sobre as pessoas.",
      differs_one: "{{count, number}} dado é diferente.",
      differs_other: "{{count, number}} dados são diferentes.",
      records_one: "Um lugar, uma fonte ou um acervo recebe dados novos.",
      records_other:
        "{{count, number}} lugares, fontes ou acervos recebem dados novos.",
      base: "O arquivo surgiu desta árvore como ela estava em {{date}}. O que desde então mudou só lá é incorporado, inclusive o que foi excluído.",
      sources_one: "{{count, number}} fonte será adicionada.",
      sources_other: "{{count, number}} fontes serão adicionadas.",
      stayDeleted_one: "{{count, number}} pessoa excluída aqui não volta.",
      stayDeleted_other: "{{count, number}} pessoas excluídas aqui não voltam.",
      familiesRemoved_one:
        "{{count, number}} família será removida porque foi excluída no arquivo.",
      familiesRemoved_other:
        "{{count, number}} famílias serão removidas porque foram excluídas no arquivo.",
    },
    tabs: {
      label: "O que o arquivo traz",
      ask: "A esclarecer",
      differs: "Diferentes",
      new: "Novas",
      changed: "Completadas",
      deleted: "Excluídas",
      same: "Sem mudanças",
    },
    ask: {
      lead: "É a mesma pessoa? O que ficar em aberto entra como pessoa separada. Depois da importação você ainda pode comparar e mesclar as duas.",
      reason: {
        birth: "Muita coisa coincide, mas o nascimento é diferente.",
        death: "Muita coisa coincide, mas o falecimento é diferente.",
        givenName:
          "Muita coisa coincide, mas uma das duas tem mais nomes próprios.",
        name: "Por enquanto só o nome indica isso.",
        rival: "Outra pessoa do arquivo também poderia ser esta.",
        several: "Aqui há mais de uma pessoa possível.",
        surname: "Muita coisa coincide, mas o sobrenome é diferente.",
      },
      same: "A mesma pessoa",
      two: "Duas pessoas",
      noneOfThem: "Nenhuma delas",
      all: "Escolher “A mesma pessoa” em todas",
    },
    differs: {
      lead: "Aqui só um dos dois dados pode valer. Se você não escolher nada, fica como está aqui. O outro é mantido em uma nota; um nome de lugar diferente, como outro nome.",
      all: "Escolher “No arquivo” em todos",
      allHere: "Escolher “Aqui” em todos",
      note: "Não escolhido ao importar: {{value}}",
    },
    search: "Buscar pessoas",
    assign: {
      action: "Associar…",
      done: "Aqui é {{name}}",
      title: "Quem é {{name}} aqui?",
      undo: "Desfazer a associação",
    },
    facts: {
      parents: "Pais",
      partners: "Parceiros",
      children: "Filhos",
      more_one: "mais {{count, number}} pessoa",
      more_other: "mais {{count, number}} pessoas",
    },
    branch: {
      lead: "Você pode deixar de fora o que não precisa. Se alguém já está aqui, associe a pessoa.",
      persons_one: "{{count, number}} pessoa",
      persons_other: "{{count, number}} pessoas",
      taken: "{{taken, number}} de {{total, number}} pessoas",
      leave: "Deixar de fora",
      take: "Incluir mesmo assim",
      child_one: "Filho ou filha de {{names}}",
      child_other: "Filhos de {{names}} e suas famílias",
      parent_one: "Pai ou mãe de {{names}}",
      parent_other: "Pais de {{names}} e a família deles",
      partner_one: "Parceiro ou parceira de {{names}}",
      partner_other: "Família por casamento de {{names}}",
      apart_one: "Sem ligação com sua árvore",
      apart_other: "Sem ligação com sua árvore",
    },
    gains: {
      lead: "Onde os dois dizem algo diferente, tudo é mantido. O que você escolher vem primeiro.",
      added: "Entra: {{items}}",
      removed: "Sai: {{items}}",
      relatives: "Agora é parente de: {{names}}",
      citations_one: "{{count, number}} citação",
      citations_other: "{{count, number}} citações",
      notes_one: "{{count, number}} nota",
      notes_other: "{{count, number}} notas",
      media_one: "{{count, number}} imagem ou documento",
      media_other: "{{count, number}} imagens ou documentos",
      details: "dados da pessoa",
      first: "{{value}} que vem primeiro: {{name}}",
      name: "Nome",
      changedInFile: "Alterado só no arquivo",
      changedOnBoth: "Alterado aqui e no arquivo",
      keepHere: "Deixar como está aqui",
      takeChange: "Incorporar a alteração",
      apart: "Duas pessoas",
      isApart: "Entra como pessoa separada.",
      same: "É a mesma pessoa, sim",
    },
    basis: {
      chosen: "Associada por você",
      family: "Reconhecida pela família",
      identity: "Reconhecida pelo identificador",
      reference: "Reconhecida por um número em comum",
      similar: "Reconhecida pelo nome e pelas datas",
    },
    deleted: {
      lead: "Estas pessoas foram excluídas no arquivo e não mudaram aqui desde então. A importação as remove, a menos que você as mantenha.",
      keep: "Manter",
      remove: "Remover mesmo assim",
    },
    same: {
      lead: "O arquivo não traz nada de novo sobre estas pessoas.",
      onlyHere_one:
        "Mais {{count, number}} pessoa existe só aqui. Ela fica como está.",
      onlyHere_other:
        "Mais {{count, number}} pessoas existem só aqui. Elas ficam como estão.",
    },
    citeFile: "Adicionar o arquivo como fonte",
    citeFileHint:
      "Assim você vê depois o que veio de “{{name}}”. As fontes do arquivo ficam como estão.",
    fileSource: {
      program: "Escrito com {{program}}.",
      merged: "Importado em {{date}}.",
      written: "O arquivo é de {{date}}.",
    },
    choice: {
      description:
        "Você pode abri-lo como projeto separado ou importá-lo em “{{project}}”. Ao importar, você vê primeiro o que entra.",
      merge: "Importar…",
      project: "Abrir como projeto separado",
      title: "O que fazer com “{{name}}”?",
    },
    done: {
      title: "“{{name}}” foi importado",
      new_one: "{{count, number}} pessoa nova foi adicionada.",
      new_other: "{{count, number}} pessoas novas foram adicionadas.",
      changed_one: "{{count, number}} pessoa conhecida tem dados novos.",
      changed_other: "{{count, number}} pessoas conhecidas têm dados novos.",
      records_one: "Um lugar, uma fonte ou um acervo tem dados novos.",
      records_other:
        "{{count, number}} lugares, fontes ou acervos têm dados novos.",
      removed_one: "{{count, number}} pessoa foi removida.",
      removed_other: "{{count, number}} pessoas foram removidas.",
      nothing: "A árvore está em dia com o arquivo.",
      undo: "Desfazer a importação",
      undone: "Importação desfeita",
      later:
        "Algo mais foi alterado depois da importação. Desfaça primeiro essas alterações.",
      close: "Concluir",
      open: "Ainda em aberto",
      openLead:
        "Estes pares podem ser a mesma pessoa. As duas estão agora na árvore.",
      compare: "Comparar",
      newPersons: "Recém-adicionadas",
      changedPersons: "Completadas",
    },
  },
  report: {
    places_one:
      "O Urahn pode adicionar as coordenadas e o tipo de {{count, number}} lugar.",
    places_other:
      "O Urahn pode adicionar as coordenadas e o tipo de {{count, number}} lugares.",
    placesLink: "Ver lugares",
    keptHere: "O projeto está agora neste navegador.",
    counts: {
      citations: "Citações",
      events: "Eventos",
      families: "Famílias",
      media: "Mídias",
      notes: "Notas",
      persons: "Pessoas",
      places: "Lugares",
      repositories: "Acervos",
      sources: "Fontes",
    },
    kept: {
      groups: {
        contact: "Endereços e contatos: {{count}}",
        languages: "Traduções e indicações de idioma: {{count}}",
        ordinances:
          "Ordenanças de A Igreja de Jesus Cristo dos Santos dos Últimos Dias: {{count}}",
        other: "Outros dados GEDCOM: {{count}}",
        programs: "Dados próprios de outros programas: {{count}}",
        submitter: "Remetente do arquivo: {{count}}",
      },
      hint: "O Urahn guarda esses dados no projeto e os escreve de volta no arquivo ao exportar. Você pode removê-los em “Verificação”.",
      summary_one: "O Urahn não mostra um dado do arquivo",
      summary_other: "O Urahn não mostra {{count}} dados do arquivo",
    },
    format: "GEDCOM {{version}} · {{encoding}}",
    missingMedia_one:
      "Uma mídia está registrada sem o arquivo dela. Você pode adicioná-lo depois em Mídias.",
    missingMedia_other:
      "{{count}} mídias estão registradas sem os arquivos delas. Você pode adicioná-los depois em Mídias.",
    surnamePrefixes: {
      hint_one:
        "Em um nome, “von”, “zu” ou “van der” agora é uma partícula: “von Siemens” é ordenado pelo S.",
      hint_other:
        "Em {{count}} nomes, “von”, “zu” ou “van der” agora é uma partícula: “von Siemens” é ordenado pelo S.",
      label: "Separar as partículas do sobrenome",
    },
    title: "Importação concluída",
    warnings_one: "{{count}} aviso",
    warnings_other: "{{count}} avisos",
  },
  status: {
    file: "Salvo em {{name}}",
    fileSaving: "Salvando em {{name}}…",
    local: "Só neste navegador",
    never: "Ainda não salvo como arquivo",
    safe: "Salvo como arquivo {{when}}",
    unsaved_one: "{{count}} alteração só no navegador",
    unsaved_other: "{{count}} alterações só no navegador",
    volatile: "Nada é guardado de forma permanente",
  },
  where: {
    account:
      "Fica na sua conta. Por enquanto, fotos e documentos ficam só neste navegador.",
    browserRisk:
      "Salvo como arquivo, o projeto fica guardado mesmo que os dados do navegador sejam apagados algum dia.",
    browser:
      "Fica neste navegador. Salvo como arquivo, ele fica guardado mesmo que os dados do navegador sejam apagados algum dia.",
    desktop: "É uma pasta no seu computador.",
    evictable:
      "Se faltar espaço, o navegador também pode removê-lo por conta própria.",
    fileKept: "O Urahn mantém o arquivo atualizado sozinho.",
    memory:
      "No momento, este navegador não dá ao Urahn um armazenamento permanente. O projeto só fica até você fechar ou recarregar a aba.",
    persisted: "O navegador se comprometeu a não removê-lo por conta própria.",
  },
} as const;
