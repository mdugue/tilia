// Everything the video "How are two people related?" shows and says, per language.
import type { Lang } from "../parts/lang";
import type { TutorialCopy } from "../parts/tutorial";

export type StepId = "open" | "pick" | "result" | "further";

export const COPY: Record<Lang, TutorialCopy<StepId>> = {
  en: {
    chips: ["Second cousin", "Great-uncle", "Brother-in-law"],
    gains: [
      "The right word, at once",
      "Every path between them",
      "Blood, marriage or step",
      "All on your own device",
    ],
    lead: "Urahn finds the word for it:",
    question: ["How exactly are", "you two related?"],
    say: {
      gains:
        "You get the right word at once, and every path between them: by blood, by marriage or as step relatives. All of it on your own device.",
      question:
        "Second cousin, great-uncle, brother-in-law? Urahn finds the word for it.",
      title: "Find out how two people are related.",
    },
    steps: {
      further: {
        caption: "Even eight generations apart",
        say: "Even across eight generations, and every way two people are related.",
      },
      open: {
        caption: "Open Kinship",
        say: "Open Kinship. Your home person is already set.",
      },
      pick: {
        caption: "Choose a second person",
        say: "Choose a second person.",
      },
      result: {
        caption: "See how they're related",
        say: "Urahn names the relationship and shows the path that connects them.",
      },
    },
    subline: "in two clicks",
    thumb: { lines: ["How are we", "related?"], tag: "Find out in two clicks" },
    title: "Kinship",
  },
  de: {
    chips: ["Cousin 2. Grades", "Großonkel", "Schwager"],
    gains: [
      "Sofort das richtige Wort",
      "Jeder Weg zwischen beiden",
      "Auch angeheiratet und Stief-",
      "Alles auf deinem Gerät",
    ],
    lead: "Urahn findet das Wort dafür:",
    question: ["Wie genau seid ihr", "eigentlich verwandt?"],
    say: {
      gains:
        "Du bekommst sofort das richtige Wort und jeden Weg zwischen den beiden: blutsverwandt, angeheiratet oder über Stiefeltern. Alles auf deinem eigenen Gerät.",
      question:
        "Cousin zweiten Grades, Großonkel, Schwager? Urahn findet das Wort dafür.",
      title: "Finde heraus, wie zwei Menschen verwandt sind.",
    },
    steps: {
      further: {
        caption: "Sogar über acht Generationen",
        say: "Sogar über acht Generationen hinweg, und auf jedem Weg, auf dem zwei Menschen verwandt sind.",
      },
      open: {
        caption: "Öffne Verwandtschaft",
        say: "Öffne Verwandtschaft. Deine Startperson ist schon gesetzt.",
      },
      pick: {
        caption: "Wähle eine zweite Person",
        say: "Wähle eine zweite Person.",
      },
      result: {
        caption: "Sieh, wie sie verwandt sind",
        say: "Urahn nennt die Verwandtschaft und zeigt den Weg, der die beiden verbindet.",
      },
    },
    subline: "mit zwei Klicks",
    thumb: {
      lines: ["Wie sind wir", "verwandt?"],
      tag: "Mit zwei Klicks",
    },
    title: "Verwandtschaft",
  },
  es: {
    chips: ["Primo segundo", "Tío abuelo", "Cuñado"],
    gains: [
      "La palabra exacta, al instante",
      "Todos los caminos entre ellos",
      "Por sangre o por matrimonio",
      "Todo en tu propio dispositivo",
    ],
    lead: "Urahn encuentra la palabra:",
    question: ["¿Qué parentesco", "hay entre los dos?"],
    say: {
      gains:
        "Obtienes al instante la palabra exacta y todos los caminos: por sangre, por matrimonio o por segundas nupcias. Todo en tu propio dispositivo.",
      question:
        "¿Primo segundo, tío abuelo, cuñado? Urahn encuentra la palabra.",
      title: "Descubre qué parentesco hay entre dos personas.",
    },
    steps: {
      further: {
        caption: "Incluso a ocho generaciones",
        say: "Incluso a ocho generaciones de distancia, y por cada camino que une a dos personas.",
      },
      open: {
        caption: "Abre Parentesco",
        say: "Abre Parentesco. Tu persona principal ya está elegida.",
      },
      pick: {
        caption: "Elige a una segunda persona",
        say: "Elige a una segunda persona.",
      },
      result: {
        caption: "Mira su parentesco",
        say: "Urahn nombra el parentesco y muestra el camino que las une.",
      },
    },
    subline: "en dos clics",
    thumb: {
      lines: ["¿Qué parentesco", "tenemos?"],
      tag: "Descúbrelo en dos clics",
    },
    title: "Parentesco",
  },
  fr: {
    chips: ["Cousin issu de germain", "Grand-oncle", "Beau-frère"],
    gains: [
      "Le mot juste, aussitôt",
      "Tous les liens entre eux",
      "Sang, alliance ou famille recomposée",
      "Tout sur votre appareil",
    ],
    lead: "Urahn trouve le mot juste :",
    question: ["Quel est exactement", "votre lien de parenté ?"],
    say: {
      gains:
        "Vous obtenez aussitôt le mot juste et tous les liens : par le sang, par alliance ou en famille recomposée. Le tout sur votre appareil.",
      question:
        "Cousin issu de germain, grand-oncle, beau-frère ? Urahn trouve le mot juste.",
      title: "Découvrez le lien de parenté entre deux personnes.",
    },
    steps: {
      further: {
        caption: "Même à huit générations d’écart",
        say: "Même à huit générations d’écart, et par tous les liens qui unissent deux personnes.",
      },
      open: {
        caption: "Ouvrez Parenté",
        say: "Ouvrez Parenté. Votre personne principale est déjà choisie.",
      },
      pick: {
        caption: "Choisissez une deuxième personne",
        say: "Choisissez une deuxième personne.",
      },
      result: {
        caption: "Voyez leur lien de parenté",
        say: "Urahn nomme la parenté et montre le chemin qui les relie.",
      },
    },
    subline: "en deux clics",
    thumb: {
      lines: ["Quel lien", "de parenté ?"],
      tag: "En deux clics",
    },
    title: "Parenté",
  },
  pt: {
    chips: ["Primo de segundo grau", "Tio-avô", "Cunhado"],
    gains: [
      "A palavra certa, na hora",
      "Todos os caminhos entre eles",
      "Por sangue ou por casamento",
      "Tudo no seu próprio aparelho",
    ],
    lead: "O Urahn encontra a palavra:",
    question: ["Qual é exatamente", "o parentesco de vocês?"],
    say: {
      gains:
        "Você recebe na hora a palavra certa e todos os caminhos: por sangue, por casamento ou por padrastos. Tudo no seu próprio aparelho.",
      question:
        "Primo de segundo grau, tio-avô, cunhado? O Urahn encontra a palavra.",
      title: "Descubra o parentesco entre duas pessoas.",
    },
    steps: {
      further: {
        caption: "Até oito gerações de distância",
        say: "Até oito gerações de distância, e por todos os caminhos que ligam duas pessoas.",
      },
      open: {
        caption: "Abra Parentesco",
        say: "Abra Parentesco. Sua pessoa principal já está definida.",
      },
      pick: {
        caption: "Escolha uma segunda pessoa",
        say: "Escolha uma segunda pessoa.",
      },
      result: {
        caption: "Veja o parentesco",
        say: "O Urahn diz o parentesco e mostra o caminho que liga as duas.",
      },
    },
    subline: "em dois cliques",
    thumb: {
      lines: ["Qual é o nosso", "parentesco?"],
      tag: "Descubra em dois cliques",
    },
    title: "Parentesco",
  },
};
