export default {
  beta: {
    label: "Beta",
    note: "O Urahn ainda está em beta: muita coisa ainda muda e podem ocorrer erros.",
  },
  begin: { action: "Começar" },
  create: {
    action: "Novo projeto",
    browserOnly: "Criar só no navegador",
    chooseFile: "Escolher local…",
    defaultName: "Minha família",
    description: {
      browser: "Um projeto vazio, salvo neste navegador.",
      desktop: "Um projeto vazio, em uma pasta dentro de Documentos › Urahn.",
      file: "Um projeto vazio, em um arquivo no seu computador.",
      memory:
        "Um projeto vazio. Ele só dura até você fechar ou recarregar a aba.",
    },
    fileHint:
      "Você escolhe o local a seguir, e o Urahn mantém o arquivo atualizado a partir daí.",
    nameLabel: "Nome do projeto",
    title: "Novo projeto",
  },
  delete: {
    confirm: "Excluir projeto",
    description:
      "O projeto será excluído deste dispositivo com todos os dados e mídias. Sem um backup, não será possível recuperá-lo.",
    forgetDescription:
      "A pasta do projeto continua no seu dispositivo. Você pode abri-la de novo quando quiser.",
    title: "Excluir “{{name}}”?",
    forgetConfirm: "Remover",
    forgetTitle: "Remover “{{name}}” da lista?",
  },
  demo: {
    large: "Família grande",
    actionLarge: "Carregar a família grande (3.000 pessoas)",
    loading: "Criando a família de exemplo…",
    title: "Ver uma família de exemplo",
  },
  folder: {
    create: "Nova pasta de projeto…",
    open: "Abrir pasta de projeto…",
  },
  import: {
    action: "Importar um arquivo…",
    drop: "Solte o arquivo aqui",
  },
  location: {
    folder: "Pasta",
    opfs: "Neste navegador",
  },
  opening: "Abrindo o projeto…",
  projects: {
    empty: "Ainda não há projetos neste dispositivo.",
    emptyHint:
      "A introdução mostra os caminhos: com a sua própria família, com um arquivo de outro programa ou com a família de exemplo.",
    title: "Seus projetos",
  },
  storage: {
    browser:
      "Seus projetos ficam só neste navegador. Salve regularmente uma cópia em um arquivo de projeto.",
    desktop:
      "Seus projetos são pastas neste computador. Os novos ficam em Documentos › Urahn.",
    memory:
      "No momento, este navegador não guarda nada de forma permanente. Salve seu projeto em um arquivo de projeto antes de fechar a aba.",
    more: "Saiba mais",
  },
  tagline: "Genealogia que fica com você.",
  native: {
    createFolderTitle: "Criar uma pasta de projeto",
    kindGedcom: "Arquivo GEDCOM",
    kindGedzip: "Arquivo GEDZIP",
    kindProject: "Arquivo de projeto do Urahn",
    kindTree: "Dados genealógicos",
    openFolderTitle: "Abrir uma pasta de projeto",
    updateAvailable: "O Urahn {{version}} chegou",
    updateAvailableText:
      "Você está usando a versão {{current}}. O Urahn baixa a nova versão e depois reinicia. Seus projetos ficam onde estão.",
    updateFailed: "Não foi possível instalar a nova versão",
    updateFailedText:
      "Você também pode baixá-la em urahn.app e instalá-la por cima da antiga.",
    updateLater: "Mais tarde",
    updateNone: "O Urahn está atualizado",
    updateNoneText: "Você está usando a versão {{current}}.",
    updateNow: "Atualizar agora",
    updateOk: "OK",
    updateUnknown: "Não foi possível procurar uma nova versão",
    updateUnknownText:
      "Verifique sua conexão com a internet e tente de novo mais tarde.",
  },
} as const;
