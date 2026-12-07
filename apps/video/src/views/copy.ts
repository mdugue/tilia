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
      "Any person at the center",
      "Stays centered as you switch",
      "Free, in your browser",
    ],
    lead: "Urahn shows it three ways:",
    question: ["See your family", "from every side"],
    say: {
      gains:
        "Three views, one click apart. Any person can be at the center, across every view. Free, right in your browser.",
      question:
        "A family tree, a fan chart or a pedigree: Urahn shows your family all three ways.",
      title: "Three ways to see your family.",
    },
    steps: {
      back: {
        caption: "The tree now shows her family",
        say: "The tree keeps her at the center, with her parents, siblings and children.",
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
        caption: "One click puts her at the center",
        say: "Click her mother, and now everything centers on her.",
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
      "Jede Person als Mittelpunkt",
      "Mittelpunkt in jeder Ansicht",
      "Kostenlos im Browser",
    ],
    lead: "Urahn zeigt sie auf drei Arten:",
    question: ["Sieh deine Familie", "von allen Seiten"],
    say: {
      gains:
        "Drei Ansichten, nur einen Klick entfernt. Jede Person kann im Mittelpunkt stehen, in jeder Ansicht. Kostenlos, direkt im Browser.",
      question:
        "Als Baum, als Fächer oder als Ahnentafel: Urahn zeigt deine Familie auf alle drei Arten.",
      title: "Drei Arten, deine Familie zu sehen.",
    },
    steps: {
      back: {
        caption: "Der Baum zeigt jetzt ihre Familie",
        say: "Auch im Baum bleibt sie der Mittelpunkt, mit Eltern, Geschwistern und Kindern.",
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
        caption: "Ein Klick macht sie zum Mittelpunkt",
        say: "Klick auf ihre Mutter, und alles dreht sich um sie.",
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
      "Cualquier persona en el centro",
      "El centro se mantiene al cambiar",
      "Gratis, en tu navegador",
    ],
    lead: "Urahn la muestra de tres formas:",
    question: ["Mira a tu familia", "desde todos los ángulos"],
    say: {
      gains:
        "Tres vistas, a un clic de distancia. Cualquier persona puede ser el centro, en todas las vistas. Gratis, directamente en tu navegador.",
      question:
        "Un árbol, un abanico o una ascendencia: Urahn muestra a tu familia de las tres formas.",
      title: "Tres formas de ver a tu familia.",
    },
    steps: {
      back: {
        caption: "El árbol muestra ahora su familia",
        say: "El árbol la mantiene en el centro, con sus padres, hermanos e hijos.",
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
        caption: "Un clic y pasa al centro",
        say: "Haz clic en su madre, y ahora todo gira en torno a ella.",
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
      "N’importe qui au centre",
      "Le centre suit chaque vue",
      "Gratuit, dans le navigateur",
    ],
    lead: "Urahn la montre de trois façons :",
    question: ["Voyez votre famille", "sous tous les angles"],
    say: {
      gains:
        "Trois vues, à un clic l’une de l’autre. N’importe quelle personne peut être au centre, dans chaque vue. Gratuit, directement dans votre navigateur.",
      question:
        "Un arbre, un éventail ou une ascendance : Urahn montre votre famille des trois façons.",
      title: "Trois façons de voir votre famille.",
    },
    steps: {
      back: {
        caption: "L’arbre montre maintenant sa famille",
        say: "L’arbre la garde au centre, avec ses parents, ses frères et sœurs et ses enfants.",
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
        caption: "Un clic la met au centre",
        say: "Cliquez sur sa mère : tout s’organise désormais autour d’elle.",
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
      "Qualquer pessoa no centro",
      "O centro segue em cada visão",
      "Grátis, no navegador",
    ],
    lead: "O Urahn mostra de três jeitos:",
    question: ["Veja sua família", "de todos os lados"],
    say: {
      gains:
        "Três visões, a um clique de distância. Qualquer pessoa pode ser o centro, em todas as visões. Grátis, direto no navegador.",
      question:
        "Uma árvore, um leque ou uma ascendência: o Urahn mostra sua família dos três jeitos.",
      title: "Três jeitos de ver sua família.",
    },
    steps: {
      back: {
        caption: "A árvore agora mostra a família dela",
        say: "A árvore a mantém no centro, com pais, irmãos e filhos.",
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
        caption: "Um clique e ela vai para o centro",
        say: "Clique na mãe dela, e agora tudo gira em torno dela.",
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
