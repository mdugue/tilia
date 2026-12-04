export default {
  actions: {
    load: "Carregar",
    saveCopy: "Salvar uma cópia",
  },
  count_one: "{{count}} mídia",
  count_other: "{{count}} mídias",
  delete: {
    description_one:
      "A mídia está vinculada a um registro e será removida dele.",
    description_other:
      "A mídia está vinculada a {{count}} registros e será removida deles.",
    pruned_one: "{{count}} arquivo sem uso excluído",
    pruned_other: "{{count}} arquivos sem uso excluídos",
    title: "Excluir “{{title}}”?",
  },
  empty: {
    description:
      "Adicione fotos, digitalizações, vídeos, gravações de áudio e documentos. Clique em “Importar” ou arraste os arquivos para cá.",
    title: "Ainda não há mídias",
  },
  facts: {
    dimensions: "Dimensões",
    imported: "Importado em",
    originalName: "Nome do arquivo",
    originalPath: "Caminho original",
    sha256: "SHA-256",
    size: "Tamanho",
    type: "Tipo de arquivo",
  },
  fields: {
    date: "Data de captura",
    description: "Descrição",
    title: "Título",
    transcription: "Transcrição",
    transcriptionStatus: "Situação da transcrição",
  },
  filter: {
    file: "Arquivo no projeto",
    kind: {
      all: "Todos",
      audio: "Áudio",
      documents: "Documentos",
      images: "Imagens",
      label: "Tipo",
      videos: "Vídeos",
    },
    link: {
      all: "Todas as mídias",
      label: "Vínculo",
      linked: "Vinculadas",
      missing: "Sem arquivo",
      unlinked: "Sem vínculo",
    },
  },
  gallery: {
    count: "{{shown}} de {{total}}",
    label: "Mídias",
    search: "Buscar mídias",
  },
  import: {
    action: "Importar",
    busy: "Importando…",
    dropHint: "Solte os arquivos aqui para importá-los",
    duplicates_one: "{{count}} arquivo já existia",
    duplicates_other: "{{count}} arquivos já existiam",
    failed_one: "Não foi possível ler {{count}} arquivo",
    failed_other: "Não foi possível ler {{count}} arquivos",
    imported_one: "{{count}} arquivo importado",
    imported_other: "{{count}} arquivos importados",
    supplied_one: "{{count}} arquivo ausente adicionado",
    supplied_other: "{{count}} arquivos ausentes adicionados",
    unsupported: {
      description:
        "Este tipo de arquivo não é compatível ({{types}}): {{names}}. O Urahn importa imagens, vídeos, áudio e documentos, como JPG, PNG, MOV, MP4, MP3 e PDF. Arquivos ZIP precisam ser descompactados antes.",
      pickAgain:
        "Nada desta seleção foi importado. Selecione os outros arquivos novamente.",
      title_one: "{{count}} arquivo não importado",
      title_other: "{{count}} arquivos não importados",
    },
  },
  kind: {
    audio: "Áudio",
    file: "Arquivo",
    image: "Imagem",
    pdf: "PDF",
    text: "Texto",
    video: "Vídeo",
  },
  links: {
    unlinkNamed: "Remover o vínculo com {{name}}",
    person: "Vincular a uma pessoa",
    title: "Vinculada a",
  },
  missing: {
    badge: "Arquivo ausente",
    banner_one:
      "Falta o arquivo de uma mídia. Importe-o ou solte-o aqui: o Urahn o reconhece pelo nome do arquivo.",
    banner_other:
      "Faltam os arquivos de {{count}} mídias. Importe-os ou solte-os aqui: o Urahn os reconhece pelo nome do arquivo.",
    preview:
      "O arquivo “{{name}}” não veio com a importação. Adicione-o em Mídias: o Urahn o reconhece pelo nome do arquivo.",
    show: "Mostrar",
  },
  noMatch: {
    description: "Altere a busca ou os filtros.",
    title: "Nenhuma mídia encontrada",
  },
  playback: {
    background_one: "Criando a cópia de reprodução de {{count}} vídeo…",
    background_other: "Criando as cópias de reprodução de {{count}} vídeos…",
    badge: "Cópia de reprodução · original intacto",
    create: "Criar cópia de reprodução",
    creating: "Criando a cópia de reprodução…",
    done_one: "{{count}} cópia de reprodução criada",
    done_other: "{{count}} cópias de reprodução criadas",
    failed:
      "Não foi possível criar a cópia de reprodução. O original continua intacto.",
    hint: "O Urahn pode criar uma cópia de reprodução (H.264/AAC, MP4) que funciona em qualquer lugar. O original não é alterado.",
    saveOriginal: "Salvar o original",
    unavailable: {
      desktop:
        "Falta um conversor neste computador (macOS: avconvert; nos demais sistemas, ffmpeg no PATH).",
      web: "Neste navegador, o Urahn não consegue criar cópias de reprodução.",
    },
  },
  preview: {
    audioOnly:
      "Aqui só é possível reproduzir o som deste vídeo, não a imagem. O arquivo em si continua intacto.",
    cannotPlay: {
      desktop:
        "O aplicativo não consegue reproduzir este formato. O arquivo em si continua intacto.",
      web: "Este navegador não consegue reproduzir este formato. O arquivo em si continua intacto.",
    },
    cannotPlayHint: {
      apple:
        "Vídeos MOV e MP4 em H.264 ou HEVC funcionam no Safari e no aplicativo Urahn para macOS. Você também pode salvar uma cópia e abri-la em um reprodutor de vídeo.",
      generic: "Salve uma cópia para abrir o arquivo em outro programa.",
    },
    large:
      "Este arquivo tem {{size}} e, por isso, não é carregado automaticamente.",
    loading: "Carregando o original…",
    missing: "O arquivo original não está no projeto.",
    pdf: {
      fallback: "O PDF não aparece?",
      open: "Abrir em uma nova aba",
    },
    textTruncated: "Só o início do arquivo é exibido ({{size}}).",
    unavailable:
      "Não há pré-visualização para arquivos {{type}}. Salve uma cópia para abrir o arquivo.",
  },
  regions: {
    add: "Recorte",
    dragHint:
      "Mova o recorte ou arraste as bordas. As setas do teclado também funcionam.",
    handle: {
      e: "Borda direita",
      n: "Borda superior",
      ne: "Canto superior direito",
      nw: "Canto superior esquerdo",
      s: "Borda inferior",
      se: "Canto inferior direito",
      sw: "Canto inferior esquerdo",
      w: "Borda esquerda",
    },
    height: "Altura\u00A0%",
    hint: "Recorte em porcentagem do tamanho da imagem, medido a partir do canto superior esquerdo.",
    invalid:
      "Digite valores de 0 a 100. O recorte precisa ficar dentro da imagem.",
    markOnPicture: "Marcar na imagem",
    remove: "Remover recorte",
    save: "Aplicar recorte",
    selection: "Recorte",
    typeValues: "Digitar valores",
    width: "Largura\u00A0%",
    x: "Esquerda\u00A0%",
    y: "Topo\u00A0%",
  },
  sections: {
    details: "Descrição e transcrição",
    file: "Arquivo",
  },
  title: "Mídias",
} as const;
