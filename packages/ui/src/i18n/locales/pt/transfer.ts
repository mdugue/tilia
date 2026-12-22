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
    excludeLiving: "Deixar de fora pessoas vivas e privadas",
    legacy: "Salvar para programas mais antigos",
    legacyHint: "GEDCOM 5.5.1 em vez de 7.0, sem arquivos de mídia.",
    other: {
      description:
        "Em GEDCOM, o formato de intercâmbio da genealogia. O histórico de alterações fica no Urahn.",
      title: "Para outro programa ou um site",
    },
    question: "Para que você precisa do arquivo?",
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
    merge: "Mesclar…",
    stay: "Continuar trabalhando aqui",
    took: "Estado de “{{name}}” carregado",
  },
  folder: {
    problem: {
      failed: {
        action: "Tentar de novo",
        line: "Pasta não salva",
        text: "O Urahn não conseguiu gravar as últimas alterações na pasta do projeto. Elas só ficam guardadas enquanto esta aba estiver aberta. Na próxima alteração, o Urahn tenta de novo sozinho.",
      },
      missing: {
        action: "Tentar de novo",
        line: "Pasta inacessível",
        text: "O Urahn não encontra mais a pasta do projeto. Talvez tenha sido movida ou excluída, ou o disco não esteja conectado. As últimas alterações só ficam guardadas enquanto esta aba estiver aberta.",
      },
      "not-allowed": {
        action: "Permitir acesso",
        line: "Permitir acesso à pasta",
        text: "No momento, o Urahn não tem permissão para gravar na pasta do projeto. As últimas alterações só ficam guardadas enquanto esta aba estiver aberta.",
      },
    },
  },
  merge: {
    action: "Mesclar",
    added: "Novo no arquivo: {{items}}",
    apart: "Pessoas diferentes",
    base: "O arquivo veio de uma versão desta árvore de {{date}}. O que desde então mudou só de um lado é adotado, inclusive o que foi excluído.",
    basis: {
      family: "Encontrada pela família",
      identity: "Mesmo identificador",
      reference: "Mesmo número na mesma lista",
      similar: "Mesmo nome, datas que batem",
    },
    changedInFile: "Alterada só no arquivo",
    choice: {
      description:
        "Você pode transformá-lo em um projeto próprio ou mesclá-lo com a árvore aberta. Ao mesclar, você vê primeiro o que será adicionado.",
      merge: "Mesclar com esta árvore",
      project: "Abrir como novo projeto",
      title: "Como abrir “{{name}}”?",
    },
    citeFile: "Adicionar o arquivo como fonte",
    citeFileHint:
      "Tudo o que o arquivo adiciona é comprovado com uma fonte “{{name}}”. As fontes do arquivo continuam como estão.",
    deletedInFile_one: "Excluída no arquivo ({{count}})",
    deletedInFile_other: "Excluídas no arquivo ({{count}})",
    deletedInFileHint:
      "Estas pessoas foram excluídas no arquivo e não mudaram aqui desde então. Ao mesclar, elas são removidas, a menos que você as mantenha.",
    done: "“{{name}}” foi mesclado",
    familiesRemoved_one: "{{count}} família excluída no arquivo será removida.",
    familiesRemoved_other:
      "{{count}} famílias excluídas no arquivo serão removidas.",
    fileSource: {
      merged: "Mesclado em {{date}}.",
      program: "Escrito com {{program}}.",
      written: "O arquivo é de {{date}}.",
    },
    keepHere: "Deixar como está aqui",
    keepPerson: "Manter",
    known_one: "{{count}} pessoa já está aqui",
    known_other: "{{count}} pessoas já estão aqui",
    knownNothing: "O arquivo não traz nada de novo sobre elas.",
    knownWithNew_one: "Dados novos sobre {{count}} pessoa conhecida",
    knownWithNew_other: "Dados novos sobre {{count}} pessoas conhecidas",
    likely_one: "Provavelmente a mesma pessoa ({{count}})",
    likely_other: "Provavelmente as mesmas pessoas ({{count}})",
    likelyHint:
      "O Urahn reconheceu essas pessoas apenas pelo nome, pelas datas e pela família. Quem não corresponder é adicionado como pessoa própria.",
    new_one: "Novo nesta árvore ({{count}})",
    new_other: "Novos nesta árvore ({{count}})",
    newNone: "O arquivo não traz pessoas novas.",
    onlyHere_one:
      "{{count}} pessoa existe só nesta árvore. Ela continua como está.",
    onlyHere_other:
      "{{count}} pessoas existem só nesta árvore. Elas continuam como estão.",
    removed: "Sai: {{items}}",
    removePerson: "Remover mesmo assim",
    same: "É a mesma pessoa, sim",
    sameAs: "está aqui",
    sourcesAdded_one: "{{count}} fonte do arquivo será adicionada.",
    sourcesAdded_other: "{{count}} fontes do arquivo serão adicionadas.",
    sourcesKnown_one: "{{count}} fonte do arquivo já está aqui.",
    sourcesKnown_other: "{{count}} fontes do arquivo já estão aqui.",
    stayDeleted_one: "{{count}} pessoa excluída aqui não volta.",
    stayDeleted_other: "{{count}} pessoas excluídas aqui não voltam.",
    takeChange: "Adotar a mudança",
    title: "Mesclar com {{name}}",
  },
  report: {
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
    fileKept: "Salvo em arquivo",
    saving: "Salvando…",
    fileSaving: "Salvando em {{name}}…",
    local: "Só neste navegador",
    never: "Ainda não salvo como arquivo",
    safe: "Salvo como arquivo {{when}}",
    unsaved_one: "{{count}} alteração só no navegador",
    unsaved_other: "{{count}} alterações só no navegador",
    volatile: "Nada é guardado de forma permanente",
  },
  where: {
    browserRisk:
      "Salvo como arquivo, o projeto fica guardado mesmo que os dados do navegador sejam apagados algum dia.",
    browser:
      "Fica neste navegador. Salvo como arquivo, ele fica guardado mesmo que os dados do navegador sejam apagados algum dia.",
    desktop: "É uma pasta no seu computador.",
    evictable:
      "Se faltar espaço, o navegador também pode removê-lo por conta própria.",
    file: "Seguro no arquivo “{{name}}”. O Urahn o mantém atualizado sozinho.",
    fileKept: "O Urahn mantém o arquivo atualizado sozinho.",
    folder: "Fica em uma pasta no seu computador.",
    memory:
      "No momento, este navegador não dá ao Urahn um armazenamento permanente. O projeto só fica até você fechar ou recarregar a aba.",
    persisted: "O navegador se comprometeu a não removê-lo por conta própria.",
  },
} as const;
