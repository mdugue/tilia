export default {
  backup: {
    browser:
      "Guarda con regularidad un archivo de proyecto (.urahn), a ser posible al terminar cada sesión. Contiene todos los datos y archivos multimedia, y puedes volver a importarlo cuando quieras.",
    desktop:
      "Para hacer una copia de seguridad, copia la carpeta del proyecto o guarda un archivo de proyecto (.urahn), por ejemplo en un disco externo.",
    memory:
      "Guarda tu proyecto en un archivo de proyecto (.urahn) antes de cerrar o recargar la pestaña. De lo contrario, se perderá.",
  },
  data: {
    browser:
      "En este navegador y en este dispositivo, no en la nube ni en tus otros dispositivos. Si borras los datos de sitios web del navegador, también se borran tus proyectos.",
    desktop:
      "En tu equipo. Cada proyecto es una carpeta normal con la base de datos y tus archivos multimedia. Está en Documentos › Urahn o donde tú la crees.",
    evictable:
      "Si falta espacio, el navegador también puede eliminarlos por su cuenta.",
    folderTip:
      "Con una carpeta de proyecto trabajas directamente en una carpeta de tu disco.",
    memory:
      "Ahora mismo este navegador no le da a Urahn almacenamiento permanente, por ejemplo en el modo privado. Todo se conserva solo hasta que cierres o recargues la pestaña.",
    persisted:
      "El navegador se ha comprometido a no eliminarlos por su cuenta.",
  },
  kept: {
    line: "Todo se queda en tu dispositivo, sin cuenta y sin nube.",
    memory:
      "Este navegador no guarda nada ahora mismo: guarda una copia de seguridad antes de cerrar la pestaña.",
    more: "¿Dónde exactamente?",
  },
  language: "Idioma",
  lead: "¿Por dónde quieres empezar?",
  reopen: "Mostrar la introducción",
  tasks: {
    demo: {
      description: "Nueve generaciones de la familia Lindner para probar.",
      title: "Ver una familia de ejemplo",
    },
    import: {
      description:
        "Un archivo GEDCOM de Ancestry, MyHeritage, Gramps u otro programa, o un archivo de proyecto de Urahn.",
      title: "Traer un árbol de otro programa",
    },
    own: {
      description: "Te añades a ti, luego a tus padres y abuelos.",
      title: "Empezar con mi familia",
    },
  },
  title: "Te damos la bienvenida a Urahn",
  videos: {
    consent: "Un clic carga el vídeo desde YouTube.",
    items: {
      addRelatives: "Añadir parientes",
      backup: "Hacer una copia de tu árbol",
      kinship: "¿Qué parentesco tenemos?",
      openGedcom: "Abrir un archivo GEDCOM",
      views: "Árbol, abanico o ascendencia",
    },
    language: "En inglés, con subtítulos.",
    play: "Reproducir vídeo:",
    title: "Explicado en un minuto",
    watchOnYoutube: "Ver en YouTube",
  },
} as const;
