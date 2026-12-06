// Everything the video "Back up and take it along" shows and says, per language.
import type { Lang } from "../parts/lang";
import type { TutorialCopy } from "../parts/tutorial";

export type StepId =
  | "where"
  | "backup"
  | "export"
  | "media"
  | "private"
  | "done";

export const COPY: Record<Lang, TutorialCopy<StepId>> = {
  en: {
    gains: [
      "One file with everything",
      "Restores on any device",
      "GEDCOM, photos included",
      "Living people can stay private",
    ],
    lead: "Your tree, safe and free to move:",
    chips: ["Backup", "GEDCOM", "Another device"],
    question: ["Is your family tree", "safe, and can it leave?"],
    say: {
      gains:
        "One file restores everything, on any device. GEDCOM takes your photos along. And if you like, living people stay private.",
      question:
        "Your tree lives on your device. Here's how to keep a copy and take it anywhere.",
      title: "Back up your family tree and take it along.",
    },
    steps: {
      backup: {
        caption: "Save a backup",
        say: "One click saves a backup, with every picture and the whole history.",
      },
      done: {
        caption: "Backed up, and ready to share",
        say: "Backed up, and ready to take along.",
      },
      export: {
        caption: "Export as GEDCOM",
        say: "To use your tree elsewhere, export it as GEDCOM.",
      },
      media: {
        caption: "Include photos and documents",
        say: "Include the media files, so your photos come along. Leaving them out saves space, but drops the pictures.",
      },
      private: {
        caption: "Optional: leave out living people",
        say: "Optional: leave out living people, for example before you share the file.",
      },
      where: {
        caption: "See where your project is kept",
        say: "The status at the bottom shows where your project is kept.",
      },
    },
    subline: "one file, every program",
    thumb: { lines: ["Back up", "your tree"], tag: "One file · any program" },
    title: "Back up and take it along",
  },
  de: {
    gains: [
      "Eine Datei mit allem",
      "Auf jedem Gerät wiederherstellbar",
      "GEDCOM, mit Fotos",
      "Lebende können privat bleiben",
    ],
    lead: "Dein Stammbaum, sicher und frei:",
    chips: ["Sicherungskopie", "GEDCOM", "Anderes Gerät"],
    question: ["Ist dein Stammbaum sicher,", "und kannst du ihn mitnehmen?"],
    say: {
      gains:
        "Eine Datei stellt alles wieder her, auf jedem Gerät. GEDCOM nimmt deine Fotos mit. Und wenn du willst, bleiben Lebende privat.",
      question:
        "Dein Stammbaum liegt auf deinem Gerät. So behältst du eine Kopie und nimmst ihn überallhin mit.",
      title: "Sichere deinen Stammbaum und nimm ihn mit.",
    },
    steps: {
      backup: {
        caption: "Sicherungskopie speichern",
        say: "Ein Klick speichert eine Sicherungskopie, mit allen Bildern und dem ganzen Verlauf.",
      },
      done: {
        caption: "Gesichert und bereit zum Weitergeben",
        say: "Gesichert und bereit zum Mitnehmen.",
      },
      export: {
        caption: "Als GEDCOM exportieren",
        say: "Um deinen Stammbaum woanders zu nutzen, exportierst du ihn als GEDCOM.",
      },
      media: {
        caption: "Fotos und Dokumente mitgeben",
        say: "Gib die Mediendateien mit, dann kommen deine Fotos mit. Ohne sie ist die Datei kleiner, aber die Bilder fehlen.",
      },
      private: {
        caption: "Auf Wunsch: Lebende auslassen",
        say: "Auf Wunsch lässt du Lebende aus, zum Beispiel bevor du die Datei weitergibst.",
      },
      where: {
        caption: "Sieh, wo dein Projekt liegt",
        say: "Unten zeigt der Status, wo dein Projekt gespeichert ist.",
      },
    },
    subline: "eine Datei, jedes Programm",
    thumb: {
      lines: ["Stammbaum", "sichern"],
      tag: "Eine Datei · jedes Programm",
    },
    title: "Sichern und mitnehmen",
  },
  es: {
    gains: [
      "Un archivo con todo",
      "Se restaura en cualquier dispositivo",
      "GEDCOM, con fotos incluidas",
      "Las personas vivas, en privado",
    ],
    lead: "Tu árbol, a salvo y libre:",
    chips: ["Copia de seguridad", "GEDCOM", "Otro dispositivo"],
    question: ["¿Está tu árbol a salvo,", "y puedes llevártelo?"],
    say: {
      gains:
        "Un solo archivo lo restaura todo, en cualquier dispositivo. GEDCOM se lleva tus fotos. Y, si quieres, las personas vivas quedan en privado.",
      question:
        "Tu árbol vive en tu dispositivo. Así guardas una copia y te lo llevas a donde quieras.",
      title: "Guarda una copia de tu árbol y llévatelo contigo.",
    },
    steps: {
      backup: {
        caption: "Guarda una copia de seguridad",
        say: "Un clic guarda una copia de seguridad, con todas las imágenes y todo el historial.",
      },
      done: {
        caption: "Copia guardada, lista para compartir",
        say: "Copia guardada, y lista para llevar.",
      },
      export: {
        caption: "Exporta como GEDCOM",
        say: "Para otro programa, expórtalo como GEDCOM.",
      },
      media: {
        caption: "Incluye fotos y documentos",
        say: "Incluye los archivos multimedia para que tus fotos vayan también. Sin ellos ocupa menos, pero faltan las imágenes.",
      },
      private: {
        caption: "Opcional: omite a las personas vivas",
        say: "Opcional: omite a las personas vivas, por ejemplo antes de compartir el archivo.",
      },
      where: {
        caption: "Mira dónde se guarda tu proyecto",
        say: "El estado de abajo muestra dónde se guarda tu proyecto.",
      },
    },
    subline: "un archivo, cualquier programa",
    thumb: {
      lines: ["Copia de", "tu árbol"],
      tag: "Un archivo · cualquier programa",
    },
    title: "Guardar una copia y llevártela",
  },
  fr: {
    gains: [
      "Un seul fichier pour tout",
      "Restauré sur n’importe quel appareil",
      "GEDCOM, photos comprises",
      "Les vivants peuvent rester privés",
    ],
    lead: "Votre arbre, à l’abri et libre :",
    chips: ["Sauvegarde", "GEDCOM", "Autre appareil"],
    question: ["Votre arbre est-il à l’abri,", "et peut-il vous suivre ?"],
    say: {
      gains:
        "Un seul fichier restaure tout, sur n’importe quel appareil. Le GEDCOM emporte vos photos. Et si vous le souhaitez, les personnes en vie restent privées.",
      question:
        "Votre arbre vit sur votre appareil. Voici comment en garder une copie et l’emporter partout.",
      title: "Sauvegardez votre arbre et emportez-le.",
    },
    steps: {
      backup: {
        caption: "Enregistrez une sauvegarde",
        say: "Un clic enregistre une sauvegarde, avec toutes les images et tout l’historique.",
      },
      done: {
        caption: "Sauvegardé, prêt à partager",
        say: "Sauvegardé, et prêt à emporter.",
      },
      export: {
        caption: "Exportez en GEDCOM",
        say: "Ailleurs, exportez-le en GEDCOM.",
      },
      media: {
        caption: "Joignez photos et documents",
        say: "Joignez les fichiers de médias pour que vos photos suivent. Sans eux, le fichier est plus léger, mais les images manquent.",
      },
      private: {
        caption: "En option : exclure les personnes en vie",
        say: "En option, excluez les personnes en vie, par exemple avant de partager le fichier.",
      },
      where: {
        caption: "Voyez où votre projet est conservé",
        say: "L’état en bas indique où votre projet est conservé.",
      },
    },
    subline: "un fichier, tous les logiciels",
    thumb: {
      lines: ["Sauvegarder", "votre arbre"],
      tag: "Un fichier · tous les logiciels",
    },
    title: "Sauvegarder et emporter",
  },
  pt: {
    gains: [
      "Um arquivo com tudo",
      "Restaura em qualquer aparelho",
      "GEDCOM, com as fotos",
      "Pessoas vivas podem ficar privadas",
    ],
    lead: "Sua árvore, segura e livre:",
    chips: ["Backup", "GEDCOM", "Outro aparelho"],
    question: ["Sua árvore está segura,", "e pode ir com você?"],
    say: {
      gains:
        "Um único arquivo restaura tudo, em qualquer aparelho. O GEDCOM leva suas fotos junto. E, se você quiser, as pessoas vivas ficam privadas.",
      question:
        "Sua árvore fica no seu aparelho. Veja como guardar uma cópia e levá-la para qualquer lugar.",
      title: "Faça backup da sua árvore e leve-a com você.",
    },
    steps: {
      backup: {
        caption: "Salve um backup",
        say: "Um clique salva um backup, com todas as imagens e todo o histórico.",
      },
      done: {
        caption: "Backup feito, pronto para compartilhar",
        say: "Backup feito, e pronto para levar.",
      },
      export: {
        caption: "Exporte como GEDCOM",
        say: "Para usar em outro lugar, exporte como GEDCOM.",
      },
      media: {
        caption: "Inclua fotos e documentos",
        say: "Inclua os arquivos de mídia para levar suas fotos. Sem eles o arquivo fica menor, mas as imagens ficam de fora.",
      },
      private: {
        caption: "Opcional: deixe de fora pessoas vivas",
        say: "Opcional: deixe de fora as pessoas vivas, por exemplo antes de compartilhar o arquivo.",
      },
      where: {
        caption: "Veja onde seu projeto fica guardado",
        say: "O status lá embaixo mostra onde seu projeto fica guardado.",
      },
    },
    subline: "um arquivo, qualquer programa",
    thumb: {
      lines: ["Backup da", "sua árvore"],
      tag: "Um arquivo · qualquer programa",
    },
    title: "Fazer backup e levar junto",
  },
};
