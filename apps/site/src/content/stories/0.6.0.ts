import type { Story } from "../../stories";

export const STORY_0_6_0: Story = {
  fixed: [
    {
      area: "tree",
      pr: 196,
      text: {
        de: "Im Zeitstrahl bleiben die Linien von Familien auseinander, deren Kinder im selben Jahr geboren sind",
        en: "On the timeline, the lines of families with children born in the same year stay apart",
        es: "En la cronología, las líneas de familias con hijos nacidos el mismo año quedan separadas",
        fr: "Sur la frise, les lignes des familles dont les enfants sont nés la même année restent séparées",
        pt: "Na linha do tempo, as linhas de famílias com filhos nascidos no mesmo ano ficam separadas",
      },
    },
    {
      area: "tree",
      pr: 177,
      text: {
        de: "In „Stämme“ und im Fächer hebt sich wieder ab, wer eingeheiratet hat",
        en: "In “Stems” and in the fan you can tell again who married in",
        es: "En «Troncos» y en el abanico se vuelve a distinguir quién entró en la familia por matrimonio",
        fr: "Dans « Souches » et dans l'éventail, on distingue de nouveau qui est entré dans la famille par mariage",
        pt: "Em “Troncos” e no leque dá para ver de novo quem entrou na família pelo casamento",
      },
    },
    {
      area: "lists",
      pr: 201,
      text: {
        de: "Nach dem Umbenennen eines Ortes oder einer Quelle findet die Suche Personen und Belege unter dem neuen Namen",
        en: "After you rename a place or a source, the search finds persons and citations by the new name",
        es: "Tras cambiar el nombre de un lugar o una fuente, la búsqueda encuentra personas y citas por el nombre nuevo",
        fr: "Quand vous renommez un lieu ou une source, la recherche trouve les personnes et les citations sous le nouveau nom",
        pt: "Depois de renomear um lugar ou uma fonte, a busca encontra pessoas e citações pelo nome novo",
      },
    },
    {
      area: "files",
      pr: 173,
      text: {
        de: "Große Poster sind viel schneller als PDF, PNG oder JPEG gesichert, und ein Balken zeigt, wie weit die Datei ist",
        en: "Large posters are saved as PDF, PNG or JPEG much faster, and a bar shows how far the file is",
        es: "Los pósteres grandes se guardan mucho más rápido como PDF, PNG o JPEG, y una barra muestra cuánto falta",
        fr: "Les grandes affiches s'enregistrent bien plus vite en PDF, PNG ou JPEG, et une barre montre où en est le fichier",
        pt: "Pôsteres grandes são salvos bem mais rápido como PDF, PNG ou JPEG, e uma barra mostra o andamento do arquivo",
      },
    },
    {
      area: "files",
      pr: 185,
      text: {
        de: "Eine Datei mit vielen Bildern ist in etwa der halben Zeit importiert",
        en: "A file with many pictures is imported in about half the time",
        es: "Un archivo con muchas imágenes se importa en más o menos la mitad de tiempo",
        fr: "Un fichier avec beaucoup d'images s'importe en deux fois moins de temps environ",
        pt: "Um arquivo com muitas imagens é importado em cerca de metade do tempo",
      },
    },
    {
      area: "handling",
      pr: 195,
      text: {
        de: "Beim Zusammenführen bleiben alle Bildunterschriften, Bildausschnitte und Belege erhalten, und Eingaben überstehen ein schmaleres Fenster",
        en: "Merging keeps every caption, picture region and citation, and what you are typing survives a narrower window",
        es: "Al unir se conservan todos los pies de foto, recortes y citas, y lo que escribes sigue ahí si estrechas la ventana",
        fr: "La fusion garde toutes les légendes, zones d'image et citations, et votre saisie reste là quand la fenêtre rétrécit",
        pt: "Ao mesclar, todas as legendas, recortes e citações são mantidos, e o que você digita continua lá se a janela ficar mais estreita",
      },
    },
    {
      area: "handling",
      pr: 184,
      text: {
        de: "Die Meldung nach dem Sichern eines Posters verdeckt den Knopf zum Sichern nicht mehr",
        en: "The message after saving a poster no longer covers the save button",
        es: "El aviso tras guardar un póster ya no tapa el botón de guardar",
        fr: "Le message affiché après l'enregistrement d'une affiche ne cache plus le bouton d'enregistrement",
        pt: "O aviso depois de salvar um pôster não cobre mais o botão de salvar",
      },
    },
    {
      area: "handling",
      pr: 199,
      text: {
        de: "Bei mehreren offenen Tabs warten die anderen auf die Datenbank, statt mit einem leeren Stammbaum weiterzuarbeiten",
        en: "With several tabs open, the others wait for the database instead of working on an empty tree",
        es: "Con varias pestañas abiertas, las demás esperan a la base de datos en vez de trabajar con un árbol vacío",
        fr: "Avec plusieurs onglets ouverts, les autres attendent la base de données au lieu de travailler sur un arbre vide",
        pt: "Com várias abas abertas, as outras esperam pelo banco de dados em vez de trabalhar com uma árvore vazia",
      },
    },
  ],
  headline: {
    de: "Der Stammbaum zum Auseinanderfalten",
    en: "A family tree that unfolds",
    es: "Un árbol de familia que se despliega",
    fr: "Un arbre généalogique à déplier",
    pt: "Uma árvore de família para desdobrar",
  },
  hero: {
    de: "Eine halb aufgefaltete Landkarte aus Papier, auf der ein gestrichelter Weg von einem Porträt zum nächsten führt",
    en: "A half unfolded paper map with a dashed path that leads from one portrait to the next",
    es: "Un mapa de papel a medio desplegar con un camino de trazos que va de un retrato al siguiente",
    fr: "Une carte de papier à moitié dépliée où un chemin en pointillé mène d'un portrait à l'autre",
    pt: "Um mapa de papel meio desdobrado em que um caminho tracejado leva de um retrato ao outro",
  },
  highlights: [
    {
      picture: {
        person: "Sabine Wolf",
        route: "#/poster/{person}/print?format=plan&kind=tree&part=everyone",
        scheme: "light",
        shows:
          "Gestalten, Faltplan, tab „Papier“, view „Gefaltet“, the slider just before „Offen“: the whole family on a half unfolded sheet, sidebar closed",
      },
      prs: [181, 192],
      shot: {
        alt: {
          de: "Der Stammbaum der Familie Lindner als halb aufgeklappter Faltplan, daneben die Wahl des Papiers",
          en: "The Lindner family tree as a half unfolded map, with the choice of paper beside it",
          es: "El árbol de la familia Lindner como mapa a medio desplegar, con la elección del papel al lado",
          fr: "L'arbre de la famille Lindner en carte à moitié dépliée, avec le choix du papier à côté",
          pt: "A árvore da família Lindner como mapa meio desdobrado, com a escolha do papel ao lado",
        },
        name: "news-plan",
      },
      text: {
        de: "In „Gestalten“ wählst du neben Poster und Karte jetzt auch „Faltplan“: groß wie ein Poster, zusammengefaltet wie eine Landkarte. Urahn schlägt das Blatt vor, das zu deiner Familie passt, bis hin zu A0. Auf die Rückseite kommen ein Umschlag und ein Namensregister, das zu jedem Namen das Feld nennt. In der Vorschau faltest du den Plan auf und zu, bevor du ihn druckst. Zum Verschenken bekommt jedes Exemplar seine eigene Widmung.",
        en: "Next to poster and card, “Create” now offers “Folding map”: as large as a poster, folded up like a road map. Urahn suggests the sheet that suits your family, up to A0. The back carries a cover and an index of names that tells you the panel for each one. In the preview you fold and unfold the map before you print it. If you're giving it away, each copy gets a dedication of its own.",
        es: "Junto a póster y tarjeta, «Crear» ofrece ahora «Mapa plegable»: grande como un póster, plegado como un mapa de carreteras. Urahn propone la hoja que va bien con tu familia, hasta A0. En el reverso van una portada y un índice que indica el panel de cada nombre. En la vista previa pliegas y despliegas el mapa antes de imprimirlo. Si lo regalas, cada ejemplar lleva su propia dedicatoria.",
        fr: "À côté de l'affiche et de la carte de vœux, « Créer » propose maintenant « Carte à plier » : grande comme une affiche, pliée comme une carte routière. Urahn suggère la feuille qui convient à votre famille, jusqu'au A0. Au verso se trouvent une couverture et un index qui indique la case de chaque nom. Dans l'aperçu, vous pliez et dépliez la carte avant de l'imprimer. Pour l'offrir, chaque exemplaire reçoit sa propre dédicace.",
        pt: "Ao lado de pôster e cartão, “Criar” agora oferece “Mapa dobrável”: grande como um pôster, dobrado como um mapa rodoviário. O Urahn sugere a folha que combina com a sua família, até A0. No verso ficam uma capa e um índice que indica o painel de cada nome. Na prévia, você dobra e desdobra o mapa antes de imprimir. Para dar de presente, cada exemplar recebe a própria dedicatória.",
      },
      title: {
        de: "Dein Stammbaum als Faltplan",
        en: "Your family tree as a folding map",
        es: "Tu árbol como mapa plegable",
        fr: "Votre arbre en carte à plier",
        pt: "Sua árvore como mapa dobrável",
      },
    },
    {
      picture: {
        person: "Sabine Wolf",
        route: "#/poster/{person}?kind=tree&part=everyone",
        scheme: "light",
        shows:
          "Gestalten, the tree of everyone after „Person finden“ with Carl August Lindner: he stands in the middle, framed, sidebar closed",
      },
      prs: [193, 191, 189],
      shot: {
        alt: {
          de: "Ein Poster der ganzen Familie, herangezoomt auf den gesuchten Carl August Lindner",
          en: "A poster of the whole family, zoomed in on Carl August Lindner, who was searched for",
          es: "Un póster de toda la familia, ampliado sobre Carl August Lindner, a quien se buscaba",
          fr: "Une affiche de toute la famille, zoomée sur Carl August Lindner, la personne recherchée",
          pt: "Um pôster da família inteira, ampliado em Carl August Lindner, a pessoa buscada",
        },
        name: "news-find",
      },
      text: {
        de: "Mit „Merken“ legst du ein Poster oder eine Karte als Entwurf ab und machst später dort weiter. So liegen auch mehrere Fassungen nebeneinander. Suchst du jemanden auf einem großen Poster, tippst du bei „Person finden“ den Namen ein, und das Poster zeigt die Stelle groß genug zum Lesen. Poster, Stammbaum, Scans und Fotos füllen auf Wunsch den ganzen Bildschirm, etwa beim Familientreffen.",
        en: "“Save design” keeps a poster or a card so you can carry on with it later, and you can have several versions side by side. If you're looking for someone on a large poster, type the name under “Find a person” and the poster shows the spot, large enough to read. Posters, the tree, scans and photos can fill the whole screen, at a family gathering for example.",
        es: "Con «Guardar diseño» conservas un póster o una tarjeta y sigues más tarde donde lo dejaste, también con varias versiones a la vez. Si buscas a alguien en un póster grande, escribe el nombre en «Buscar una persona» y el póster muestra el sitio, con tamaño suficiente para leerlo. Los pósteres, el árbol, los escaneos y las fotos pueden ocupar toda la pantalla, por ejemplo en una reunión familiar.",
        fr: "Avec « Enregistrer la création », vous gardez une affiche ou une carte pour la reprendre plus tard, même en plusieurs versions. Si vous cherchez quelqu'un sur une grande affiche, tapez son nom dans « Trouver une personne » et l'affiche montre l'endroit, assez grand pour être lu. Les affiches, l'arbre, les scans et les photos peuvent remplir tout l'écran, par exemple lors d'une réunion de famille.",
        pt: "Com “Salvar design” você guarda um pôster ou um cartão e continua depois de onde parou, até com várias versões lado a lado. Se procura alguém em um pôster grande, digite o nome em “Encontrar uma pessoa” e o pôster mostra o lugar, grande o bastante para ler. Pôsteres, a árvore, digitalizações e fotos podem ocupar a tela inteira, por exemplo em um encontro de família.",
      },
      title: {
        de: "Poster merken, durchsuchen und groß zeigen",
        en: "Save posters, search them, show them full screen",
        es: "Guarda pósteres, busca en ellos y míralos en grande",
        fr: "Enregistrer ses affiches, y chercher, les voir en grand",
        pt: "Salvar pôsteres, buscar neles e ver em tela cheia",
      },
    },
    {
      picture: {
        route: "#/places",
        scheme: "light",
        shows:
          "Orte › Neuer Ort: „Breslau“ looked up with „Ort nachschlagen“, kind, parents and other names filled in",
      },
      prs: [194, 190, 176, 200],
      text: {
        de: "„Ort nachschlagen“ füllt mit einem Klick aus, was du bisher abgetippt hast: Art, übergeordnete Orte, Koordinaten und weitere Namen. Doppelte Einträge findet die „Prüfung“ jetzt auch bei Orten, Quellen, Archiven und Belegen. Du siehst beide nebeneinander und machst einen daraus. Bei Personen wählst du, welcher Name und welches Datum vorn steht, und führst Partner, Eltern und Kinder gleich mit zusammen. Alles lässt sich rückgängig machen.",
        en: "“Look up place” fills in with one click what you used to type by hand: the type, the places it belongs to, coordinates and other names. “Checks” now also finds duplicate places, sources, archives and citations. You see both side by side and make them one. For persons you choose which name and which date comes first, and merge partners, parents and children along with them. All of it can be undone.",
        es: "«Buscar datos del lugar» rellena con un clic lo que antes escribías a mano: tipo, lugares a los que pertenece, coordenadas y otros nombres. «Revisión» encuentra ahora también duplicados de lugares, fuentes, archivos y citas. Ves los dos lado a lado y los unes en uno. En las personas eliges qué nombre y qué fecha va primero, y unes a la vez a parejas, padres e hijos. Todo se puede deshacer.",
        fr: "« Rechercher les données du lieu » remplit en un clic ce que vous tapiez à la main : type, lieux dont il dépend, coordonnées et autres noms. « Vérification » trouve désormais aussi les doublons parmi les lieux, sources, archives et citations. Vous voyez les deux côte à côte et n'en faites qu'un. Pour les personnes, vous choisissez le nom et la date à mettre en premier, et fusionnez en même temps partenaires, parents et enfants. Tout peut être annulé.",
        pt: "“Buscar dados do lugar” preenche com um clique o que antes você digitava: tipo, lugares a que pertence, coordenadas e outros nomes. A “Verificação” agora também encontra duplicados de lugares, fontes, arquivos e citações. Você vê os dois lado a lado e os transforma em um. Nas pessoas, escolhe qual nome e qual data vem primeiro e mescla junto parceiros, pais e filhos. Tudo pode ser desfeito.",
      },
      title: {
        de: "Weniger Tipparbeit bei Orten, weniger Doppeltes",
        en: "Less typing for places, fewer duplicates",
        es: "Menos que teclear en los lugares, menos duplicados",
        fr: "Moins de saisie pour les lieux, moins de doublons",
        pt: "Menos digitação nos lugares, menos duplicados",
      },
    },
  ],
  more: [
    {
      area: "tree",
      pr: 188,
      text: {
        de: "Das Poster „Stammbaum“ zeigt mit „Alle“ die ganze Familie in einem Bild, verbunden über alle Ehen, mit Farben und Generationen",
        en: "With “Everyone”, the family tree poster shows all families joined in one picture, with colours and generations",
        es: "Con «Todos», el póster del árbol muestra a todas las familias unidas en una sola imagen, con colores y generaciones",
        fr: "Avec « Tous », l'affiche de l'arbre montre toutes les familles reliées en une seule image, avec couleurs et générations",
        pt: "Com “Todos”, o pôster da árvore mostra todas as famílias ligadas em uma só imagem, com cores e gerações",
      },
    },
    {
      area: "tree",
      pr: 204,
      text: {
        de: "Auf Postern großer Familien sind die Namen rund ein Viertel größer, und den Titel kannst du weglassen",
        en: "On posters of large families the names are about a quarter larger, and you can leave out the title",
        es: "En los pósteres de familias grandes los nombres son alrededor de una cuarta parte más grandes, y puedes quitar el título",
        fr: "Sur les affiches de grandes familles, les noms sont environ un quart plus grands, et vous pouvez retirer le titre",
        pt: "Nos pôsteres de famílias grandes, os nomes ficam cerca de um quarto maiores, e você pode tirar o título",
      },
    },
    {
      area: "tree",
      pr: 174,
      text: {
        de: "Titel und Legende richten sich nach der Größe des Blatts, und die Zeichnung füllt das Papier von A4 bis A0",
        en: "Title and legend follow the size of the sheet, and the drawing fills the paper from A4 to A0",
        es: "El título y la leyenda se ajustan al tamaño de la hoja, y el dibujo llena el papel desde A4 hasta A0",
        fr: "Le titre et la légende suivent la taille de la feuille, et le dessin remplit le papier du A4 au A0",
        pt: "Título e legenda seguem o tamanho da folha, e o desenho preenche o papel de A4 a A0",
      },
    },
    {
      area: "tree",
      pr: 180,
      text: {
        de: "In einer Patchworkfamilie lässt du die Familie eines Partners vom Poster weg, und „Gestalten“ merkt sich das",
        en: "In a patchwork family you can leave one partner's family off the poster, and “Create” remembers it",
        es: "En una familia reconstituida puedes dejar fuera del póster a la familia de una pareja, y «Crear» lo recuerda",
        fr: "Dans une famille recomposée, vous pouvez laisser la famille d'un partenaire hors de l'affiche, et « Créer » s'en souvient",
        pt: "Em uma família recomposta, você pode deixar a família de um parceiro fora do pôster, e “Criar” se lembra disso",
      },
    },
    {
      area: "tree",
      pr: 203,
      text: {
        de: "„Gestalten“ ist in Inhalt, Stil, Text und Papier geordnet, und eine Datei, die zu lange braucht, brichst du ab",
        en: "“Create” is sorted into content, style, text and paper, and you can cancel a file that takes too long",
        es: "«Crear» se ordena en contenido, estilo, texto y papel, y puedes cancelar un archivo que tarda demasiado",
        fr: "« Créer » est rangé en contenu, style, texte et papier, et vous pouvez annuler un fichier trop long à préparer",
        pt: "“Criar” está organizado em conteúdo, estilo, texto e papel, e você pode cancelar um arquivo que demora demais",
      },
    },
    {
      area: "lists",
      pr: 186,
      text: {
        de: "Die Quellenliste zeigt, wer in jeder Quelle steht und aus welcher Zeit sie ist, und auf ihrer Seite steht jeder Eintrag neben seinem Scan",
        en: "The list of sources shows who is in each one and from when, and a source's page shows each entry next to its scan",
        es: "La lista de fuentes muestra quién aparece en cada una y de qué época es, y en su página cada entrada está junto a su escaneo",
        fr: "La liste des sources montre qui figure dans chacune et de quand elle date, et sur sa page chaque entrée est à côté de son scan",
        pt: "A lista de fontes mostra quem aparece em cada uma e de que época é, e na página dela cada registro fica ao lado da digitalização",
      },
    },
    {
      area: "lists",
      pr: 187,
      text: {
        de: "Personen, Familien und Orte öffnest du aus der Liste in einem neuen Tab, wie jeden Link",
        en: "Persons, families and places open from the list in a new tab, like any link",
        es: "Personas, familias y lugares se abren desde la lista en una pestaña nueva, como cualquier enlace",
        fr: "Personnes, familles et lieux s'ouvrent depuis la liste dans un nouvel onglet, comme n'importe quel lien",
        pt: "Pessoas, famílias e lugares abrem da lista em uma nova aba, como qualquer link",
      },
    },
    {
      area: "files",
      pr: 182,
      text: {
        de: "Beim Importieren in deinen Stammbaum siehst du zuerst, was die Datei mitbringt, und entscheidest nur bei unklaren Personen",
        en: "When you import a file into your tree, you first see what it brings and decide only about unclear persons",
        es: "Al importar un archivo en tu árbol ves primero lo que trae y solo decides sobre las personas dudosas",
        fr: "Quand vous importez un fichier dans votre arbre, vous voyez d'abord ce qu'il apporte et ne tranchez que pour les personnes incertaines",
        pt: "Ao importar um arquivo para a sua árvore, você vê primeiro o que ele traz e só decide sobre as pessoas duvidosas",
      },
    },
    {
      area: "projects",
      pr: 178,
      text: {
        de: "Ein Klick auf den Namen des Stammbaums, und du kannst ihn öffnen, umbenennen, verschieben oder duplizieren",
        en: "Click the name of your tree to open, rename, move or duplicate it",
        es: "Haz clic en el nombre del árbol para abrirlo, cambiarle el nombre, moverlo o duplicarlo",
        fr: "Cliquez sur le nom de l'arbre pour l'ouvrir, le renommer, le déplacer ou le dupliquer",
        pt: "Clique no nome da árvore para abrir, renomear, mover ou duplicar",
      },
    },
    {
      area: "projects",
      pr: 198,
      text: {
        de: "Links und Lesezeichen öffnen immer den Stammbaum, zu dem sie gehören, und nach dem Löschen einer Person bleibt nichts von ihr zurück",
        en: "Links and bookmarks always open the tree they belong to, and deleting a person leaves nothing of them behind",
        es: "Los enlaces y marcadores abren siempre el árbol al que pertenecen, y al borrar a una persona no queda nada de ella",
        fr: "Les liens et favoris ouvrent toujours l'arbre auquel ils appartiennent, et supprimer une personne n'en laisse aucune trace",
        pt: "Links e favoritos abrem sempre a árvore a que pertencem, e ao excluir uma pessoa não sobra nada dela",
      },
    },
    {
      area: "handling",
      pr: 179,
      text: {
        de: "Jedes Symbol sagt, was es tut, und in den Listen werden weniger Namen abgeschnitten",
        en: "Every icon says what it does, and the lists cut fewer names short",
        es: "Cada icono dice lo que hace, y en las listas se cortan menos nombres",
        fr: "Chaque icône dit ce qu'elle fait, et les listes coupent moins de noms",
        pt: "Cada ícone diz o que faz, e as listas cortam menos nomes",
      },
    },
    {
      area: "handling",
      pr: 183,
      text: {
        de: "Was auf- und zuklappt, gleitet jetzt, ohne dass die Seite springt",
        en: "Whatever opens and closes now glides, without the page jumping",
        es: "Lo que se abre y se cierra ahora se desliza, sin que la página salte",
        fr: "Ce qui s'ouvre et se ferme glisse désormais, sans que la page saute",
        pt: "O que abre e fecha agora desliza, sem a página pular",
      },
    },
    {
      area: "handling",
      pr: 197,
      text: {
        de: "Kürzere Hinweise und ruhigere Überschriften, auf jeder Seite weniger zu lesen",
        en: "Shorter hints and calmer headings, less to read on every page",
        es: "Indicaciones más cortas y títulos más tranquilos, menos que leer en cada página",
        fr: "Des indications plus courtes et des titres plus calmes, moins à lire sur chaque page",
        pt: "Dicas mais curtas e títulos mais calmos, menos para ler em cada página",
      },
    },
  ],
  omitted: [],
  version: "0.6.0",
};
