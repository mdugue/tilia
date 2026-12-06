// Everything the video "Add relatives" shows and says, per language.
import type { Lang } from "../parts/lang";
import type { TutorialCopy } from "../parts/tutorial";

export type StepId = "tree" | "edit" | "partner" | "child" | "save" | "done";

export const COPY: Record<Lang, TutorialCopy<StepId>> = {
  de: {
    chips: ["Eltern", "Partner", "Kinder", "Geschwister"],
    gains: [
      "Genau an der richtigen Stelle",
      "Neu oder schon im Stammbaum",
      "Gespeichert in einem Schritt",
      "Auch im Profil möglich",
    ],
    lead: "Jeder kommt dorthin, wo er hingehört:",
    question: ["Jemand Neues", "für deinen Stammbaum?"],
    say: {
      gains:
        "Du trägst jeden genau dort ein, wo er hingehört, neu oder schon im Stammbaum. Gespeichert wird in einem Schritt, und rückgängig machen kannst du ihn jederzeit.",
      question:
        "Eltern, Partner, Kinder oder Geschwister: Jeder kommt dorthin, wo er hingehört.",
      title: "Eine Möglichkeit, Verwandte hinzuzufügen.",
    },
    steps: {
      child: {
        caption: "Ein Kind genauso",
        say: "Ein Kind kommt genauso dazu.",
      },
      done: {
        caption: "Deine Familie ist gewachsen",
        say: "Deine Familie ist gewachsen. Auch im Profil kannst du Verwandte hinzufügen.",
      },
      edit: {
        caption: "Wechsle zum Bearbeiten",
        say: "Klick auf Bearbeiten. Freie Plätze zeigen, wo jemand dazukommen kann.",
      },
      partner: {
        caption: "Namen tippen, Enter drücken",
        say: "Wähl einen Platz, tipp einen Namen und drück Enter.",
      },
      save: {
        caption: "Alles auf einmal speichern",
        say: "Dann speichern, und alles ist in einem Schritt übernommen.",
      },
      tree: {
        caption: "Öffne den Stammbaum",
        say: "Öffne den Stammbaum.",
      },
    },
    subline: "direkt im Stammbaum",
    thumb: { lines: ["Verwandte", "hinzufügen"], tag: "Direkt im Stammbaum" },
    title: "Verwandte hinzufügen",
  },
  en: {
    chips: ["Parents", "Partners", "Children", "Siblings"],
    gains: [
      "Right where they belong",
      "New or already in your tree",
      "Saved in one step",
      "Also from any profile",
    ],
    lead: "Each one goes right where they belong:",
    question: ["Found someone new", "for your family tree?"],
    say: {
      gains:
        "Add people right where they belong, new or already in your tree. Everything is saved in one step, and you can undo it any time.",
      question:
        "Parents, partners, children or siblings: each one goes right where they belong.",
      title: "Here's one way to add relatives.",
    },
    steps: {
      child: {
        caption: "A child, the same way",
        say: "A child works the same way.",
      },
      done: {
        caption: "Your family has grown",
        say: "Your family has grown. You can also add relatives on a profile.",
      },
      edit: {
        caption: "Switch to editing",
        say: "Click Edit. Empty places show where someone can go.",
      },
      partner: {
        caption: "Type a name, press Enter",
        say: "Pick a place, type a name and press Enter.",
      },
      save: {
        caption: "Save it all at once",
        say: "Then save, and it's all stored in one step.",
      },
      tree: {
        caption: "Open the family tree",
        say: "Open the family tree.",
      },
    },
    subline: "right in the family tree",
    thumb: { lines: ["Add", "relatives"], tag: "Right in the tree" },
    title: "Add relatives",
  },
  es: {
    chips: ["Padres", "Parejas", "Hijos", "Hermanos"],
    gains: [
      "Justo donde corresponde",
      "Nueva o ya en tu árbol",
      "Guardado en un solo paso",
      "También desde un perfil",
    ],
    lead: "Cada uno va justo donde le corresponde:",
    question: ["¿Has encontrado a alguien", "para tu árbol?"],
    say: {
      gains:
        "Añade a cada persona justo donde le corresponde, nueva o ya en tu árbol. Todo se guarda en un solo paso, y puedes deshacerlo cuando quieras.",
      question:
        "Padres, parejas, hijos o hermanos: cada uno va justo donde le corresponde.",
      title: "Una forma de añadir familiares.",
    },
    steps: {
      child: {
        caption: "Un hijo, igual",
        say: "Un hijo se añade igual.",
      },
      done: {
        caption: "Tu familia ha crecido",
        say: "Tu familia ha crecido. También puedes añadir familiares desde un perfil.",
      },
      edit: {
        caption: "Pasa a editar",
        say: "Haz clic en Editar. Los huecos libres muestran dónde puede ir alguien.",
      },
      partner: {
        caption: "Escribe un nombre y pulsa Intro",
        say: "Elige un hueco, escribe un nombre y pulsa Intro.",
      },
      save: {
        caption: "Guárdalo todo a la vez",
        say: "Luego guarda, y todo queda guardado en un solo paso.",
      },
      tree: {
        caption: "Abre el árbol",
        say: "Abre el árbol.",
      },
    },
    subline: "directamente en el árbol",
    thumb: {
      lines: ["Añadir", "familiares"],
      tag: "Directamente en el árbol",
    },
    title: "Añadir familiares",
  },
  fr: {
    chips: ["Parents", "Conjoints", "Enfants", "Frères et sœurs"],
    gains: [
      "Exactement à sa place",
      "Nouvelle ou déjà dans l’arbre",
      "Enregistré en une fois",
      "Aussi depuis un profil",
    ],
    lead: "Chacun trouve sa place :",
    question: ["Une nouvelle personne", "pour votre arbre ?"],
    say: {
      gains:
        "Ajoutez chaque personne exactement à sa place, nouvelle ou déjà dans votre arbre. Tout est enregistré en une fois, et vous pouvez l’annuler à tout moment.",
      question:
        "Parents, conjoints, enfants, frères et sœurs : chacun trouve sa place.",
      title: "Une façon d’ajouter des proches.",
    },
    steps: {
      child: {
        caption: "Un enfant, de la même façon",
        say: "Un enfant s’ajoute de la même façon.",
      },
      done: {
        caption: "Votre famille s’est agrandie",
        say: "Votre famille s’est agrandie. Vous pouvez aussi ajouter des proches depuis un profil.",
      },
      edit: {
        caption: "Passez en modification",
        say: "Cliquez sur Modifier. Les places libres montrent où quelqu’un peut s’ajouter.",
      },
      partner: {
        caption: "Tapez un nom, appuyez sur Entrée",
        say: "Choisissez une place, tapez un nom et appuyez sur Entrée.",
      },
      save: {
        caption: "Tout enregistrer d’un coup",
        say: "Puis enregistrez : tout est conservé en une fois.",
      },
      tree: {
        caption: "Ouvrez l’arbre",
        say: "Ouvrez l’arbre.",
      },
    },
    subline: "directement dans l’arbre",
    thumb: {
      lines: ["Ajouter", "des proches"],
      tag: "Directement dans l’arbre",
    },
    title: "Ajouter des proches",
  },
  pt: {
    chips: ["Pais", "Cônjuges", "Filhos", "Irmãos"],
    gains: [
      "No lugar certo",
      "Nova ou já na árvore",
      "Salvo em um só passo",
      "Também pelo perfil",
    ],
    lead: "Cada um vai para o lugar certo:",
    question: ["Encontrou alguém novo", "para a sua árvore?"],
    say: {
      gains:
        "Adicione cada pessoa no lugar certo, nova ou já na sua árvore. Tudo é salvo em um só passo, e você pode desfazer quando quiser.",
      question:
        "Pais, cônjuges, filhos ou irmãos: cada um vai para o lugar certo.",
      title: "Uma forma de adicionar parentes.",
    },
    steps: {
      child: {
        caption: "Um filho, do mesmo jeito",
        say: "Um filho entra do mesmo jeito.",
      },
      done: {
        caption: "Sua família cresceu",
        say: "Sua família cresceu. Você também pode adicionar parentes pelo perfil.",
      },
      edit: {
        caption: "Passe para a edição",
        say: "Clique em Editar. Os lugares vazios mostram onde alguém pode entrar.",
      },
      partner: {
        caption: "Digite um nome e tecle Enter",
        say: "Escolha um lugar, digite um nome e tecle Enter.",
      },
      save: {
        caption: "Salve tudo de uma vez",
        say: "Depois salve, e tudo fica guardado em um só passo.",
      },
      tree: {
        caption: "Abra a árvore",
        say: "Abra a árvore.",
      },
    },
    subline: "direto na árvore",
    thumb: {
      lines: ["Adicionar", "parentes"],
      tag: "Direto na árvore",
    },
    title: "Adicionar parentes",
  },
};
