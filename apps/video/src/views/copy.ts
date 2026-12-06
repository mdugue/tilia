// Everything the video "Three views of your family" shows and says, per language.
import type { Lang } from "../parts/lang";
import type { TutorialCopy } from "../parts/tutorial";

export type StepId =
  | "tree"
  | "fan"
  | "pedigree"
  | "generations"
  | "root"
  | "back";

export const COPY: Record<Lang, TutorialCopy<StepId>> = {
  en: {
    chips: ["Tree", "Fan chart", "Pedigree"],
    gains: [
      "Three views, one click apart",
      "Anyone can be at the center",
      "Every view keeps its place",
      "Free, in your browser",
    ],
    lead: "Urahn shows it three ways:",
    question: ["See your family", "from every side"],
    say: {
      gains:
        "Three views, one click apart. Anyone can be at the center, and every view keeps its place. Free, right in your browser.",
      question:
        "A family tree, a fan chart or a pedigree: Urahn shows your family all three ways.",
      title: "Three ways to see your family.",
    },
    steps: {
      back: {
        caption: "Back to the tree",
        say: "And back to the tree, now around her.",
      },
      fan: {
        caption: "Ancestors as a fan",
        say: "The fan chart shows all ancestors at a glance.",
      },
      generations: {
        caption: "Choose how many generations",
        say: "Pick how many generations to show.",
      },
      pedigree: {
        caption: "The pedigree",
        say: "The pedigree lines them up, generation by generation.",
      },
      root: {
        caption: "Click someone to put them at the center",
        say: "Click someone, and they move to the center.",
      },
      tree: {
        caption: "The family tree",
        say: "The tree shows parents, partners and children.",
      },
    },
    subline: "tree, fan chart and pedigree",
    thumb: {
      lines: ["Tree, fan", "& pedigree"],
      tag: "Three views, one click",
    },
    title: "Three views of your family",
  },
  de: {
    chips: ["Baum", "Fächer", "Ahnentafel"],
    gains: [
      "Drei Ansichten, ein Klick",
      "Jeder kann in die Mitte",
      "Jede Ansicht behält ihren Platz",
      "Kostenlos im Browser",
    ],
    lead: "Urahn zeigt sie auf drei Arten:",
    question: ["Sieh deine Familie", "von allen Seiten"],
    say: {
      gains:
        "Drei Ansichten, nur einen Klick voneinander entfernt. Jeder kann in die Mitte rücken, und jede Ansicht behält ihren Platz. Kostenlos, direkt im Browser.",
      question:
        "Als Baum, als Fächer oder als Ahnentafel: Urahn zeigt deine Familie auf alle drei Arten.",
      title: "Drei Arten, deine Familie zu sehen.",
    },
    steps: {
      back: {
        caption: "Zurück zum Baum",
        say: "Und zurück zum Baum, jetzt um sie herum.",
      },
      fan: {
        caption: "Die Vorfahren als Fächer",
        say: "Der Fächer zeigt alle Vorfahren auf einen Blick.",
      },
      generations: {
        caption: "Wähle, wie viele Generationen",
        say: "Wähle, wie viele Generationen du sehen willst.",
      },
      pedigree: {
        caption: "Die Ahnentafel",
        say: "Die Ahnentafel reiht sie auf, Generation für Generation.",
      },
      root: {
        caption: "Klick auf eine Person, um sie in die Mitte zu holen",
        say: "Klick auf eine Person, und sie rückt in die Mitte.",
      },
      tree: {
        caption: "Der Stammbaum",
        say: "Der Baum zeigt Eltern, Partner und Kinder.",
      },
    },
    subline: "Baum, Fächer und Ahnentafel",
    thumb: {
      lines: ["Baum, Fächer", "& Ahnentafel"],
      tag: "Drei Ansichten, ein Klick",
    },
    title: "Drei Ansichten deiner Familie",
  },
  es: {
    chips: ["Árbol", "Abanico", "Ascendencia"],
    gains: [
      "Tres vistas, a un clic",
      "Cualquiera puede ir al centro",
      "Cada vista guarda su sitio",
      "Gratis, en tu navegador",
    ],
    lead: "Urahn la muestra de tres formas:",
    question: ["Mira a tu familia", "desde todos los ángulos"],
    say: {
      gains:
        "Tres vistas, a un clic de distancia. Cualquiera puede ir al centro, y cada vista guarda su sitio. Gratis, directamente en tu navegador.",
      question:
        "Un árbol, un abanico o una ascendencia: Urahn muestra a tu familia de las tres formas.",
      title: "Tres formas de ver a tu familia.",
    },
    steps: {
      back: {
        caption: "De vuelta al árbol",
        say: "Y de vuelta al árbol, ahora alrededor de ella.",
      },
      fan: {
        caption: "Los antepasados en abanico",
        say: "El abanico muestra todos los antepasados de un vistazo.",
      },
      generations: {
        caption: "Elige cuántas generaciones",
        say: "Elige cuántas generaciones quieres ver.",
      },
      pedigree: {
        caption: "La ascendencia",
        say: "La ascendencia los ordena, generación tras generación.",
      },
      root: {
        caption: "Haz clic en alguien para ponerlo en el centro",
        say: "Haz clic en alguien, y pasa al centro.",
      },
      tree: {
        caption: "El árbol",
        say: "El árbol muestra padres, parejas e hijos.",
      },
    },
    subline: "árbol, abanico y ascendencia",
    thumb: {
      lines: ["Árbol, abanico", "y ascendencia"],
      tag: "Tres vistas, un clic",
    },
    title: "Tres vistas de tu familia",
  },
  fr: {
    chips: ["Arbre", "Éventail", "Ascendance"],
    gains: [
      "Trois vues, à un clic",
      "Chacun peut passer au centre",
      "Chaque vue garde sa place",
      "Gratuit, dans le navigateur",
    ],
    lead: "Urahn la montre de trois façons :",
    question: ["Voyez votre famille", "sous tous les angles"],
    say: {
      gains:
        "Trois vues, à un clic l’une de l’autre. Chacun peut passer au centre, et chaque vue garde sa place. Gratuit, directement dans votre navigateur.",
      question:
        "Un arbre, un éventail ou une ascendance : Urahn montre votre famille des trois façons.",
      title: "Trois façons de voir votre famille.",
    },
    steps: {
      back: {
        caption: "Retour à l’arbre",
        say: "Et retour à l’arbre, maintenant autour d’elle.",
      },
      fan: {
        caption: "Les ancêtres en éventail",
        say: "L’éventail montre tous les ancêtres d’un coup d’œil.",
      },
      generations: {
        caption: "Choisissez le nombre de générations",
        say: "Choisissez combien de générations afficher.",
      },
      pedigree: {
        caption: "L’ascendance",
        say: "L’ascendance les aligne, génération après génération.",
      },
      root: {
        caption: "Cliquez sur une personne pour la mettre au centre",
        say: "Cliquez sur une personne : elle passe au centre.",
      },
      tree: {
        caption: "L’arbre",
        say: "L’arbre montre les parents, les conjoints et les enfants.",
      },
    },
    subline: "arbre, éventail et ascendance",
    thumb: {
      lines: ["Arbre, éventail", "et ascendance"],
      tag: "Trois vues, un clic",
    },
    title: "Trois vues de votre famille",
  },
  pt: {
    chips: ["Árvore", "Leque", "Ascendência"],
    gains: [
      "Três visões, a um clique",
      "Qualquer um pode ir ao centro",
      "Cada visão guarda seu lugar",
      "Grátis, no navegador",
    ],
    lead: "O Urahn mostra de três jeitos:",
    question: ["Veja sua família", "de todos os lados"],
    say: {
      gains:
        "Três visões, a um clique de distância. Qualquer pessoa pode ir para o centro, e cada visão guarda seu lugar. Grátis, direto no navegador.",
      question:
        "Uma árvore, um leque ou uma ascendência: o Urahn mostra sua família dos três jeitos.",
      title: "Três jeitos de ver sua família.",
    },
    steps: {
      back: {
        caption: "De volta à árvore",
        say: "E de volta à árvore, agora em torno dela.",
      },
      fan: {
        caption: "Os antepassados em leque",
        say: "O leque mostra todos os antepassados de uma vez.",
      },
      generations: {
        caption: "Escolha quantas gerações",
        say: "Escolha quantas gerações mostrar.",
      },
      pedigree: {
        caption: "A ascendência",
        say: "A ascendência alinha todos, geração por geração.",
      },
      root: {
        caption: "Clique em alguém para trazer ao centro",
        say: "Clique em alguém, e a pessoa vai para o centro.",
      },
      tree: {
        caption: "A árvore",
        say: "A árvore mostra pais, cônjuges e filhos.",
      },
    },
    subline: "árvore, leque e ascendência",
    thumb: {
      lines: ["Árvore, leque", "e ascendência"],
      tag: "Três visões, um clique",
    },
    title: "Três visões da sua família",
  },
};
