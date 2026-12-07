// Everything the video "How are two people related?" shows and says, per language.
import type { Lang } from "../parts/lang";
import type { TutorialCopy } from "../parts/tutorial";

export type StepId =
  | "open"
  | "pick"
  | "result"
  | "path"
  | "further"
  | "ways"
  | "far";

export const COPY: Record<Lang, TutorialCopy<StepId>> = {
  en: {
    chips: ["Second cousin", "Great-uncle", "Brother-in-law"],
    gains: [
      "The right word, at once",
      "Every path between them",
      "Blood, marriage or step family",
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
      far: {
        caption: "Long paths, neatly folded",
        say: "Urahn folds long stretches, so the path stays easy to follow.",
      },
      further: {
        caption: "Distant relatives, too",
        say: "It works for distant relatives, too.",
      },
      open: {
        caption: "Open Kinship",
        say: "Open Kinship. Your home person is on the left as an example, and you can change that any time.",
      },
      path: {
        caption: "The path through the grandparents",
        say: "Below, Urahn shows the path between them, here through the grandparents.",
      },
      pick: {
        caption: "Choose a second person",
        say: "Choose a second person.",
      },
      result: {
        caption: "See how they're related",
        say: "Urahn names the relationship right away.",
      },
      ways: {
        caption: "Nine generations, two ways",
        say: "Nine generations apart, and related in two ways.",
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
      "Angeheiratet oder über Stiefeltern",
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
      far: {
        caption: "Lange Wege, übersichtlich gefaltet",
        say: "Lange Strecken faltet Urahn zusammen, so bleibt der Weg übersichtlich.",
      },
      further: {
        caption: "Auch entfernte Verwandte",
        say: "Das klappt auch bei entfernten Verwandten.",
      },
      open: {
        caption: "Öffne Verwandtschaft",
        say: "Öffne Verwandtschaft. Links steht als Beispiel deine Startperson, tauschen kannst du sie jederzeit.",
      },
      path: {
        caption: "Der Weg über die Großeltern",
        say: "Darunter zeigt Urahn den Weg zwischen den beiden, hier über die Großeltern.",
      },
      pick: {
        caption: "Wähle eine zweite Person",
        say: "Wähle eine zweite Person.",
      },
      result: {
        caption: "Sieh, wie sie verwandt sind",
        say: "Urahn nennt sofort das richtige Wort.",
      },
      ways: {
        caption: "Neun Generationen, zwei Wege",
        say: "Neun Generationen dazwischen, und sogar auf zwei Wegen verwandt.",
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
      far: {
        caption: "Caminos largos, bien plegados",
        say: "Urahn pliega los tramos largos para que el camino se siga con facilidad.",
      },
      further: {
        caption: "También parientes lejanos",
        say: "Funciona también con parientes lejanos.",
      },
      open: {
        caption: "Abre Parentesco",
        say: "Abre Parentesco. A la izquierda aparece tu persona principal como ejemplo, y puedes cambiarla cuando quieras.",
      },
      path: {
        caption: "El camino pasa por los abuelos",
        say: "Debajo, Urahn muestra el camino entre los dos; aquí pasa por los abuelos.",
      },
      pick: {
        caption: "Elige a una segunda persona",
        say: "Elige a una segunda persona.",
      },
      result: {
        caption: "Mira su parentesco",
        say: "Urahn nombra el parentesco al instante.",
      },
      ways: {
        caption: "Nueve generaciones, dos caminos",
        say: "Nueve generaciones de distancia, y emparentados por dos caminos.",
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
      far: {
        caption: "Les longs chemins, repliés",
        say: "Urahn replie les longs tronçons, pour que le chemin reste lisible.",
      },
      further: {
        caption: "Aussi les parents éloignés",
        say: "Cela marche aussi pour les parents éloignés.",
      },
      open: {
        caption: "Ouvrez Parenté",
        say: "Ouvrez Parenté. À gauche figure votre personne principale, à titre d’exemple ; vous pouvez la changer à tout moment.",
      },
      path: {
        caption: "Le chemin passe par les grands-parents",
        say: "En dessous, Urahn montre le chemin entre eux, ici par les grands-parents.",
      },
      pick: {
        caption: "Choisissez une deuxième personne",
        say: "Choisissez une deuxième personne.",
      },
      result: {
        caption: "Voyez leur lien de parenté",
        say: "Urahn nomme aussitôt le lien de parenté.",
      },
      ways: {
        caption: "Neuf générations, deux liens",
        say: "Neuf générations d’écart, et apparentés de deux façons.",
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
      far: {
        caption: "Caminhos longos, dobrados",
        say: "O Urahn dobra os trechos longos, para o caminho ficar fácil de seguir.",
      },
      further: {
        caption: "Parentes distantes também",
        say: "Funciona também com parentes distantes.",
      },
      open: {
        caption: "Abra Parentesco",
        say: "Abra Parentesco. À esquerda está sua pessoa principal, como exemplo, e você pode trocá-la quando quiser.",
      },
      path: {
        caption: "O caminho passa pelos avós",
        say: "Abaixo, o Urahn mostra o caminho entre os dois; aqui ele passa pelos avós.",
      },
      pick: {
        caption: "Escolha uma segunda pessoa",
        say: "Escolha uma segunda pessoa.",
      },
      result: {
        caption: "Veja o parentesco",
        say: "O Urahn diz o parentesco na hora.",
      },
      ways: {
        caption: "Nove gerações, dois caminhos",
        say: "Nove gerações de distância, e parentes por dois caminhos.",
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
