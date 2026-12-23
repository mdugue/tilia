import type { Story } from "../../stories";

export const STORY_0_4_0: Story = {
  fixed: [
    {
      area: "profile",
      pr: 120,
      text: {
        de: "Ein Datum wie „zwischen 1883 und 1885“ steht als „1883/85“ da, und verschiedene Nummern im Familienbuch gelten nicht als Duplikat",
        en: "A date like “between 1883 and 1885” shows as “1883/85”, and different family book numbers no longer count as a duplicate",
        es: "Una fecha como «entre 1883 y 1885» aparece como «1883/85», y números distintos del libro de familia ya no cuentan como duplicado",
        fr: "Une date comme « entre 1883 et 1885 » s'affiche « 1883/85 », et des numéros différents du livre de famille ne comptent plus comme doublon",
        pt: "Uma data como “entre 1883 e 1885” aparece como “1883/85”, e números diferentes do livro de família não contam mais como duplicata",
      },
    },
    {
      area: "tree",
      pr: 123,
      text: {
        de: "Ein eingeklapptes Paar im Stammbaum hat einen einzigen Knopf für seine Kinder, direkt unter dem Ring",
        en: "A folded couple in the tree has a single button for its children, right below the ring",
        es: "Una pareja plegada en el árbol tiene un solo botón para sus hijos, justo debajo del anillo",
        fr: "Un couple replié dans l'arbre n'a plus qu'un bouton pour ses enfants, juste sous l'anneau",
        pt: "Um casal recolhido na árvore tem um só botão para os filhos, logo abaixo do anel",
      },
    },
    {
      area: "profile",
      pr: 112,
      text: {
        de: "Die Art einer Familie sagt nur, was bekannt ist: Ehe, eingetragene Partnerschaft, nicht verheiratet oder unbekannt",
        en: "The kind of a family says only what is known: married, civil union, not married or unknown",
        es: "El tipo de una familia dice solo lo que se sabe: matrimonio, pareja registrada, sin casarse o desconocido",
        fr: "Le type d'une famille ne dit que ce qui est connu : mariage, union civile, non mariés ou inconnu",
        pt: "O tipo de uma família diz só o que se sabe: casamento, união civil, não casados ou desconhecido",
      },
    },
    {
      area: "files",
      pr: 107,
      text: {
        de: "Der Importbericht zählt Adoptionen nicht mehr als unbekannte Einträge",
        en: "The import report no longer counts adoptions as unknown entries",
        es: "El informe de importación ya no cuenta las adopciones como entradas desconocidas",
        fr: "Le rapport d'import ne compte plus les adoptions comme des entrées inconnues",
        pt: "O relatório de importação não conta mais adoções como entradas desconhecidas",
      },
    },
    {
      area: "handling",
      pr: 98,
      text: {
        de: "Ein Tippen auf eine Person lässt auf Handy und Tablet keine Vorschau mehr aufblitzen",
        en: "Tapping a person on a phone or tablet no longer makes the preview flash",
        es: "Tocar a una persona en el móvil o la tableta ya no hace parpadear la vista previa",
        fr: "Toucher une personne sur téléphone ou tablette ne fait plus clignoter l'aperçu",
        pt: "Tocar em uma pessoa no celular ou tablet não faz mais a prévia piscar",
      },
    },
    {
      area: "handling",
      pr: 100,
      text: {
        de: "„Weiter, wo du warst“ zeigt nur Profile, die du dir wirklich angesehen hast",
        en: "“Pick up where you left off” shows only profiles you actually looked at",
        es: "«Sigue donde lo dejaste» muestra solo los perfiles que realmente has visto",
        fr: "« Reprendre là où vous en étiez » ne montre que les profils que vous avez vraiment consultés",
        pt: "“Continue de onde parou” mostra só os perfis que você realmente abriu",
      },
    },
    {
      area: "handling",
      pr: 105,
      text: {
        de: "Ein Bildausschnitt wird mit der Medienseite gespeichert, und Fächer und Ahnentafel gehen ganz mit den Pfeiltasten",
        en: "A picture region is saved with the media page, and the fan and pedigree work fully with the arrow keys",
        es: "Un recorte de imagen se guarda con la página del archivo, y el abanico y la ascendencia funcionan del todo con las flechas",
        fr: "Une zone d'image s'enregistre avec la page du média, et l'éventail et l'ascendance se parcourent entièrement aux flèches",
        pt: "Um recorte de imagem é salvo com a página da mídia, e o leque e a ascendência funcionam inteiramente com as setas",
      },
    },
  ],
  headline: {
    de: "Jede Angabe mit ihrem Beleg",
    en: "Every statement with its source",
    es: "Cada dato con su fuente",
    fr: "Chaque donnée avec sa source",
    pt: "Cada dado com sua fonte",
  },
  hero: {
    de: "Ein feiner Papierfaden führt vom Porträt einer Frau zu einer markierten Zeile in einem aufgeschlagenen Buch aus Papier",
    en: "A fine thread of paper leads from the portrait of a woman to a marked line in an open paper book",
    es: "Un hilo fino de papel lleva del retrato de una mujer a una línea marcada en un libro de papel abierto",
    fr: "Un fin fil de papier relie le portrait d'une femme à une ligne surlignée dans un livre de papier ouvert",
    pt: "Um fio fino de papel leva do retrato de uma mulher a uma linha marcada em um livro de papel aberto",
  },
  highlights: [
    {
      picture: {
        person: "Johann Gottlieb Lindner",
        route: "#/person/{person}/edit",
        scheme: "light",
        shows:
          "Edit page: a citation under the parents and under the baptism, the list of sources at the end of the profile",
      },
      prs: [111],
      shot: {
        alt: {
          de: "Johann Gottlieb Lindner beim Bearbeiten: Unter der Taufe von 1758 steht das Kirchenbuch Lindenthal mit Seite und Nummer",
          en: "Johann Gottlieb Lindner while editing: below his baptism in 1758 stands the Lindenthal church register with page and number",
          es: "Johann Gottlieb Lindner en edición: bajo su bautizo de 1758 está el libro parroquial de Lindenthal con página y número",
          fr: "Johann Gottlieb Lindner en modification : sous son baptême de 1758 figure le registre paroissial de Lindenthal avec la page et le numéro",
          pt: "Johann Gottlieb Lindner em edição: abaixo do batismo de 1758 está o livro paroquial de Lindenthal com página e número",
        },
        name: "news-cite",
      },
      text: {
        de: "Einen Beleg hängst du jetzt dort an, wo die Angabe steht: an die Eltern, an die Ehe, an die Taufe, in einem Schritt und ohne Dialog. Am Ende des Profils siehst du, auf welchen Quellen eine Person beruht. Ob eine Quelle verlässlich ist, beantwortest du mit zwei einfachen Fragen statt mit einer Zahl.",
        en: "You now cite a source right where the statement is: at the parents, the marriage, the baptism, in one step and without a dialog. The end of the profile shows which sources a person rests on. Whether a source is reliable comes down to two plain questions instead of a number.",
        es: "Ahora citas una fuente justo donde está el dato: en los padres, en el matrimonio, en el bautizo, en un solo paso y sin diálogo. Al final del perfil ves en qué fuentes se apoya una persona. Si una fuente es fiable lo respondes con dos preguntas sencillas en vez de un número.",
        fr: "Vous citez désormais une source là où se trouve la donnée : aux parents, au mariage, au baptême, en une étape et sans boîte de dialogue. La fin du profil montre sur quelles sources repose une personne. La fiabilité d'une source se règle par deux questions simples au lieu d'un chiffre.",
        pt: "Agora você cita uma fonte bem onde está o dado: nos pais, no casamento, no batismo, em um passo e sem diálogo. No fim do perfil você vê em quais fontes uma pessoa se apoia. Se uma fonte é confiável você responde com duas perguntas simples em vez de um número.",
      },
      title: {
        de: "Belege, wo die Angabe steht",
        en: "Sources where the statement is",
        es: "Fuentes donde está el dato",
        fr: "Les sources là où est la donnée",
        pt: "Fontes onde está o dado",
      },
    },
    {
      picture: {
        person: "Maria Elisabeth Kühn",
        route: "#/person/{person}",
        scheme: "light",
        shows:
          "Profile, section Weitersuchen with genealogy.net, GEDBAS and FamilySearch, the small globe with its tooltip",
      },
      prs: [106, 115],
      shot: {
        alt: {
          de: "Das Profil von Maria Elisabeth Kühn mit der Karte ihrer Lebensorte und den Links zu genealogy.net, GEDBAS und FamilySearch",
          en: "The profile of Maria Elisabeth Kühn with the map of the places in her life and links to genealogy.net, GEDBAS and FamilySearch",
          es: "El perfil de Maria Elisabeth Kühn con el mapa de los lugares de su vida y los enlaces a genealogy.net, GEDBAS y FamilySearch",
          fr: "Le profil de Maria Elisabeth Kühn avec la carte des lieux de sa vie et les liens vers genealogy.net, GEDBAS et FamilySearch",
          pt: "O perfil de Maria Elisabeth Kühn com o mapa dos lugares de sua vida e os links para genealogy.net, GEDBAS e FamilySearch",
        },
        name: "news-further",
      },
      text: {
        de: "Auf dem Profil sucht „Weitersuchen“ mit einem Klick bei genealogy.net, GEDBAS und FamilySearch, schon ausgefüllt, und ein Ort führt zu seinen Kirchenbüchern bei Matricula. Findest du dort jemanden, fügst du die Adresse beim Beleg ein, und Urahn legt die Fundstelle mit Quelle und Link an. Ein kleiner Globus zeigt vorher, was an die Website geht.",
        en: "On a profile, “Search elsewhere” searches genealogy.net, GEDBAS and FamilySearch in one click, already filled in, and a place leads to its church books on Matricula. Found someone there? Paste the address when you cite, and Urahn makes the citation with source and link. A small globe shows beforehand what goes to the website.",
        es: "En un perfil, «Buscar en otros sitios» busca con un clic en genealogy.net, GEDBAS y FamilySearch, ya relleno, y un lugar lleva a sus libros parroquiales en Matricula. Si encuentras a alguien allí, pegas la dirección al citar y Urahn crea la cita con fuente y enlace. Un pequeño globo muestra antes qué se envía al sitio web.",
        fr: "Sur un profil, « Chercher ailleurs » interroge en un clic genealogy.net, GEDBAS et FamilySearch, déjà rempli, et un lieu mène à ses registres paroissiaux sur Matricula. Vous y trouvez quelqu'un ? Collez l'adresse en citant, et Urahn crée la citation avec la source et le lien. Un petit globe montre d'abord ce qui part vers le site.",
        pt: "No perfil, “Procurar em outros sites” pesquisa com um clique no genealogy.net, GEDBAS e FamilySearch, já preenchido, e um lugar leva aos livros paroquiais no Matricula. Achou alguém lá? Cole o endereço ao citar, e o Urahn cria a citação com fonte e link. Um pequeno globo mostra antes o que vai para o site.",
      },
      title: {
        de: "Weitersuchen und belegen",
        en: "Search elsewhere and cite",
        es: "Buscar fuera y citar",
        fr: "Chercher ailleurs et citer",
        pt: "Procurar fora e citar",
      },
    },
    {
      picture: {
        person: "Sabine Wolf",
        route: "#/poster/{person}",
        scheme: "light",
        shows:
          "Gestalten: the fan as a poster with the side panel, colours by origin",
      },
      prs: [71, 116, 124, 128],
      shot: {
        alt: {
          de: "Die Vorfahren von Sabine Wolf als Fächer auf einem Poster, daneben die Einstellungen",
          en: "The ancestors of Sabine Wolf as a fan on a poster, with the settings beside it",
          es: "Los antepasados de Sabine Wolf como abanico en un póster, con los ajustes al lado",
          fr: "Les ancêtres de Sabine Wolf en éventail sur une affiche, avec les réglages à côté",
          pt: "Os antepassados de Sabine Wolf como leque em um pôster, com os ajustes ao lado",
        },
        name: "news-fan",
      },
      text: {
        de: "Unter „Gestalten“ wird die Familie zum Poster oder zur Klappkarte mit eigenem Gruß: als Stammbaum, Fächer, Stämme oder Zeitstrahl, in deinen Farben und Schriften, zum Drucken oder als Datei. Wer es ausprobieren will, schaltet es in den Einstellungen unter „Vorschau-Funktionen“ ein.",
        en: "Under “Create”, the family becomes a poster or a folded card with your own greeting: as a tree, fan, stems or timeline, in your colours and fonts, to print or save as a file. To try it, switch it on in the settings under “Preview features”.",
        es: "En «Crear», la familia se convierte en un póster o una tarjeta plegada con tu propio saludo: como árbol, abanico, troncos o línea de tiempo, con tus colores y letras, para imprimir o guardar como archivo. Para probarlo, actívalo en la configuración, en «Funciones en vista previa».",
        fr: "Dans « Créer », la famille devient une affiche ou une carte pliée avec votre propre message : en arbre, éventail, souches ou frise, dans vos couleurs et polices, à imprimer ou à enregistrer. Pour l'essayer, activez-le dans les paramètres, sous « Fonctions en avant-première ».",
        pt: "Em “Criar”, a família vira um pôster ou um cartão dobrado com sua própria mensagem: como árvore, leque, troncos ou linha do tempo, nas suas cores e fontes, para imprimir ou salvar como arquivo. Para experimentar, ative nas configurações, em “Recursos em prévia”.",
      },
      title: {
        de: "Die Familie als Poster",
        en: "The family as a poster",
        es: "La familia en un póster",
        fr: "La famille en affiche",
        pt: "A família em pôster",
      },
    },
  ],
  more: [
    {
      area: "tree",
      pr: 122,
      text: {
        de: "Geschwister stehen in der Reihenfolge ihrer Geburt, und im Stammbaum kreuzen sich die Zweige von Cousins nicht mehr",
        en: "Siblings stand in the order they were born, and cousins' branches no longer cross in the tree",
        es: "Los hermanos aparecen en el orden en que nacieron, y las ramas de los primos ya no se cruzan en el árbol",
        fr: "Les frères et sœurs apparaissent dans l'ordre de naissance, et les branches des cousins ne se croisent plus dans l'arbre",
        pt: "Irmãos aparecem na ordem em que nasceram, e os galhos dos primos não se cruzam mais na árvore",
      },
    },
    {
      area: "profile",
      pr: 127,
      text: {
        de: "Jede Familie zeigt, wann sie begann und wie sie endete, auch ohne Heirat, mit Trennung und Annullierung als eigenen Ereignissen",
        en: "Every family shows when it began and how it ended, also without a wedding, with separation and annulment as events of their own",
        es: "Cada familia muestra cuándo empezó y cómo terminó, también sin boda, con la separación y la anulación como eventos propios",
        fr: "Chaque famille montre quand elle a commencé et comment elle a fini, même sans mariage, avec séparation et annulation comme événements à part",
        pt: "Cada família mostra quando começou e como terminou, também sem casamento, com separação e anulação como eventos próprios",
      },
    },
    {
      area: "profile",
      pr: 126,
      text: {
        de: "Namen in anderen Schriften kommen richtig an, mit dem Familiennamen zuerst und ihrer lateinischen Schreibweise",
        en: "Names in other scripts come in correctly, family name first and with their Latin spelling",
        es: "Los nombres en otras escrituras llegan bien, con el apellido primero y su grafía latina",
        fr: "Les noms dans d'autres écritures arrivent correctement, nom de famille en premier et avec leur graphie latine",
        pt: "Nomes em outras escritas chegam certos, com o sobrenome primeiro e sua grafia latina",
      },
    },
    {
      area: "profile",
      pr: 125,
      text: {
        de: "Das Foto der Buchseite steht direkt beim Beleg, und Angaben aus einem Familienbuch nennen ihren Stand",
        en: "The photo of the book page sits right at the citation, and data from a family book says how old it is",
        es: "La foto de la página del libro está junto a la cita, y los datos de un libro de familia dicen de cuándo son",
        fr: "La photo de la page du livre se trouve à côté de la citation, et les données d'un livre de famille disent de quand elles datent",
        pt: "A foto da página do livro fica junto da citação, e os dados de um livro de família dizem de quando são",
      },
    },
    {
      area: "files",
      pr: 121,
      text: {
        de: "Kommt eine Datei aus diesem Stammbaum zurück, übernimmt das Zusammenführen, was nur dort geändert oder gelöscht wurde",
        en: "When a file from this tree comes back, merging takes what was changed or deleted only there",
        es: "Cuando vuelve un archivo de este árbol, la fusión toma lo que solo se cambió o borró allí",
        fr: "Quand un fichier issu de cet arbre revient, la fusion reprend ce qui n'a été modifié ou supprimé que là-bas",
        pt: "Quando volta um arquivo desta árvore, a união traz o que só foi alterado ou apagado lá",
      },
    },
    {
      area: "files",
      pr: 129,
      text: {
        de: "Eine Projektdatei für andere enthält nichts, was du gelöscht hast, und ein älteres Urahn bittet um ein Update",
        en: "A project file for others holds nothing you deleted, and an older Urahn asks for an update",
        es: "Un archivo de proyecto para otros no contiene nada que hayas borrado, y un Urahn más antiguo pide actualizarse",
        fr: "Un fichier de projet destiné à d'autres ne contient rien de ce que vous avez supprimé, et un Urahn plus ancien demande une mise à jour",
        pt: "Um arquivo de projeto para outras pessoas não contém nada que você apagou, e um Urahn mais antigo pede atualização",
      },
    },
    {
      area: "tree",
      pr: 108,
      text: {
        de: "Das Mausrad zoomt die Stammbäume auch auf dem Mac, und in den Einstellungen wählst du, ob Scrollen zoomt oder verschiebt",
        en: "The mouse wheel zooms the trees on the Mac too, and the settings let you choose whether scrolling zooms or moves",
        es: "La rueda del ratón también hace zoom en los árboles en el Mac, y en la configuración eliges si desplazar hace zoom o mueve",
        fr: "La molette zoome aussi dans les arbres sur Mac, et les paramètres permettent de choisir si le défilement zoome ou déplace",
        pt: "A roda do mouse dá zoom nas árvores também no Mac, e nas configurações você escolhe se rolar dá zoom ou move",
      },
    },
    {
      area: "profile",
      pr: 113,
      text: {
        de: "Ein Kind aus einer anderen Beziehung trägst du direkt auf der Seite der Person ein, auch ohne bekannten zweiten Elternteil",
        en: "A child from another relationship is added right on the person's page, even when the other parent is unknown",
        es: "Un hijo de otra relación se añade directamente en la página de la persona, aunque no se conozca al otro progenitor",
        fr: "Un enfant d'une autre relation s'ajoute directement sur la page de la personne, même si l'autre parent est inconnu",
        pt: "Um filho de outro relacionamento é adicionado direto na página da pessoa, mesmo sem conhecer o outro pai ou mãe",
      },
    },
    {
      area: "profile",
      pr: 96,
      text: {
        de: "Ein Stiefkind sagt, seit wann: „durch Heirat 1925“, und wer in der neuen Familie aufgewachsen ist, trägst du mit einem Klick ein",
        en: "A step-child says since when, “by marriage 1925”, and one who grew up in the new family is marked with one click",
        es: "Un hijastro dice desde cuándo, «por matrimonio en 1925», y quien creció en la nueva familia se marca con un clic",
        fr: "Un enfant du conjoint dit depuis quand, « par mariage en 1925 », et celui qui a grandi dans la nouvelle famille se marque d'un clic",
        pt: "Um enteado diz desde quando, “por casamento em 1925”, e quem cresceu na nova família é marcado com um clique",
      },
    },
    {
      area: "lists",
      pr: 109,
      text: {
        de: "Mögliche Duplikate stehen in der Prüfung nebeneinander und lassen sich zu einer Person zusammenführen",
        en: "Possible duplicates stand side by side in Checks and can be merged into one person",
        es: "Los posibles duplicados aparecen lado a lado en la Revisión y se pueden fusionar en una sola persona",
        fr: "Les doublons possibles s'affichent côte à côte dans la Vérification et peuvent être fusionnés en une seule personne",
        pt: "Possíveis duplicatas aparecem lado a lado na Verificação e podem ser unidas em uma só pessoa",
      },
    },
    {
      area: "lists",
      pr: 99,
      text: {
        de: "Die Suche des Browsers (Cmd/Strg+F) findet in jeder Liste jeden Eintrag, auch in großen Stammbäumen, und Kinder ordnest du per Ziehen",
        en: "The browser's search (Cmd/Ctrl+F) finds every entry in every list, even in large trees, and children are put in order by dragging",
        es: "La búsqueda del navegador (Cmd/Ctrl+F) encuentra cada entrada de cada lista, también en árboles grandes, y los hijos se ordenan arrastrando",
        fr: "La recherche du navigateur (Cmd/Ctrl+F) trouve chaque entrée de chaque liste, même dans les grands arbres, et les enfants s'ordonnent en les faisant glisser",
        pt: "A busca do navegador (Cmd/Ctrl+F) acha cada entrada de cada lista, mesmo em árvores grandes, e os filhos são ordenados arrastando",
      },
    },
    {
      area: "files",
      pr: 104,
      text: {
        de: "Vorfahren, von denen nur das Jahrhundert bekannt ist, stehen als „19. Jh.“ da, und eine GEDCOM-Datei mit Bildern bringt Porträts mit",
        en: "Ancestors known only by their century show as “19th c.”, and a GEDCOM file with pictures brings its portraits along",
        es: "Los antepasados de los que solo se conoce el siglo aparecen como «s. XIX», y un archivo GEDCOM con imágenes trae sus retratos",
        fr: "Les ancêtres dont on ne connaît que le siècle s'affichent « XIXe s. », et un fichier GEDCOM avec des images apporte ses portraits",
        pt: "Antepassados de quem só se sabe o século aparecem como “séc. XIX”, e um arquivo GEDCOM com imagens traz seus retratos",
      },
    },
    {
      area: "files",
      pr: 114,
      text: {
        de: "Nach einem Import sagt Urahn verständlich, was es aufbewahrt, aber nicht zeigt, und übernimmt Paten mit Namen selbst",
        en: "After an import, Urahn says plainly what it keeps but does not show, and takes named godparents over itself",
        es: "Tras una importación, Urahn dice con claridad qué guarda sin mostrarlo, y añade por sí mismo los padrinos con nombre",
        fr: "Après un import, Urahn dit clairement ce qu'il conserve sans l'afficher, et reprend lui-même les parrains nommés",
        pt: "Depois de uma importação, o Urahn diz com clareza o que guarda sem mostrar, e já inclui os padrinhos com nome",
      },
    },
    {
      area: "files",
      pr: 117,
      text: {
        de: "Personen, Familien, Orte und Quellen behalten in einer GEDCOM-Datei eine feste Kennung, damit Urahn sie wiedererkennt",
        en: "Persons, families, places and sources keep a fixed identity in a GEDCOM file, so Urahn recognises them when it comes back",
        es: "Personas, familias, lugares y fuentes conservan un identificador fijo en el archivo GEDCOM, para que Urahn los reconozca",
        fr: "Personnes, familles, lieux et sources gardent un identifiant fixe dans un fichier GEDCOM, pour qu'Urahn les reconnaisse",
        pt: "Pessoas, famílias, lugares e fontes mantêm um identificador fixo no arquivo GEDCOM, para que o Urahn os reconheça",
      },
    },
    {
      area: "projects",
      pr: 118,
      text: {
        de: "Zum Ausprobieren unter „Vorschau-Funktionen“: eine GEDCOM-Datei in den offenen Stammbaum zusammenführen, ohne dass etwas überschrieben wird",
        en: "To try under “Preview features”: merge a GEDCOM file into the open tree, without anything being overwritten",
        es: "Para probar en «Funciones en vista previa»: fusionar un archivo GEDCOM con el árbol abierto sin sobrescribir nada",
        fr: "À essayer sous « Fonctions en avant-première » : fusionner un fichier GEDCOM dans l'arbre ouvert, sans rien écraser",
        pt: "Para experimentar em “Recursos em prévia”: unir um arquivo GEDCOM à árvore aberta, sem sobrescrever nada",
      },
    },
    {
      area: "handling",
      pr: 97,
      text: {
        de: "Alle Seiten sehen gleich aus: Löschen liegt immer im Menü „…“, Fächer und Ahnentafel stellen sich unter „Ansicht“ ein",
        en: "Every page looks the same: Delete is always in the “…” menu, and the fan and pedigree are set up under “View”",
        es: "Todas las páginas se ven igual: Eliminar está siempre en el menú «…», y el abanico y la ascendencia se ajustan en «Vista»",
        fr: "Toutes les pages se ressemblent : Supprimer est toujours dans le menu « … », et l'éventail et l'ascendance se règlent sous « Affichage »",
        pt: "Todas as páginas têm a mesma cara: Excluir fica sempre no menu “…”, e o leque e a ascendência se ajustam em “Visualização”",
      },
    },
    {
      area: "help",
      pr: 94,
      text: {
        de: "Die Anleitungsvideos sprechen deine Sprache: Deutsch, Englisch, Spanisch, Französisch oder Portugiesisch",
        en: "The tutorial videos speak your language: German, English, Spanish, French or Portuguese",
        es: "Los vídeos tutoriales hablan tu idioma: alemán, inglés, español, francés o portugués",
        fr: "Les vidéos tutorielles parlent votre langue : allemand, anglais, espagnol, français ou portugais",
        pt: "Os vídeos tutoriais falam a sua língua: alemão, inglês, espanhol, francês ou português",
      },
    },
  ],
  omitted: [],
  version: "0.4.0",
};
