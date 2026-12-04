export default {
  actions: {
    load: "Cargar",
    saveCopy: "Guardar una copia",
  },
  count_one: "{{count}} elemento multimedia",
  count_other: "{{count}} elementos multimedia",
  delete: {
    description_one:
      "El elemento está vinculado a un registro y se quitará de él.",
    description_other:
      "El elemento está vinculado a {{count}} registros y se quitará de ellos.",
    pruned_one: "{{count}} archivo sin usar eliminado",
    pruned_other: "{{count}} archivos sin usar eliminados",
    title: "¿Eliminar «{{title}}»?",
  },
  empty: {
    description:
      "Añade fotos, escaneos, vídeos, grabaciones de audio y documentos. Haz clic en «Importar» o arrastra los archivos hasta aquí.",
    title: "Aún no hay elementos multimedia",
  },
  facts: {
    dimensions: "Dimensiones",
    imported: "Importado el",
    originalName: "Nombre del archivo",
    originalPath: "Ruta original",
    sha256: "SHA-256",
    size: "Tamaño",
    type: "Tipo de archivo",
  },
  fields: {
    date: "Fecha de la toma",
    description: "Descripción",
    title: "Título",
    transcription: "Transcripción",
    transcriptionStatus: "Estado de la transcripción",
  },
  filter: {
    file: "Archivo en el proyecto",
    kind: {
      all: "Todos",
      audio: "Audio",
      documents: "Documentos",
      images: "Imágenes",
      label: "Tipo",
      videos: "Vídeos",
    },
    link: {
      all: "Todos los elementos",
      label: "Vínculo",
      linked: "Vinculados",
      missing: "Sin archivo",
      unlinked: "Sin vincular",
    },
  },
  gallery: {
    count: "{{shown}} de {{total}}",
    label: "Multimedia",
    search: "Buscar en multimedia",
  },
  import: {
    action: "Importar",
    busy: "Importando…",
    dropHint: "Suelta aquí los archivos para importarlos",
    duplicates_one: "{{count}} archivo ya estaba",
    duplicates_other: "{{count}} archivos ya estaban",
    failed_one: "{{count}} archivo no se pudo leer",
    failed_other: "{{count}} archivos no se pudieron leer",
    imported_one: "{{count}} archivo importado",
    imported_other: "{{count}} archivos importados",
    supplied_one: "{{count}} archivo que faltaba añadido",
    supplied_other: "{{count}} archivos que faltaban añadidos",
    unsupported: {
      description:
        "Este tipo de archivo no es compatible ({{types}}): {{names}}. Urahn importa imágenes, vídeos, audio y documentos, por ejemplo JPG, PNG, MOV, MP4, MP3 y PDF. Descomprime antes los archivos ZIP.",
      pickAgain:
        "No se importó nada de esta selección. Vuelve a elegir los demás archivos.",
      title_one: "{{count}} archivo sin importar",
      title_other: "{{count}} archivos sin importar",
    },
  },
  kind: {
    audio: "Audio",
    file: "Archivo",
    image: "Imagen",
    pdf: "PDF",
    text: "Texto",
    video: "Vídeo",
  },
  links: {
    unlinkNamed: "Quitar el vínculo con {{name}}",
    person: "Vincular a una persona",
    title: "Vinculado a",
  },
  missing: {
    badge: "Falta el archivo",
    banner_one:
      "Falta el archivo de un elemento multimedia. Impórtalo o suéltalo aquí: Urahn lo reconoce por el nombre del archivo.",
    banner_other:
      "Faltan los archivos de {{count}} elementos multimedia. Impórtalos o suéltalos aquí: Urahn los reconoce por el nombre del archivo.",
    preview:
      "El archivo «{{name}}» no venía con la importación. Añádelo en Medios: Urahn lo reconoce por el nombre del archivo.",
    show: "Mostrar",
  },
  noMatch: {
    description: "Cambia la búsqueda o los filtros.",
    title: "No se encontró ningún elemento",
  },
  playback: {
    background_one: "Creando la copia de reproducción de {{count}} vídeo…",
    background_other: "Creando las copias de reproducción de {{count}} vídeos…",
    badge: "Copia de reproducción · original intacto",
    create: "Crear copia de reproducción",
    creating: "Creando la copia de reproducción…",
    done_one: "{{count}} copia de reproducción creada",
    done_other: "{{count}} copias de reproducción creadas",
    failed:
      "No se pudo crear la copia de reproducción. El original sigue intacto.",
    hint: "Urahn puede crear una copia de reproducción (H.264/AAC, MP4) que funciona en todas partes. El original no se modifica.",
    saveOriginal: "Guardar el original",
    unavailable: {
      desktop:
        "En este equipo falta un conversor (macOS: avconvert; en otros sistemas, ffmpeg en el PATH).",
      web: "En este navegador Urahn no puede crear copias de reproducción.",
    },
  },
  preview: {
    audioOnly:
      "Aquí solo se puede reproducir el sonido de este vídeo, no la imagen. El archivo sigue intacto.",
    cannotPlay: {
      desktop:
        "La aplicación no puede reproducir este formato. El archivo sigue intacto.",
      web: "Este navegador no puede reproducir este formato. El archivo sigue intacto.",
    },
    cannotPlayHint: {
      apple:
        "Los vídeos MOV y MP4 con H.264 o HEVC se reproducen en Safari y en la aplicación Urahn para macOS. También puedes guardar una copia y abrirla en un reproductor de vídeo.",
      generic: "Guarda una copia para abrir el archivo en otro programa.",
    },
    large: "Este archivo ocupa {{size}}, así que no se carga automáticamente.",
    loading: "Cargando el original…",
    missing: "El archivo original no está en el proyecto.",
    pdf: {
      fallback: "¿No se muestra el PDF?",
      open: "Abrir en una pestaña nueva",
    },
    textTruncated: "Aquí ves los primeros {{size}} del archivo.",
    unavailable:
      "Los archivos {{type}} no tienen vista previa. Guarda una copia para abrir el archivo.",
  },
  regions: {
    add: "Recorte",
    dragHint:
      "Mueve el recorte o arrastra sus bordes. También puedes usar las flechas del teclado.",
    handle: {
      e: "Borde derecho",
      n: "Borde superior",
      ne: "Esquina superior derecha",
      nw: "Esquina superior izquierda",
      s: "Borde inferior",
      se: "Esquina inferior derecha",
      sw: "Esquina inferior izquierda",
      w: "Borde izquierdo",
    },
    height: "Alto\u00A0%",
    hint: "Recorte en porcentaje del tamaño de la imagen, medido desde la esquina superior izquierda.",
    invalid:
      "Introduce valores de 0 a 100. El recorte debe quedar dentro de la imagen.",
    markOnPicture: "Marcar en la imagen",
    remove: "Quitar recorte",
    save: "Aplicar recorte",
    selection: "Recorte",
    typeValues: "Introducir valores",
    width: "Ancho\u00A0%",
    x: "Izquierda\u00A0%",
    y: "Arriba\u00A0%",
  },
  sections: {
    details: "Descripción y transcripción",
    file: "Archivo",
  },
  title: "Multimedia",
} as const;
