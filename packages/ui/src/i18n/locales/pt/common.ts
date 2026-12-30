export default {
  actions: {
    apply: "Aplicar",
    cancel: "Cancelar",
    close: "Fechar",
    confirm: "Confirmar",
    create: "Criar",
    delete: "Excluir",
    more: "Mais ações",
    edit: "Editar",
    options: "Opções",
    view: "Ver",
    remove: "Remover",
    save: "Salvar",
    undo: "Desfazer",
    deleteAsk: "Excluir…",
    newTab: "Abrir em uma nova aba",
  },
  plus: {
    mark: "Plus",
    title: "Grátis durante o beta, provavelmente parte do Urahn Plus depois",
  },
  busy: {
    importing: "Lendo a árvore…",
    opening: "Abrindo o projeto…",
    preparing: "Preparando o arquivo…",
  },
  canvas: {
    fit: "Ajustar à janela",
    fullView: "Ver em tela cheia",
    leaveFullView: "Sair da tela cheia",
    pictureHint: "Amplie e reduza com + e −, mostre o tamanho original com 0",
    zoom: "Zoom",
    zoomIn: "Ampliar",
    zoomLevel: "Zoom {{percent}}%",
    zoomOut: "Reduzir",
  },
  count: {
    families_one: "{{count, number}} família",
    families_other: "{{count, number}} famílias",
    persons_one: "{{count, number}} pessoa",
    persons_other: "{{count, number}} pessoas",
  },
  errors: {
    generic: "Algo deu errado",
    notFound: "Este registro não existe mais.",
  },
  feedback: {
    deleted: "Excluído",
    saved: "Salvo",
    undone: "Desfeito",
  },
  map: {
    failed: "Não foi possível carregar o mapa.",
    journey: {
      goOn: "Continuar",
      pause: "Pausar",
      summary_one: "{{count, number}} lugar",
      summary_other:
        "{{count, number}} lugares · {{km, number}} km em linha reta",
    },
    off: "Os mapas estão desativados nas configurações.",
    offline: "O mapa precisa de conexão com a internet.",
    unplaced_one: "{{count}} evento está em um lugar sem coordenadas.",
    unplaced_other: "{{count}} eventos estão em lugares sem coordenadas.",
  },
  outbound: {
    fields: {
      birthYear: "ano de nascimento",
      coordinates: "coordenadas",
      given: "nome",
      govId: "identificador GOV",
      place: "local de nascimento",
      placeName: "nome do lugar",
      placeWithParents: "nome do lugar com os lugares em que fica",
      surname: "sobrenome",
    },
    opens: "Abre {{host}} com: {{fields}}",
    sends: "Envia para {{host}}: {{fields}}",
  },
  problems: {
    "cannot-create": {
      text: "O Urahn não tem permissão para gravar neste local: {{folder}}",
      title: "Não é possível criar um projeto aqui",
    },
    crash: {
      text: "O que estava salvo continua lá. Recarregue o Urahn para continuar.",
      title: "Algo deu errado aqui",
    },
    details: "Detalhes",
    "folder-missing": {
      text: "Talvez tenha sido movida ou renomeada: {{folder}}",
      title: "A pasta do projeto não está mais lá",
    },
    "library-denied": {
      text: "É lá que o Urahn cria os projetos novos. Permita o acesso nos ajustes do seu computador ou crie o projeto como pasta em outro local.",
      title: "O Urahn não tem acesso a “Documentos”",
    },
    "media-missing": {
      text: "Importe-o em “Mídias” ou solte-o lá: o Urahn o reconhece pelo nome do arquivo.",
      title: "O arquivo original não está no projeto",
    },
    "newer-version": {
      text: "Isto foi salvo com uma versão mais nova do Urahn. Atualize o Urahn e você poderá abrir. Até lá, nada muda.",
      title: "É preciso um Urahn mais novo",
    },
    "not-family-file": {
      text: "O Urahn lê arquivos de projeto (.urahn) e arquivos GEDCOM (.ged, .gdz).",
      title: "“{{name}}” não é um arquivo de árvore genealógica",
    },
    "not-project": {
      text: "Uma pasta de projeto termina em .urahn e contém o arquivo tree.sqlite.",
      title: "“{{folder}}” não é um projeto do Urahn",
    },
    "open-in-tab": {
      text: "Feche-o lá e você poderá excluí-lo.",
      title: "O projeto está aberto em outra aba",
    },
    "own-file": {
      text: "Escolha outro nome de arquivo para manter os dois projetos.",
      title: "Esse é o arquivo de “{{project}}”",
    },
    "poster-changed": {
      text: "Ele foi alterado ou fechado enquanto o arquivo era criado. Salve de novo.",
      title: "O pôster não foi salvo",
    },
    "project-not-here": {
      text: "Ele foi excluído ou está em outro navegador ou em outro dispositivo. Por isso você vê outro projeto.",
      title: "O projeto deste link não está aqui",
    },
    "project-unavailable": {
      text: "O Urahn abriu outro projeto no lugar. Você pode tentar de novo em “Todos os projetos…” no menu do projeto.",
      title: "Não foi possível abrir “{{name}}”",
    },
    reload: "Recarregar",
    stalled: {
      text: "Está demorando muito mais do que o normal. Recarregue o Urahn: suas árvores genealógicas continuam como estão.",
      title: "O Urahn não está iniciando",
    },
    start: {
      text: "Recarregue o Urahn. Se não adiantar, envie os detalhes para hello@urahn.app.",
      title: "O Urahn não conseguiu iniciar",
    },
    "tab-closed": {
      text: "Outra aba com o Urahn acabou de ser fechada. Veja se a sua alteração está lá e, se não estiver, faça-a de novo.",
      title: "A alteração talvez não tenha sido salva",
    },
    "changed-elsewhere": {
      text: "A versão mais recente foi carregada. Dê uma olhada e salve de novo.",
      title: "O projeto foi alterado em outro lugar",
    },
    "server-unreachable": {
      text: "Verifique sua conexão com a internet e tente de novo.",
      title: "Não é possível acessar sua conta no momento",
    },
    "signed-out": {
      text: "Recarregue a página e entre de novo.",
      title: "Sua sessão terminou",
    },
    "tab-unresponsive": {
      text: "Recarregue ou feche as outras abas com o Urahn e depois recarregue esta.",
      title: "Outra aba com o Urahn não está respondendo",
    },
    "storage-full": {
      text: "A alteração não foi salva. Libere espaço e tente de novo.",
      title: "Não há mais espaço neste dispositivo",
    },
    "unreadable-file": {
      text: "O arquivo está danificado ou incompleto. Seus projetos não mudaram.",
      title: "Não foi possível ler “{{name}}”",
    },
  },
  personPicker: {
    asName: "Anotar “{{name}}” só como nome",
    create: "Criar “{{name}}”",
    all: "Todas as pessoas",
    childOf: "Pais:",
    choose: "Escolher pessoa…",
    found_one: "{{count}} resultado",
    found_other: "{{count}} resultados",
    home: "Pessoa principal",
    keys: {
      close: "fechar",
      move: "navegar",
      pick: "escolher",
    },
    more: "{{shown}} de {{total}} resultados. Continue digitando para refinar a busca.",
    noMatch: "Ninguém corresponde a “{{query}}”.",
    nobody: "Ainda não há pessoas no projeto.",
    opened: "Vistas recentemente",
    partnerOf: "⚭",
    picked: "Escolhidas recentemente",
    placeholder: "Sobrenome, nome ou nome usual…",
    soundsAlike: "Grafia parecida",
    suggested: "Sugestão",
  },
  sortable: {
    cancel: "{{name}} voltou ao lugar.",
    drop: "{{name}} solto, posição {{position}} de {{total}}.",
    grab: "{{name}} pego, posição {{position}} de {{total}}.",
    hint: "Espaço pega, as setas movem, Espaço solta, Esc cancela.",
    move: "{{name}}, posição {{position}} de {{total}}.",
  },
  unnamed: "Sem nome",
  /** A person without a name. */
  unnamedPerson: "Sem nome",
} as const;
