// Everything the video "Open a GEDCOM file" shows and says, per language.
import type { Lang } from "../parts/lang";
import type { TutorialCopy } from "../parts/tutorial";

export type StepId = "open" | "drag" | "summary" | "done" | "tree";

export const COPY: Record<Lang, TutorialCopy<StepId>> = {
  de: {
    chips: [
      "Ancestry",
      "MyHeritage",
      "Ahnenblatt",
      "Gramps",
      "Family Tree Maker",
    ],
    file: { detail: "34 Personen", name: "Familie Lindner.ged" },
    gains: [
      "Kein Konto, kein Abo",
      "Deine Daten bleiben bei dir",
      "Nichts geht verloren",
      "Alles jederzeit wieder mitnehmen",
    ],
    lead: "So geben ihn viele Programme heraus:",
    question: ["Dein Stammbaum liegt", "in einer GEDCOM-Datei?"],
    say: {
      gains:
        "Du brauchst kein Konto und kein Abo. Deine Daten bleiben bei dir. Und alles kannst du jederzeit wieder mitnehmen.",
      question:
        "Viele Programme wie Ancestry, MyHeritage oder Ahnenblatt geben deinen Stammbaum so heraus.",
      title: "So öffnest du eine GEDCOM-Datei, kostenlos und ohne Anmeldung.",
    },
    steps: {
      done: {
        caption: "Dein Projekt ist fertig",
        say: "Schon ist dein Projekt angelegt.",
      },
      drag: {
        caption: "Zieh deine Datei ins Fenster",
        say: "Zieh die Datei einfach ins Fenster.",
      },
      open: {
        caption: "Öffne Urahn im Browser",
        say: "Öffne Urahn im Browser.",
      },
      summary: {
        caption: "Alles ist angekommen",
        say: "Urahn zeigt dir, was angekommen ist. Auch Unbekanntes bleibt erhalten.",
      },
      tree: {
        caption: "Stöbere in deiner Familie",
        say: "Und da ist deine Familie. Klapp Zweige auf und stöbere in Ruhe.",
      },
    },
    subline: "kostenlos und ohne Anmeldung",
    thumb: { lines: ["GEDCOM-Datei", "öffnen"], tag: "Kostenlos · ohne Konto" },
    title: "GEDCOM-Datei öffnen",
  },
  en: {
    chips: [
      "Ancestry",
      "MyHeritage",
      "RootsMagic",
      "Family Tree Maker",
      "Gramps",
    ],
    file: { detail: "34 people", name: "Lindner family.ged" },
    gains: [
      "No account, no subscription",
      "Your data stays with you",
      "Nothing gets lost",
      "Take it all with you, any time",
    ],
    lead: "Many programs export it this way:",
    question: ["Is your family tree", "in a GEDCOM file?"],
    say: {
      gains:
        "You don't need an account or a subscription. Your data stays with you. And you can take it all with you, any time.",
      question:
        "Programs like Ancestry, MyHeritage or RootsMagic export your family tree this way.",
      title: "Here's how to open a GEDCOM file, free and without signing up.",
    },
    steps: {
      done: {
        caption: "Your project is ready",
        say: "And your project is ready.",
      },
      drag: {
        caption: "Drag your file into the window",
        say: "Just drag the file into the window.",
      },
      open: {
        caption: "Open Urahn in your browser",
        say: "Open Urahn in your browser.",
      },
      summary: {
        caption: "Everything came through",
        say: "Urahn shows you what came through. Even what it doesn't know is kept.",
      },
      tree: {
        caption: "Explore your family",
        say: "There's your family. Open up branches and take your time.",
      },
    },
    subline: "free, no sign-up",
    thumb: { lines: ["Open a", "GEDCOM file"], tag: "Free · no account" },
    title: "Open a GEDCOM file",
  },
  es: {
    chips: [
      "Ancestry",
      "MyHeritage",
      "RootsMagic",
      "Family Tree Maker",
      "Gramps",
    ],
    file: {
      detail: "34 personas",
      name: "Familia Lindner.ged",
    },
    gains: [
      "Sin cuenta ni suscripción",
      "Tus datos se quedan contigo",
      "No se pierde nada",
      "Llévatelo todo cuando quieras",
    ],
    lead: "Muchos programas lo exportan así:",
    question: ["¿Tu árbol genealógico está", "en un archivo GEDCOM?"],
    say: {
      gains:
        "No necesitas cuenta ni suscripción. Tus datos se quedan contigo. Y puedes llevártelo todo cuando quieras.",
      question:
        "Programas como Ancestry, MyHeritage o RootsMagic exportan así tu árbol genealógico.",
      title: "Así abres un archivo GEDCOM, gratis y sin registrarte.",
    },
    steps: {
      done: {
        caption: "Tu proyecto está listo",
        say: "Y tu proyecto ya está listo.",
      },
      drag: {
        caption: "Arrastra tu archivo a la ventana",
        say: "Solo tienes que arrastrar el archivo a la ventana.",
      },
      open: {
        caption: "Abre Urahn en el navegador",
        say: "Abre Urahn en el navegador.",
      },
      summary: {
        caption: "Todo ha llegado",
        say: "Urahn te muestra lo que ha llegado. Incluso lo que no conoce se conserva.",
      },
      tree: {
        caption: "Explora tu familia",
        say: "Ahí está tu familia. Despliega las ramas y explora con calma.",
      },
    },
    subline: "gratis y sin registro",
    thumb: {
      lines: ["Abrir un", "archivo GEDCOM"],
      tag: "Gratis · sin cuenta",
    },
    title: "Abrir un archivo GEDCOM",
  },
  fr: {
    chips: ["Ancestry", "MyHeritage", "Geneanet", "Heredis", "Gramps"],
    file: {
      detail: "34 personnes",
      name: "Famille Lindner.ged",
    },
    gains: [
      "Sans compte ni abonnement",
      "Vos données restent chez vous",
      "Rien ne se perd",
      "Tout reprendre, à tout moment",
    ],
    lead: "Beaucoup de logiciels l’exportent ainsi :",
    question: ["Votre arbre généalogique est", "dans un fichier GEDCOM ?"],
    say: {
      gains:
        "Pas besoin de compte ni d’abonnement. Vos données restent chez vous. Et vous pouvez tout reprendre, à tout moment.",
      question:
        "Des logiciels comme Ancestry, Geneanet ou Heredis exportent ainsi votre arbre.",
      title: "Ouvrez un fichier GEDCOM, gratuitement et sans inscription.",
    },
    steps: {
      done: {
        caption: "Votre projet est prêt",
        say: "Et votre projet est prêt.",
      },
      drag: {
        caption: "Glissez votre fichier dans la fenêtre",
        say: "Glissez simplement le fichier dans la fenêtre.",
      },
      open: {
        caption: "Ouvrez Urahn dans le navigateur",
        say: "Ouvrez Urahn dans le navigateur.",
      },
      summary: {
        caption: "Tout est arrivé",
        say: "Urahn vous montre ce qui est arrivé. Même ce qu’il ne connaît pas est conservé.",
      },
      tree: {
        caption: "Explorez votre famille",
        say: "Voici votre famille. Dépliez les branches et explorez à votre rythme.",
      },
    },
    subline: "gratuit, sans inscription",
    thumb: {
      lines: ["Ouvrir un", "fichier GEDCOM"],
      tag: "Gratuit · sans compte",
    },
    title: "Ouvrir un fichier GEDCOM",
  },
  pt: {
    chips: [
      "Ancestry",
      "MyHeritage",
      "RootsMagic",
      "Family Tree Maker",
      "Gramps",
    ],
    file: {
      detail: "34 pessoas",
      name: "Família Lindner.ged",
    },
    gains: [
      "Sem conta, sem assinatura",
      "Seus dados ficam com você",
      "Nada se perde",
      "Leve tudo quando quiser",
    ],
    lead: "Muitos programas exportam assim:",
    question: ["Sua árvore genealógica está", "em um arquivo GEDCOM?"],
    say: {
      gains:
        "Você não precisa de conta nem de assinatura. Seus dados ficam com você. E você pode levar tudo quando quiser.",
      question:
        "Programas como Ancestry, MyHeritage ou RootsMagic exportam sua árvore assim.",
      title: "Veja como abrir um arquivo GEDCOM, de graça e sem cadastro.",
    },
    steps: {
      done: {
        caption: "Seu projeto está pronto",
        say: "E seu projeto está pronto.",
      },
      drag: {
        caption: "Arraste seu arquivo para a janela",
        say: "É só arrastar o arquivo para a janela.",
      },
      open: {
        caption: "Abra o Urahn no navegador",
        say: "Abra o Urahn no navegador.",
      },
      summary: {
        caption: "Tudo chegou",
        say: "O Urahn mostra o que chegou. Até o que ele não conhece é mantido.",
      },
      tree: {
        caption: "Explore sua família",
        say: "Aí está sua família. Abra os ramos e explore com calma.",
      },
    },
    subline: "de graça e sem cadastro",
    thumb: {
      lines: ["Abrir um", "arquivo GEDCOM"],
      tag: "Grátis · sem conta",
    },
    title: "Abrir um arquivo GEDCOM",
  },
};
