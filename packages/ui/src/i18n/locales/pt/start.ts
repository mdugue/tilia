export default {
  beta: {
    label: "Beta",
  },
  create: {
    action: "Novo projeto",
    defaultName: "Minha família",
    description: {
      account:
        "Um projeto vazio na sua conta. Você o encontra em cada dispositivo em que entrar.",
      browser:
        "Um projeto vazio neste navegador. Você pode salvá-lo como arquivo no seu computador quando quiser.",
      desktop: "Um projeto vazio, em uma pasta dentro de Documentos › Urahn.",
      memory:
        "Um projeto vazio. Ele só dura até você fechar ou recarregar a aba.",
    },
    choosePlace: "Escolher o local…",
    inBrowserHint:
      "O projeto fica neste navegador. Você também pode salvá-lo como arquivo mais tarde.",
    inFile: "Salvar em um arquivo no computador",
    inFileHint:
      "Na próxima etapa você escolhe o local. Depois, o Urahn o mantém atualizado sozinho.",
    nameLabel: "Nome do projeto",
    title: "Novo projeto",
  },
  delete: {
    accountDescription:
      "O projeto será excluído da sua conta com todos os dados, também nos seus outros dispositivos. Sem um backup, não será possível recuperá-lo.",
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
    action: "Abrir um arquivo…",
    drop: "Solte o arquivo aqui",
  },
  location: {
    account: "Na sua conta",
    folder: "Pasta",
    folderNamed: "Pasta “{{name}}”",
    file: "{{name}}",
    opfs: "Neste navegador",
  },
  projects: {
    current: "Aberto",
    title: "Seus projetos",
  },
  storage: {
    account:
      "Os projetos novos ficam na sua conta. Por enquanto, fotos e documentos ficam no dispositivo em que você os adiciona.",
    browser:
      "Seus projetos ficam neste navegador. Salve-os como arquivo para que fiquem seguros também no seu computador.",
    desktop:
      "Seus projetos são pastas neste computador. Os novos ficam em Documentos › Urahn.",
    memory:
      "No momento, este navegador não guarda nada de forma permanente. Salve seu projeto como arquivo antes de fechar a aba.",
    more: "Saiba mais",
  },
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
