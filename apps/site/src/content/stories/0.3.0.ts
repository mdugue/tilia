import type { Story } from "../../stories";

export const STORY_0_3_0: Story = {
  fixed: [
    {
      area: "tree",
      pr: 74,
      text: {
        de: "Die Ahnentafel nimmt nur so viel Platz, wie Vorfahren bekannt sind, und zeigt beim Öffnen die Person mit ihren Eltern",
        en: "The pedigree takes only the room its known ancestors need and opens with the person and their parents in view",
        es: "La ascendencia ocupa solo el espacio que necesitan los antepasados conocidos y se abre con la persona y sus padres a la vista",
        fr: "L'ascendance n'occupe que la place dont ont besoin les ancêtres connus et s'ouvre sur la personne et ses parents",
        pt: "A ascendência ocupa só o espaço dos antepassados conhecidos e abre com a pessoa e os pais à vista",
      },
    },
    {
      area: "handling",
      pr: 81,
      text: {
        de: "Auf dem Mac sind Seitenwechsel wieder animiert, ohne Flackern, und die Seitenleiste gleitet beim Ein- und Ausblenden",
        en: "On the Mac, moving between pages is animated again without flicker, and the sidebar slides in and out",
        es: "En el Mac, el paso entre páginas vuelve a estar animado y sin parpadeos, y la barra lateral se desliza al mostrarla u ocultarla",
        fr: "Sur Mac, le passage d'une page à l'autre est de nouveau animé, sans scintillement, et la barre latérale glisse à l'ouverture comme à la fermeture",
        pt: "No Mac, a troca de páginas volta a ser animada, sem piscar, e a barra lateral desliza ao abrir e fechar",
      },
    },
    {
      area: "handling",
      pr: 88,
      text: {
        de: "Tastenkürzel wirken, sobald eine Seite steht: Zweimal Escape führt vom Bearbeiten sicher zurück zur Liste",
        en: "Shortcuts work as soon as a page shows: pressing Escape twice reliably takes you from editing back to the list",
        es: "Los atajos funcionan en cuanto aparece una página: pulsar Escape dos veces te lleva sin fallos de la edición a la lista",
        fr: "Les raccourcis fonctionnent dès qu'une page s'affiche : deux pressions sur Échap ramènent à coup sûr de la modification à la liste",
        pt: "Os atalhos funcionam assim que a página aparece: apertar Esc duas vezes leva com segurança da edição de volta à lista",
      },
    },
  ],
  headline: {
    de: "Wer noch dabei war",
    en: "Who else was there",
    es: "Quién más estaba allí",
    fr: "Qui d'autre était là",
    pt: "Quem mais estava lá",
  },
  hero: {
    de: "Ringe aus geschichtetem Papier, in der Mitte das Porträt eines Mannes, um ihn herum die Menschen seines Lebens",
    en: "Rings of layered paper with the portrait of a man in the middle and the people of his life around him",
    es: "Anillos de papel en capas con el retrato de un hombre en el centro y las personas de su vida alrededor",
    fr: "Des anneaux de papier superposés, au milieu le portrait d'un homme, autour de lui les gens de sa vie",
    pt: "Anéis de papel em camadas com o retrato de um homem no meio e as pessoas de sua vida ao redor",
  },
  highlights: [
    {
      picture: {
        person: "Carl Friedrich Lindner",
        route: "#/person/{person}",
        scheme: "light",
        shows:
          "Profile, section Umfeld: godparent of two baptisms, witness at a wedding",
      },
      prs: [72],
      shot: {
        alt: {
          de: "Das Profil von Carl Friedrich Lindner, Abschnitt Umfeld: seine Patenkinder mit ihrer Taufe und die Braut, bei deren Heirat er Trauzeuge war",
          en: "The profile of Carl Friedrich Lindner, section Associates: his godchildren with their baptisms and the bride at whose wedding he was a witness",
          es: "El perfil de Carl Friedrich Lindner, sección Entorno: sus ahijados con sus bautismos y la novia en cuya boda fue testigo",
          fr: "Le profil de Carl Friedrich Lindner, section Entourage : ses filleuls avec leur baptême et la mariée dont il fut le témoin",
          pt: "O perfil de Carl Friedrich Lindner, seção Círculo social: seus afilhados com os batismos e a noiva de cujo casamento ele foi testemunha",
        },
        name: "news-umfeld",
      },
      text: {
        de: "In Kirchenbüchern stehen oft mehr Menschen als nur die Familie. Paten und Zeugen trägst du jetzt direkt unter der Taufe oder Heirat ein. Das Profil zeigt sie mit allen anderen Namen aus den Einträgen als Umfeld der Person, und der Stammbaum zeigt auf Wunsch, wo sich die Umfelder zweier Menschen berühren. Oft führt so ein Pate zur nächsten Spur.",
        en: "Church records often name more people than the family. You can now enter godparents and witnesses right under the baptism or wedding. The profile shows them, with every other name from the entries, as the person's associates, and the tree can show where two people's circles meet. A godparent is often the next lead.",
        es: "Los libros parroquiales suelen nombrar a más personas que a la familia. Ahora anotas padrinos y testigos directamente bajo el bautizo o la boda. El perfil los muestra, junto con los demás nombres de los registros, como el entorno de la persona, y el árbol puede mostrar dónde se cruzan dos entornos. A menudo un padrino es la siguiente pista.",
        fr: "Les registres paroissiaux citent souvent bien plus de monde que la famille. Vous saisissez désormais parrains, marraines et témoins directement sous le baptême ou le mariage. Le profil les réunit, avec les autres noms des actes, dans l'entourage de la personne, et l'arbre peut montrer où deux entourages se croisent. Un parrain est souvent la piste suivante.",
        pt: "Os livros paroquiais costumam citar mais gente do que a família. Agora você registra padrinhos e testemunhas logo abaixo do batismo ou do casamento. O perfil mostra essas pessoas, com os outros nomes dos registros, como o círculo social da pessoa, e a árvore pode mostrar onde dois círculos se encontram. Muitas vezes um padrinho é a próxima pista.",
      },
      title: {
        de: "Paten und Zeugen",
        en: "Godparents and witnesses",
        es: "Padrinos y testigos",
        fr: "Parrains, marraines et témoins",
        pt: "Padrinhos e testemunhas",
      },
    },
    {
      picture: {
        person: "Hans Friedrich Brandt",
        route: "#/tree/circle/{person}",
        scheme: "light",
        shows:
          "Umfeld with its rings, the life card floating in a corner with places and pictures",
      },
      prs: [87],
      shot: {
        alt: {
          de: "Die Ansicht Umfeld mit Hans Friedrich Brandt in der Mitte, Familie und Umfeld auf Ringen, rechts unten die Lebenskarte mit Karte und Bildern",
          en: "The Associates view with Hans Friedrich Brandt in the middle, family and associates on rings, the life card with map and pictures at the bottom right",
          es: "La vista Entorno con Hans Friedrich Brandt en el centro, la familia y el entorno en anillos y, abajo a la derecha, la ficha de vida con mapa e imágenes",
          fr: "La vue Entourage avec Hans Friedrich Brandt au centre, la famille et l'entourage sur des anneaux et, en bas à droite, la fiche de vie avec carte et images",
          pt: "A vista Círculo social com Hans Friedrich Brandt no centro, a família e o círculo social em anéis e, no canto inferior direito, o cartão da vida com mapa e imagens",
        },
        name: "news-circle",
      },
      text: {
        de: "Neben dem Stammbaum steht keine Spalte mehr. Eine kleine Lebenskarte mit Orten, Bildern und dem Weg zum Profil schwebt in einer Ecke, und du kannst sie einklappen oder verschieben. Ins Umfeld und zurück geht es in einer einzigen Bewegung, und Paten, Zeugen, Freunde und Nachbarn trägst du beim Bearbeiten direkt auf seinem Ring ein.",
        en: "The column beside the tree is gone. A small life card with places, pictures and the way to the profile floats in a corner, and you can fold it or move it. Going to the associates and back is one smooth motion, and while you edit the tree you add godparents, witnesses, friends and neighbours right on their ring.",
        es: "Junto al árbol ya no hay una columna. Una pequeña ficha de vida con lugares, imágenes y el camino al perfil flota en una esquina, y puedes plegarla o moverla. Ir al entorno y volver es un solo movimiento, y al editar el árbol añades padrinos, testigos, amigos y vecinos directamente en su anillo.",
        fr: "La colonne à côté de l'arbre a disparu. Une petite fiche de vie avec les lieux, les images et le chemin vers le profil flotte dans un coin, et vous pouvez la replier ou la déplacer. Passer à l'entourage et revenir se fait en un seul mouvement, et en modifiant l'arbre vous ajoutez parrains, témoins, amis et voisins directement sur leur anneau.",
        pt: "Ao lado da árvore não há mais uma coluna. Um pequeno cartão da vida com lugares, imagens e o caminho para o perfil flutua num canto, e você pode recolhê-lo ou movê-lo. Ir ao círculo social e voltar é um só movimento, e ao editar a árvore você adiciona padrinhos, testemunhas, amigos e vizinhos direto no anel deles.",
      },
      title: {
        de: "Ruhigere Stammbäume",
        en: "Calmer trees",
        es: "Árboles más tranquilos",
        fr: "Des arbres plus calmes",
        pt: "Árvores mais tranquilas",
      },
    },
    {
      picture: {
        person: "Sabine Wolf",
        route: "#/overview",
        scheme: "light",
        shows:
          "Overview: the band Through time with the births of the persons duplicated by pedigree collapse marked while pointing at that figure, the next 30 days beside it",
      },
      prs: [83],
      shot: {
        alt: {
          de: "Die Übersicht der Familie Lindner: das Band durch die Zeit nach Linien und Nachnamen, daneben die nächsten Jahrestage und Zahlen",
          en: "The overview of the Lindner family: the band through time by lines and surnames, beside it the coming anniversaries and figures",
          es: "La vista general de la familia Lindner: la franja del tiempo por linajes y apellidos y, al lado, los próximos aniversarios y las cifras",
          fr: "L'accueil de la famille Lindner : la frise du temps par lignées et par noms de famille et, à côté, les prochains anniversaires et les chiffres",
          pt: "A visão geral da família Lindner: a faixa do tempo por linhagens e sobrenomes e, ao lado, os próximos aniversários e os números",
        },
        name: "news-overview",
      },
      text: {
        de: "Die Übersicht zeigt jetzt die Familie auf einen Blick: ein Band durch die Zeit nach Linien und Nachnamen, ein paar Zahlen, die neugierig machen, und die Geburts- und Jahrestage der nächsten 30 Tage. Zeigst du auf eine Zahl, etwa den Ahnenschwund, markiert das Band die Menschen, um die es geht. Alles Weitere steht unter „Familie in Zahlen“.",
        en: "The overview now shows the family at a glance: a band through time by lines and surnames, a few figures worth a closer look, and the birthdays and anniversaries of the next 30 days. Point at a figure, such as pedigree collapse, and the band marks the people it is about. The rest is under “The family in figures”.",
        es: "El resumen muestra ahora la familia de un vistazo: una franja a través del tiempo por líneas y apellidos, algunas cifras que despiertan la curiosidad y los cumpleaños y aniversarios de los próximos 30 días. Si señalas una cifra, como el implexo, la franja marca a las personas de las que trata. Lo demás está en «La familia en cifras».",
        fr: "L'accueil montre désormais la famille d'un coup d'œil : une bande à travers le temps par lignées et par noms, quelques chiffres qui éveillent la curiosité et les anniversaires des 30 prochains jours. Pointez un chiffre, comme l'implexe, et la bande marque les personnes concernées. Le reste se trouve dans « La famille en chiffres ».",
        pt: "A visão geral agora mostra a família de relance: uma faixa através do tempo por linhagens e sobrenomes, alguns números que despertam a curiosidade e os aniversários dos próximos 30 dias. Aponte para um número, como o implexo, e a faixa marca as pessoas de quem ele fala. O resto fica em “A família em números”.",
      },
      title: {
        de: "Die Familie auf einen Blick",
        en: "The family at a glance",
        es: "La familia de un vistazo",
        fr: "La famille d'un coup d'œil",
        pt: "A família de relance",
      },
    },
  ],
  more: [
    {
      area: "handling",
      pr: 76,
      text: {
        de: "Die ganze App geht mit der Tastatur: Cmd/Strg+K findet jeden Befehl, und ? zeigt alle Kürzel",
        en: "The whole app works from the keyboard: Cmd/Ctrl+K finds any command, and ? shows every shortcut",
        es: "Toda la app funciona con el teclado: Cmd/Ctrl+K encuentra cualquier comando y ? muestra todos los atajos",
        fr: "Toute l'application s'utilise au clavier : Cmd/Ctrl+K trouve n'importe quelle commande, et ? affiche tous les raccourcis",
        pt: "O app inteiro funciona pelo teclado: Cmd/Ctrl+K encontra qualquer comando, e ? mostra todos os atalhos",
      },
    },
    {
      area: "tree",
      pr: 72,
      text: {
        de: "Die neue Ansicht „Umfeld“ stellt die Person in die Mitte, Familie und Umfeld auf Ringen darum",
        en: "The new view “Associates” puts the person in the middle, with family and associates on rings around them",
        es: "La nueva vista «Entorno» pone a la persona en el centro, con la familia y el entorno en anillos a su alrededor",
        fr: "La nouvelle vue « Entourage » place la personne au centre, avec la famille et l'entourage sur des anneaux autour d'elle",
        pt: "A nova visualização “Círculo social” põe a pessoa no centro, com a família e o círculo social em anéis ao redor",
      },
    },
    {
      area: "profile",
      pr: 72,
      text: {
        de: "Eine Heirat bearbeitest du im Lebenslauf beider Partner",
        en: "A wedding can be edited in the timeline of either partner",
        es: "Una boda se edita en la cronología de cualquiera de los dos",
        fr: "Un mariage se modifie dans la chronologie de l'un ou l'autre des conjoints",
        pt: "Um casamento pode ser editado na linha do tempo de qualquer um dos dois",
      },
    },
    {
      area: "lists",
      pr: 72,
      text: {
        de: "Die Personenliste filtert nach Verwandtschaft: blutsverwandt, angeheiratet oder außerhalb der Familie",
        en: "The persons list filters by kinship: by descent, by marriage or outside the family",
        es: "La lista de personas filtra por parentesco: de sangre, político o fuera de la familia",
        fr: "La liste des personnes se filtre par parenté : par le sang, par alliance ou hors de la famille",
        pt: "A lista de pessoas filtra por parentesco: de sangue, por casamento ou fora da família",
      },
    },
    {
      area: "lists",
      pr: 93,
      text: {
        de: "„Familie in Zahlen“ ist ruhiger gegliedert, und ein Klick auf eine Zahl öffnet die Personenliste mit genau diesen Menschen",
        en: "“The family in figures” is laid out more calmly, and clicking a figure opens the persons list with exactly those people",
        es: "«La familia en cifras» está organizada con más calma, y un clic en una cifra abre la lista de personas con justo esas personas",
        fr: "« La famille en chiffres » est plus calme, et un clic sur un chiffre ouvre la liste des personnes avec exactement celles-ci",
        pt: "“A família em números” está mais organizada, e um clique num número abre a lista de pessoas com exatamente essas pessoas",
      },
    },
    {
      area: "projects",
      pr: 73,
      text: {
        de: "In der Web-App bearbeitest du ein Projekt in mehreren Tabs zugleich",
        en: "In the web app, one project can be open in several tabs at once",
        es: "En la app web, un proyecto puede estar abierto en varias pestañas a la vez",
        fr: "Dans l'application web, un projet peut être ouvert dans plusieurs onglets à la fois",
        pt: "No app web, um projeto pode ficar aberto em várias abas ao mesmo tempo",
      },
    },
    {
      area: "projects",
      pr: 80,
      text: {
        de: "Ein Doppelklick auf eine .urahn- oder GEDCOM-Datei öffnet sie in der Desktop-App, und das Menü kennt die zuletzt geöffneten Projekte",
        en: "Double-click a .urahn or GEDCOM file to open it in the desktop app, and the menu lists the projects you opened last",
        es: "Con doble clic, un archivo .urahn o GEDCOM se abre en la app de escritorio, y el menú muestra los últimos proyectos abiertos",
        fr: "Un double-clic sur un fichier .urahn ou GEDCOM l'ouvre dans l'application de bureau, et le menu liste les derniers projets ouverts",
        pt: "Um clique duplo em um arquivo .urahn ou GEDCOM o abre no app para desktop, e o menu mostra os últimos projetos abertos",
      },
    },
    {
      area: "handling",
      pr: 80,
      text: {
        de: "Ab macOS 26 liegt Liquid Glass hinter dem Fenster",
        en: "From macOS 26 on, Liquid Glass shows behind the window",
        es: "Desde macOS 26, Liquid Glass aparece detrás de la ventana",
        fr: "À partir de macOS 26, Liquid Glass apparaît derrière la fenêtre",
        pt: "A partir do macOS 26, o Liquid Glass aparece atrás da janela",
      },
    },
    {
      area: "help",
      pr: 69,
      text: {
        de: "Die Seite „Neu in Urahn“ auf urahn.app, erreichbar aus den Einstellungen",
        en: "The page “What's new in Urahn” on urahn.app, linked from the settings",
        es: "Una página en urahn.app con las novedades, enlazada desde la configuración",
        fr: "Une page sur urahn.app qui présente les nouveautés, accessible depuis les paramètres",
        pt: "Uma página em urahn.app com as novidades, com link nas configurações",
      },
    },
    {
      area: "help",
      pr: 79,
      text: {
        de: "„Neu in Urahn“ zeigt das Wichtigste jeder Version zuerst, mit dem, wofür es gut ist",
        en: "“What's new in Urahn” puts what matters most in each version first, and what it is good for",
        es: "Las novedades de Urahn muestran primero lo más importante de cada versión y para qué sirve",
        fr: "Les nouveautés d'Urahn présentent d'abord l'essentiel de chaque version et à quoi il sert",
        pt: "As novidades do Urahn mostram primeiro o mais importante de cada versão e para que serve",
      },
    },
    {
      area: "projects",
      pr: 90,
      text: {
        de: "Große Stammbäume mit Tausenden Personen öffnen in etwa der halben Zeit, und Speichern geht dort schneller",
        en: "Large trees with thousands of persons open in about half the time, and saving in them is quicker",
        es: "Los árboles grandes, con miles de personas, se abren en la mitad de tiempo y guardan más rápido",
        fr: "Les grands arbres de plusieurs milliers de personnes s'ouvrent environ deux fois plus vite, et l'enregistrement y est plus rapide",
        pt: "Árvores grandes, com milhares de pessoas, abrem em cerca da metade do tempo, e salvar nelas é mais rápido",
      },
    },
    {
      area: "projects",
      pr: 82,
      text: {
        de: "Eine reichere Beispielfamilie: beide Seiten der Ahnentafel, ein Stiefvater, Kinder, Freunde im Umfeld und Lebensläufe mit Geschichte",
        en: "A fuller example family: both sides of the pedigree, a stepfather, children, friends among the associates and lives with a story",
        es: "Una familia de ejemplo más completa: las dos ramas de la ascendencia, un padrastro, hijos, amigos en el entorno y vidas con historia",
        fr: "Une famille d'exemple plus riche : les deux côtés de l'ascendance, un beau-père, des enfants, des amis dans l'entourage et des vies qui racontent",
        pt: "Uma família de exemplo mais completa: os dois lados da ascendência, um padrasto, filhos, amigos no círculo social e vidas com história",
      },
    },
    {
      area: "handling",
      pr: 84,
      text: {
        de: "Ein ruhigeres App-Icon: Ringe in Tinte auf Papier, nachts auf dem Mac in warmem Anthrazit",
        en: "A calmer app icon: rings of ink on paper, in warm charcoal on the Mac at night",
        es: "Un icono más sereno: anillos de tinta sobre papel, de noche en el Mac en antracita cálida",
        fr: "Une icône plus calme : des anneaux d'encre sur papier, sur Mac la nuit en anthracite chaud",
        pt: "Um ícone mais calmo: anéis de tinta sobre papel, à noite no Mac em grafite quente",
      },
    },
    {
      area: "help",
      pr: 89,
      text: {
        de: "Fachwörter wie Ahnenschwund oder Startperson erklären sich dort, wo sie stehen, mit dem Weg ins Lexikon",
        en: "Terms like pedigree collapse or home person explain themselves where they appear, with a way on to the glossary",
        es: "Términos como implexo o persona principal se explican donde aparecen, con un enlace al glosario",
        fr: "Des termes comme implexe ou personne principale s'expliquent là où ils apparaissent, avec un lien vers le glossaire",
        pt: "Termos como implexo ou pessoa principal se explicam onde aparecem, com um link para o glossário",
      },
    },
    {
      area: "help",
      pr: 85,
      text: {
        de: "Wem Urahn gefällt, der kann uns über die Einstellungen einen Kaffee spendieren",
        en: "If you like Urahn, you can buy us a coffee from the settings",
        es: "Si te gusta Urahn, puedes invitarnos a un café desde la configuración",
        fr: "Si Urahn vous plaît, vous pouvez nous offrir un café depuis les paramètres",
        pt: "Se você gosta do Urahn, pode nos pagar um café pelas configurações",
      },
    },
  ],
  omitted: [75, 78],
  version: "0.3.0",
};
