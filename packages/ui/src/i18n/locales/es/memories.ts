export default {
  title: "Reunir recuerdos",
  questions: {
    childhood: "¿Dónde y cómo creció {{about}}?",
    family: "¿Qué sabes de los padres y hermanos de {{about}}?",
    work: "¿A qué se dedicaba {{about}} y cómo era un día normal?",
    partner: "¿Cómo se conocieron {{about}} y su pareja?",
    places: "¿Dónde vivió {{about}}? ¿Hubo mudanzas o incluso una emigración?",
    character: "¿Cómo era {{about}} como persona? ¿Qué era lo típico?",
    story:
      "¿Qué historia sobre {{about}} se cuenta una y otra vez en la familia?",
    names: "¿Tenía {{about}} un apodo o la llamaban por otro nombre?",
    traditions:
      "¿Qué recetas, canciones o costumbres te recuerdan a {{about}}?",
    memory: "¿Cuál es tu recuerdo más bonito de {{about}}?",
    dates:
      "¿Conoces fechas que aún nos faltan: nacimiento, boda, muerte, tumba?",
    photos: "¿Hay fotos o documentos de {{about}}? Puedes adjuntarlos abajo.",
  },
  compose: {
    about: "Recuerdos de",
    lead: "Hazle a un familiar unas preguntas sobre {{about}}. Responde con calma en el navegador, sin cuenta y sin Urahn, y te devuelve las respuestas en un archivo.",
    to: "¿Quién recibe las preguntas?",
    toPlaceholder: "Tía Hilda",
    from: "Tu nombre",
    fromPlaceholder: "Como te conocen en la familia",
    questions: "Preguntas",
    own: "Preguntas propias",
    ownPlaceholder: "Una pregunta por línea",
    create: "Crear enlace",
    link: "Enlace a las preguntas",
    copy: "Copiar",
    copied: "Enlace copiado",
    share: "Compartir…",
    mail: "Por correo",
    shareText: "Unas preguntas sobre {{about}}",
    mailSubject: "Unas preguntas sobre {{about}}",
    mailBody:
      "Hola, {{to}}:\n\nEstoy reuniendo recuerdos de {{about}} para nuestra historia familiar. ¿Me respondes unas preguntas? Funciona en el navegador, sin registrarse:\n\n{{link}}\n\nAl final guardas un archivo y me lo envías.\n\n¡Gracias!\n{{from}}",
    linkHint:
      "Las preguntas van dentro del propio enlace ({{count}} caracteres). Quien tenga el enlace puede leerlas; envíalo solo a quien deba responder.",
    private:
      "Ningún servidor guarda las preguntas ni las respuestas. El navegador nunca envía la parte tras «#», y las respuestas te llegan como archivo.",
    step1: "Crea el enlace y envíalo, por correo o mensajería.",
    step2: "Las respuestas vuelven en un archivo.",
    step3:
      "«Abrir respuestas» las muestra como borrador: tú eliges qué pasa al árbol.",
    openAnswers: "Abrir respuestas",
    notAnswers: "Este archivo no contiene respuestas a un cuestionario.",
  },
  answers: {
    title: "Respuestas de {{name}}",
    person: "Asignar a",
    lead_one:
      "{{name}} respondió {{count}} pregunta sobre {{about}}. Elige qué pasa al árbol.",
    lead_other:
      "{{name}} respondió {{count}} preguntas sobre {{about}}. Elige qué pasa al árbol.",
    take: "Añadir como nota",
    photos_one: "{{count}} foto",
    photos_other: "{{count}} fotos",
    takePhotos: "Añadir fotos",
    photosTaken: "Fotos añadidas",
    sourceTitle: "Cuestionario respondido por {{name}} ({{date}})",
    saveHint:
      "Guardar añade cada respuesta elegida como nota y la fuente «{{source}}» con todo el texto como cita.",
    none: "No hay respuestas abiertas",
    noneHint: "Abre un archivo de respuestas desde «Reunir recuerdos».",
  },
  answer: {
    kicker: "Preguntas de {{from}}",
    title: "Recuerdos de {{about}}",
    intro:
      "{{from}} está reuniendo recuerdos de {{about}} para la historia familiar. Responde lo que sepas. Cada respuesta ayuda, aunque sea corta, y puedes dejar en blanco las preguntas que quieras.",
    private:
      "Tus respuestas se quedan en este dispositivo hasta que tú envíes el archivo a {{from}}. Nada va a un servidor.",
    yourName: "Tu nombre",
    photos: "Fotos y documentos",
    photosHint:
      "Las fotos se reducen para que el archivo se pueda enviar fácilmente.",
    addPhotos: "Añadir fotos",
    removePhoto: "Quitar {{name}}",
    finish: "Guardar respuestas",
    finishHint:
      "Después envía el archivo a {{from}}, por ejemplo por correo o mensajería.",
    done: {
      shared: "¡Gracias! Las respuestas van de camino a {{from}}.",
      saved:
        "¡Gracias! El archivo está en tus descargas. Envíaselo a {{from}}.",
    },
    fileName: "Respuestas de {{name}}",
    unreadable: "Este enlace está incompleto",
    unreadableHint:
      "Quizá se cortó al copiarlo. Pide que te lo envíen otra vez.",
  },
};
