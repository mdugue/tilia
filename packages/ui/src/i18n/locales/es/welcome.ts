export default {
  backup: {
    account:
      "Guarda tu proyecto como archivo de vez en cuando; así tendrás una copia también sin tu cuenta.",
    browser:
      "Guarda tu proyecto como archivo en tu equipo. En Chrome y Edge, Urahn mantiene después ese archivo al día por sí solo; en otros navegadores, vuelve a guardarlo al terminar cada sesión.",
    desktop:
      "Para hacer una copia de seguridad, copia la carpeta del proyecto o guarda el proyecto como archivo, por ejemplo en un disco externo.",
    memory:
      "Guarda tu proyecto como archivo antes de cerrar o recargar la pestaña. De lo contrario, se perderá.",
  },
  data: {
    account:
      "Los proyectos nuevos se guardan en tu cuenta. De momento, las fotos y los documentos se quedan en el dispositivo en el que los añades.",
    browser:
      "En este navegador y en este dispositivo, no en la nube ni en tus otros dispositivos. Si borras los datos de sitios web del navegador, también se borran tus proyectos.",
    desktop:
      "En tu equipo. Cada proyecto es una carpeta normal con la base de datos y tus archivos multimedia. Está en Documentos › Urahn o donde tú la crees.",
    evictable:
      "Si falta espacio, el navegador también puede eliminarlos por su cuenta.",
    fileTip:
      "En Chrome y Edge, un proyecto también puede estar en un archivo de tu ordenador, que Urahn mantiene al día por sí solo.",
    memory:
      "Ahora mismo este navegador no le da a Urahn almacenamiento permanente, por ejemplo en el modo privado. Todo se conserva solo hasta que cierres o recargues la pestaña.",
    persisted:
      "El navegador se ha comprometido a no eliminarlos por su cuenta.",
  },
  kept: {
    account: "Tus proyectos están en tu cuenta.",
    line: "Todo se queda en tu dispositivo, sin cuenta y sin nube.",
    memory:
      "Este navegador no guarda nada ahora mismo: guarda tu proyecto como archivo antes de cerrar la pestaña.",
    more: "¿Dónde exactamente?",
  },
  language: "Idioma",
  lead: "Aquí crece tu árbol, generación a generación. ¿Por dónde quieres empezar?",
  tasks: {
    demo: {
      description: "Once generaciones de la familia Lindner.",
    },
    import: {
      description:
        "Un archivo de Urahn o un archivo GEDCOM de Ancestry, MyHeritage u otro programa.",
      title: "Traer tu árbol",
    },
    own: {
      description: "Primero tú, luego tus padres y tus abuelos.",
      title: "Empezar con mi familia",
    },
  },
  title: "Qué bien que estés aquí",
  videos: {
    consent:
      "Los vídeos vienen de YouTube, pero solo cuando haces clic en uno.",
    items: {
      addRelatives: "Añadir parientes",
      backup: "Hacer una copia de tu árbol",
      kinship: "¿Qué parentesco tenemos?",
      openGedcom: "Abrir un archivo GEDCOM",
      views: "Árbol, abanico o ascendencia",
    },
    language: "En inglés, con subtítulos.",
    play: "Reproducir vídeo:",
    title: "¿Prefieres verlo primero?",
    watchOnYoutube: "Ver en YouTube",
  },
} as const;
