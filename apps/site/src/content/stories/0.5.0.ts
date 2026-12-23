import type { Story } from "../../stories";

export const STORY_0_5_0: Story = {
  fixed: [
    {
      area: "profile",
      pr: 154,
      text: {
        de: "„Koordinaten suchen“ findet Stadtteile wie „Berlin-Spandau“ statt eines Bahnhofs oder einer Adresse",
        en: "“Find coordinates” finds districts like “Berlin-Spandau” instead of a station or an address",
        es: "«Buscar coordenadas» encuentra barrios como «Berlin-Spandau» en vez de una estación o una dirección",
        fr: "« Chercher les coordonnées » trouve des quartiers comme « Berlin-Spandau » plutôt qu'une gare ou une adresse",
        pt: "“Buscar coordenadas” encontra bairros como “Berlin-Spandau” em vez de uma estação ou um endereço",
      },
    },
    {
      area: "profile",
      pr: 157,
      text: {
        de: "Spitzname und Titel stehen beim Hauptnamen, der Rufname ist eine Auswahl unter den Vornamen, und die Namensteile stehen geordnet untereinander",
        en: "Nickname and title sit with the main name, the given name in use is picked from the first names, and the name parts stand in order",
        es: "El apodo y el título están junto al nombre principal, el nombre de pila usado se elige entre los nombres, y las partes del nombre van en orden",
        fr: "Surnom et titre se trouvent au nom principal, le prénom usuel se choisit parmi les prénoms, et les parties du nom sont rangées dans l'ordre",
        pt: "Apelido e título ficam no nome principal, o nome usado é escolhido entre os prenomes, e as partes do nome ficam em ordem",
      },
    },
    {
      area: "handling",
      pr: 171,
      text: {
        de: "Große Poster entstehen bis zu dreimal schneller, der Fortschrittsbalken bleibt bis zum neuen Bild, und nach dem Zoomen wird es schneller scharf",
        en: "Large posters are made up to three times faster, the progress bar stays until the new picture stands, and it turns sharp sooner after zooming",
        es: "Los pósteres grandes se crean hasta tres veces más rápido, la barra de progreso sigue hasta la imagen nueva, y tras el zoom se ve nítida antes",
        fr: "Les grandes affiches se font jusqu'à trois fois plus vite, la barre de progression reste jusqu'à la nouvelle image, qui devient nette plus tôt après un zoom",
        pt: "Pôsteres grandes ficam prontos até três vezes mais rápido, a barra de progresso fica até a nova imagem, e após o zoom ela fica nítida mais cedo",
      },
    },
    {
      area: "handling",
      pr: 155,
      text: {
        de: "Enter in der Personensuche übernimmt nur, wer genau so heißt, und „Maria Schröder geb. Müller“ bekommt beide Namen",
        en: "Enter in the person search takes only an exact match, and “Maria Schröder née Müller” gets both names",
        es: "Enter en la búsqueda de personas solo toma a quien se llama exactamente así, y «Maria Schröder, de soltera Müller» recibe ambos nombres",
        fr: "Entrée dans la recherche de personnes ne retient qu'un nom exact, et « Maria Schröder née Müller » reçoit ses deux noms",
        pt: "Enter na busca de pessoas só aceita quem tem exatamente esse nome, e “Maria Schröder, nascida Müller” recebe os dois nomes",
      },
    },
  ],
  headline: {
    de: "Den Stammbaum an die Wand bringen",
    en: "Put your family tree on the wall",
    es: "Tu árbol de familia, en la pared",
    fr: "Votre arbre généalogique au mur",
    pt: "Sua árvore de família na parede",
  },
  hero: {
    de: "Ein gerahmter Fächer aus farbigem Papier an der Wand, mit einer jungen Frau in der Mitte und ihren Vorfahren darüber",
    en: "A framed fan of coloured paper on the wall, with a young woman in the middle and her ancestors above her",
    es: "Un abanico de papel de colores enmarcado en la pared, con una joven en el centro y sus antepasados encima",
    fr: "Un éventail de papier coloré encadré au mur, avec une jeune femme au milieu et ses ancêtres au-dessus",
    pt: "Um leque de papel colorido emoldurado na parede, com uma jovem no meio e seus antepassados acima",
  },
  highlights: [
    {
      picture: {
        person: "Hermann Otto Lindner",
        route: "#/poster/{person}",
        scheme: "light",
        shows:
          "Gestalten: the family tree poster with colours by side and named generations, the short panel with „Als PDF sichern“ at its foot",
      },
      prs: [169, 150, 162],
      shot: {
        alt: {
          de: "Die Vorfahren von Sabine Wolf als Stammbaum auf einem Poster, unten rechts der Knopf „Als PDF sichern“",
          en: "The ancestors of Sabine Wolf as a tree on a poster, with the button “Save as PDF” at the bottom right",
          es: "Los antepasados de Sabine Wolf como árbol en un póster, con el botón para guardar el PDF abajo a la derecha",
          fr: "Les ancêtres de Sabine Wolf en arbre sur une affiche, avec le bouton d'enregistrement en PDF en bas à droite",
          pt: "Os antepassados de Sabine Wolf como árvore em um pôster, com o botão para salvar o PDF embaixo à direita",
        },
        name: "news-poster",
      },
      text: {
        de: "„Gestalten“ ist jetzt für alle da, ohne Schalter in den Einstellungen. Du wählst Darstellung, Person und Teil der Familie, darunter stehen wenige zugeklappte Zeilen, und „Als PDF sichern“ wartet immer unten. Was voraussichtlich später zu Urahn Plus gehört, etwa Poster ab A3, trägt ein kleines Zeichen und ist in der Beta frei. Was du heute ohne dieses Zeichen nutzt, bleibt frei.",
        en: "“Create” is now there for everyone, without a switch in the settings. You pick the view, the person and the part of the family, a few folded rows sit below, and “Save as PDF” always waits at the foot. What will probably belong to Urahn Plus later, such as posters from A3 up, carries a small mark and is free in the beta. What you use today without that mark stays free.",
        es: "«Crear» ya está para todos, sin interruptor en los ajustes. Eliges la vista, la persona y la parte de la familia, debajo quedan unas pocas filas plegadas, y «Guardar como PDF» siempre espera al pie. Lo que probablemente formará parte de Urahn Plus más adelante, como los pósteres desde A3, lleva una pequeña marca y es gratis en la beta. Lo que hoy usas sin esa marca sigue siendo gratis.",
        fr: "« Créer » est désormais là pour tout le monde, sans interrupteur dans les réglages. Vous choisissez la vue, la personne et la partie de la famille, quelques lignes repliées suivent, et « Enregistrer en PDF » attend toujours en bas. Ce qui fera sans doute partie d'Urahn Plus plus tard, comme les affiches à partir de l'A3, porte une petite marque et reste gratuit pendant la bêta. Ce que vous utilisez aujourd'hui sans cette marque reste gratuit.",
        pt: "“Criar” agora está aí para todos, sem chave nas configurações. Você escolhe a vista, a pessoa e a parte da família, embaixo ficam poucas linhas recolhidas, e “Salvar como PDF” sempre espera no rodapé. O que provavelmente fará parte do Urahn Plus mais tarde, como pôsteres a partir de A3, leva uma pequena marca e é grátis na beta. O que você usa hoje sem essa marca continua grátis.",
      },
      title: {
        de: "Gestalten für alle, das PDF mit einem Klick",
        en: "Create for everyone, the PDF in one click",
        es: "Crear para todos, el PDF con un clic",
        fr: "Créer pour tous, le PDF en un clic",
        pt: "Criar para todos, o PDF com um clique",
      },
    },
    {
      picture: {
        person: "Hermann Otto Lindner",
        route: "#/poster/{person}",
        scheme: "light",
        shows:
          "Gestalten, Fächer with many generations filling the sheet, parents in the colours of their sides",
      },
      prs: [158, 156, 163, 153, 161],
      shot: {
        alt: {
          de: "Die Stämme der Familie Lindner auf einem Poster, jede Herkunft in ihrer Farbe",
          en: "The stems of the Lindner family on a poster, each origin in its own colour",
          es: "Los troncos de la familia Lindner en un póster, cada origen con su color",
          fr: "Les souches de la famille Lindner sur une affiche, chaque origine dans sa couleur",
          pt: "Os troncos da família Lindner em um pôster, cada origem na sua cor",
        },
        name: "news-stems",
      },
      text: {
        de: "Der Stammbaum zum Aufhängen trägt die Farben der Familienseiten, nennt die Generationen und zeigt Geschwister und das Heiratsjahr der Eltern. Ein Fächer mit vielen Generationen füllt das Blatt, auch wenn die Zweige verschieden tief reichen, und in „Stämme“ folgen die Namen der Rundung. Bei den Nachkommen siehst du, von welchem Partner ein Kind ist, und im Zeitstrahl hängt jedes Kind an beiden Eltern.",
        en: "The tree for the wall carries the colours of the family's sides, names the generations and shows siblings and the parents' wedding year. A fan with many generations fills the sheet, even when the branches reach back unevenly, and in “Stems” the names follow the curve. Among the descendants you see which partner a child comes from, and in the timeline every child hangs on both parents.",
        es: "El árbol para colgar lleva los colores de cada lado de la familia, nombra las generaciones y muestra a los hermanos y el año de boda de los padres. Un abanico con muchas generaciones llena la hoja, aunque las ramas lleguen a distinta profundidad, y en «Troncos» los nombres siguen la curva. En los descendientes ves de qué pareja es cada hijo, y en la cronología cada hijo cuelga de ambos padres.",
        fr: "L'arbre à accrocher porte les couleurs des côtés de la famille, nomme les générations et montre les frères et sœurs et l'année du mariage des parents. Un éventail de nombreuses générations remplit la feuille, même quand les branches remontent inégalement, et dans « Souches » les noms suivent la courbe. Chez les descendants, vous voyez de quel partenaire vient un enfant, et sur la frise chaque enfant est relié à ses deux parents.",
        pt: "A árvore para pendurar leva as cores de cada lado da família, nomeia as gerações e mostra os irmãos e o ano de casamento dos pais. Um leque com muitas gerações preenche a folha, mesmo quando os ramos vão a profundidades diferentes, e em “Troncos” os nomes seguem a curva. Nos descendentes você vê de qual parceiro é cada filho, e na linha do tempo cada filho fica ligado aos dois pais.",
      },
      title: {
        de: "Poster, die man gern aufhängt",
        en: "Posters worth hanging up",
        es: "Pósteres que dan ganas de colgar",
        fr: "Des affiches qu'on a envie d'accrocher",
        pt: "Pôsteres que dá vontade de pendurar",
      },
    },
    {
      picture: {
        person: "Johann Gottlieb Lindner",
        route: "#/person/{person}/edit",
        scheme: "light",
        shows:
          "Edit page of a person, birth and death right under the name, the way on to his wife still in editing",
      },
      prs: [166],
      shot: {
        alt: {
          de: "Johann Gottlieb Lindner beim Bearbeiten, Geburt und Tod direkt unter dem Namen, darunter Eltern und Geschwister",
          en: "Johann Gottlieb Lindner while editing, birth and death right under the name, parents and siblings below",
          es: "Johann Gottlieb Lindner en edición, nacimiento y muerte justo bajo el nombre, debajo padres y hermanos",
          fr: "Johann Gottlieb Lindner en modification, naissance et décès juste sous le nom, puis parents, frères et sœurs",
          pt: "Johann Gottlieb Lindner em edição, nascimento e morte logo abaixo do nome, depois pais e irmãos",
        },
        name: "news-edit",
      },
      text: {
        de: "Wer einmal „Bearbeiten“ drückt, bleibt dabei, auch auf dem Weg zur nächsten Person, zur Familie oder in den Stammbaum. Was du verlässt, ist gespeichert, auch mit „Zurück“, und lässt sich mit einem Klick zurücknehmen. So trägst du eine ganze Familie ein, ohne bei jedem Schritt neu anzufangen.",
        en: "Press “Edit” once and you stay in it, on the way to the next person, the family or the tree. What you leave is saved, also with “Back”, and can be undone in one click. So you enter a whole family without starting over at every step.",
        es: "Quien pulsa «Editar» una vez sigue editando, también camino de la siguiente persona, de la familia o del árbol. Lo que dejas queda guardado, también con «Atrás», y se deshace con un clic. Así anotas una familia entera sin empezar de nuevo a cada paso.",
        fr: "Une fois « Modifier » pressé, vous restez en modification, aussi en passant à la personne suivante, à la famille ou à l'arbre. Ce que vous quittez est enregistré, aussi avec « Retour », et s'annule en un clic. Vous saisissez ainsi toute une famille sans recommencer à chaque étape.",
        pt: "Quem aperta “Editar” uma vez continua editando, também a caminho da próxima pessoa, da família ou da árvore. O que você deixa fica salvo, também com “Voltar”, e se desfaz com um clique. Assim você registra uma família inteira sem recomeçar a cada passo.",
      },
      title: {
        de: "Bearbeiten bleibt an",
        en: "Editing stays on",
        es: "Editar sigue activo",
        fr: "La modification reste active",
        pt: "Editar continua ligado",
      },
    },
  ],
  more: [
    {
      area: "profile",
      pr: 168,
      text: {
        de: "Geburt und Tod stehen beim Bearbeiten unter dem Namen, beim Porträt wählst du das Gesicht, und ein neues Kind bekommt den Nachnamen vorgeschlagen",
        en: "Birth and death sit under the name while editing, you pick the face in a portrait, and a new child gets the family name suggested",
        es: "Nacimiento y muerte aparecen bajo el nombre al editar, en el retrato eliges la cara, y a un hijo nuevo se le sugiere el apellido",
        fr: "Naissance et décès figurent sous le nom en modification, vous choisissez le visage du portrait, et un nouvel enfant se voit proposer le nom de famille",
        pt: "Nascimento e morte ficam sob o nome ao editar, no retrato você escolhe o rosto, e um filho novo recebe o sobrenome sugerido",
      },
    },
    {
      area: "lists",
      pr: 151,
      text: {
        de: "Die Listen lesen sich ruhiger, und die Ortsliste zeigt, wo die Familie wann gelebt hat, auf breiten Fenstern mit Karte daneben",
        en: "Lists read more calmly, and the places list shows where the family lived and when, with a map beside it on wide windows",
        es: "Las listas se leen con más calma, y la lista de lugares muestra dónde y cuándo vivió la familia, con un mapa al lado en ventanas anchas",
        fr: "Les listes se lisent plus calmement, et la liste des lieux montre où et quand la famille a vécu, avec une carte à côté sur les grandes fenêtres",
        pt: "As listas ficam mais tranquilas de ler, e a lista de lugares mostra onde e quando a família viveu, com um mapa ao lado em janelas largas",
      },
    },
    {
      area: "projects",
      pr: 160,
      text: {
        de: "Ein Knopf „Als Datei speichern …“, ein neues Projekt fragt nur nach dem Namen, und eine Datei öffnen fragt nur, wenn es wirklich nötig ist",
        en: "One button “Save as file…”, a new project asks only for its name, and opening a file asks only when it really has to",
        es: "Un solo botón «Guardar como archivo…», un proyecto nuevo solo pide el nombre, y abrir un archivo solo pregunta cuando de verdad hace falta",
        fr: "Un seul bouton « Enregistrer comme fichier… », un nouveau projet ne demande que son nom, et ouvrir un fichier ne pose de question que si c'est vraiment utile",
        pt: "Um só botão “Salvar como arquivo…”, um projeto novo só pede o nome, e abrir um arquivo só pergunta quando é mesmo preciso",
      },
    },
  ],
  omitted: [],
  version: "0.5.0",
};
