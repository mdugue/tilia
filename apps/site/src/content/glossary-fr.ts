import { companionsFr } from "./companions-fr";
import { termPagesFr } from "./term-pages-fr";
import type { Glossary } from "./types";

export const glossaryFr: Glossary = {
  ...companionsFr,
  calculators: {
    calendar: {
      before:
        "Avant le 15 octobre 1582, tous les pays utilisaient encore le calendrier julien.",
      day: "Jour",
      fromGregorian:
        "Le {date} du calendrier grégorien est le {other} du calendrier julien.",
      fromJulian:
        "Le {date} du calendrier julien est le {other} du calendrier grégorien.",
      gap: "Les deux dates ont {days} jours d’écart, et c’est un {weekday} dans les deux calendriers.",
      given: "La date est",
      gregorian: "Grégorien",
      invalid:
        "Ce jour n’existe pas dans ce calendrier. L’année doit être comprise entre 1000 et 2500.",
      julian: "Julien",
      month: "Mois",
      title: "Convertir une date",
      year: "Année",
    },
    kekule: {
      facts:
        "Génération {generation}. L’enfant a le numéro {child}, les parents ont les numéros {father} et {mother}.",
      invalid: "Saisissez un nombre entier à partir de 1.",
      label: "Numéro Sosa",
      one: "Le numéro 1 est la personne dont part l’ascendance.",
      order: "inward",
      result: "Le numéro {n} est {path} de la personne numéro 1.",
      title: "Chercher un numéro",
      words: {
        father: "le père",
        fatherOf: "du père",
        mother: "la mère",
        motherOf: "de la mère",
      },
    },
    kurrent: {
      alphabet: "L’alphabet Kurrent",
      credit: "La police {font} est de Peter Wiegel.",
      label: "Nom ou mot",
      longS: "s long",
      note: "Un s rond termine une syllabe, un s long se place partout ailleurs. Dans les mots composés comme « Haustür », il peut sortir faux ici.",
      roundS: "s rond",
      title: "Votre nom en Kurrent",
    },
  },
  description:
    "Qu’est-ce qu’un de cujus, un numéro Sosa ou l’implexe ? Les termes de la généalogie de A à Z, chacun expliqué en deux ou trois phrases, avec les mots allemands que vous rencontrerez dans les documents anciens.",
  figures: {
    ahnenschwund: {
      alt: "Une ascendance sur quatre générations. Les places 8 et 12, ainsi que 9 et 13, sont mises en évidence.",
      caption:
        "Si les parents sont cousins germains, les mêmes arrière-grands-parents apparaissent deux fois, comme 8 et 12 et comme 9 et 13.",
      labels: [],
    },
    centimorgan: {
      alt: "Barres avec la quantité moyenne d’ADN partagé : parent et enfant 3 485 cM, frères et sœurs 2 613, grands-parents 1 754, cousins germains 866, cousins issus de germains 229, cousins au 3e degré 73.",
      caption:
        "Moyennes du Shared cM Project. Plus le lien est éloigné, plus l’écart est grand.",
      labels: [
        "Parent, enfant",
        "Frère, sœur",
        "Grand-parent",
        "Cousin germain",
        "Cousin issu de germains",
        "Cousin au 3e degré",
      ],
    },
    cousin2: {
      alt: "Deux lignes descendent des arrière-grands-parents, l’une par les grands-parents et les parents jusqu’à vous, l’autre par un grand-oncle ou une grand-tante et un oncle au 2e degré jusqu’à un cousin issu de germains.",
      caption:
        "Les cousins issus de germains partagent des arrière-grands-parents.",
      labels: [
        "Arrière-grands-parents",
        "Grand-parent",
        "Parent",
        "Vous",
        "Grand-oncle ou tante",
        "Oncle au 2e degré",
        "Cousin issu de germains",
      ],
    },
    faecher: {
      alt: "Un éventail avec la personne au centre et trois anneaux pour les parents, les grands-parents et les arrière-grands-parents. Trois places de l’anneau extérieur sont vides.",
      caption:
        "Les places vides montrent tout de suite où des ancêtres manquent.",
      labels: [],
    },
    forms: {
      alt: "Trois schémas côte à côte. L’ascendance se ramifie vers le haut à partir d’une personne, le tableau de descendance vers le bas à partir d’un couple jusqu’à tous les petits-enfants, la Stammtafel par les fils seulement.",
      caption:
        "L’ascendance monte, le tableau de descendance et la Stammtafel descendent.",
      labels: ["Ascendance", "Descendance", "Stammtafel"],
    },
    kekule: {
      alt: "Une ascendance sur trois générations, avec le 1 en bas, les parents 2 et 3 au-dessus, les grands-parents 4 à 7 en haut.",
      caption:
        "Un père a le double du numéro de son enfant, une mère ce nombre plus un.",
      labels: [],
    },
  },
  labels: {
    also: "Aussi :",
    explained: "Expliqué dans le glossaire :",
    example: "Exemple :",
    fact: "Bon à savoir :",
    featured: "Six termes en images",
    inUrahn: "Dans Urahn :",
    letters: "Termes par initiale",
    more: "En détail :",
    see: "Voir aussi :",
    pages: "Expliqués en détail",
    entry: "En bref dans le glossaire :",
  },
  lead: "La généalogie a ses propres mots, tirés des registres paroissiaux, de l’état civil et du droit de la famille, et certains sont latins ou allemands. Chaque terme est expliqué en deux ou trois phrases, souvent avec un exemple de la famille Lindner, la famille inventée qui accompagne Urahn.",
  nav: "Glossaire",
  pages: termPagesFr,
  terms: {
    adoption: {
      also: "Annahme an Kindes statt",
      definition:
        "Personne n’a besoin d’apprendre ici ce qu’est une adoption. Elle figure dans le glossaire parce qu’on la manque facilement dans les documents anciens. Les documents allemands l’appellent « Annahme an Kindes statt », et l’enfant porte en général ensuite le nouveau nom, si bien que les actes plus tardifs ne disent rien de son origine. Pour l’histoire de la famille, ce sont les parents adoptifs qui comptent, pour l’ascendance et un éventuel test ADN, les parents biologiques. Un arbre généalogique devrait garder les deux.",
      example:
        "Anna Martha Krause, née vers 1860 à Dresde, a été adoptée en 1861 par Carl August et Clara Lindner. Le dossier d’adoption nomme sa mère biologique, la servante Wilhelmine Krause.",
      inUrahn:
        "Dans Urahn, un enfant peut appartenir à deux familles, et chacune indique si l’enfant est biologique, adopté, placé ou un enfant du conjoint.",
      term: "Adoption",
    },
    adressbuch: {
      also: "Adressbuch",
      definition:
        "Les registres paroissiaux et l’état civil notent la naissance, le mariage et le décès. Ce qui s’est passé dans les décennies entre les deux ne se trouve souvent que dans l’annuaire de la ville. Il liste les chefs de foyer d’une ville avec leur métier et leur adresse, dans beaucoup de villes une fois par an, les veuves en général comme « veuve de » sous le nom de leur mari. Mises côte à côte, plusieurs années montrent les déménagements, les changements de métier et l’année où quelqu’un manque. C’est souvent le premier indice d’un décès ou d’un départ, et donc de l’endroit où chercher ensuite.",
      fact: "Paris avait un annuaire dès 1691 ; New York a eu le sien en 1786. Beaucoup d’annuaires historiques sont aujourd’hui numérisés et consultables.",
      term: "Annuaire d’adresses",
    },
    ahnenforschung: {
      also: "histoire familiale, Ahnenforschung, Genealogie",
      definition:
        "La généalogie est la recherche de vos ancêtres et des faits de leur vie. L’histoire familiale veut souvent dire la même chose, mais inclut aussi les frères et sœurs, les descendants et la façon dont les gens vivaient.",
      term: "Généalogie",
    },
    ahnenliste: {
      also: "Ahnenliste",
      definition:
        "Une liste d’ascendance contient les mêmes personnes qu’un tableau d’ascendance, sous forme de liste au lieu d’un schéma. Elle est classée par numéro Sosa, génération par génération. Sur beaucoup de générations, elle se lit plus facilement qu’un schéma qui double de largeur à chaque génération.",
      term: "Liste d’ascendance",
    },
    ahnenpass: {
      also: "passeport d’ascendance",
      definition:
        "L’Ahnenpass est un livret de l’époque nazie et appartient à ses pages les plus sombres. On s’en servait pour prouver une « ascendance aryenne ». Celles et ceux qui ne le pouvaient pas perdaient leur travail et leurs droits et étaient persécutés ; beaucoup ont été assassinés. Beaucoup de familles allemandes en gardent encore un dans un tiroir, et pour la recherche il est précieux, parce que les bureaux d’état civil et les paroisses y ont certifié les ancêtres avec dates et lieux. Ses mentions ont cependant été recopiées et doivent être vérifiées dans les registres.",
      term: "Ahnenpass",
    },
    ahnenschwund: {
      also: "perte d’ancêtres, Ahnenschwund",
      definition:
        "L’implexe signifie que la même personne apparaît plusieurs fois parmi vos ancêtres, parce que des parents se sont mariés entre eux. Sur le papier, vous auriez 1 024 ancêtres dix générations en arrière ; en réalité, vous en avez moins.",
      example:
        "En 1785, Johann Gottlieb Lindner a épousé Maria Rosina Richter, tous deux petits-enfants de Johann Christoph Lindner. Celui-ci apparaît donc deux fois dans l’ascendance de leurs descendants.",
      inUrahn:
        "« Éventail » et « Ascendance » montrent combien de fois une personne apparaît et sous quels numéros, et l’implexe en pourcentage.",
      fact: "Trente générations en arrière, vers l’an 1100, vous auriez sur le papier plus d’un milliard d’ancêtres, plus de personnes qu’il n’en vivait à l’époque.",
      term: "Implexe",
    },
    ahnentafel: {
      also: "Ahnentafel, arbre d’ascendance",
      definition:
        "Un tableau d’ascendance montre les ancêtres d’une seule personne : parents, grands-parents, arrière-grands-parents et au-delà. Chaque place a un numéro fixe. Les frères et sœurs, les tantes et les oncles n’y figurent pas.",
      example:
        "Dans le tableau d’ascendance de Sabine Wolf, elle porte le numéro 1, son père Dieter Wolf le numéro 2 et sa mère Renate Brandt le numéro 3.",
      inUrahn:
        "« Ascendance » est l’une des vues de l’arbre généalogique, pour n’importe quelle personne.",
      term: "Tableau d’ascendance",
    },
    aufgebot: {
      also: "publication des bans, Aufgebot",
      definition:
        "Les bans sont l’annonce publique d’un mariage à venir, pour que tout empêchement soit connu à l’avance. Les Églises les lisaient trois dimanches avant le mariage, souvent dans les paroisses des deux fiancés. Les bureaux d’état civil allemands les ont affichés jusqu’en 1998.",
      term: "Bans",
    },
    beleg: {
      also: "citation, Beleg",
      definition:
        "Une citation de source dit exactement d’où vient un fait : quelle source, quelle page, quel acte. Sans elle, personne ne peut vérifier le fait, et cela vous inclut, quelques années plus tard.",
      example:
        "Le baptême de Johann Gottlieb Lindner est cité avec la page et le numéro d’acte dans le registre paroissial de Lindenthal.",
      inUrahn:
        "Vous citez un fait à l’endroit même où il figure : au nom, aux parents, au mariage ou à l’événement. Chaque citation appartient à une source, avec une transcription de l’acte si vous le souhaitez.",
      term: "Citation de source",
    },
    centimorgan: {
      also: "cM",
      definition:
        "Le centimorgan (cM) est l’unité qu’utilisent les tests ADN pour dire combien d’ADN deux personnes partagent. Plus il y a de centimorgans, plus le lien est proche. Un parent et son enfant partagent environ 3 500 cM, des cousins germains environ 870 cM en moyenne, avec un grand écart.",
      fact: "L’unité porte le nom du généticien américain Thomas Hunt Morgan, prix Nobel en 1933.",
      term: "Centimorgan",
    },
    cousin2: {
      also: "Cousin 2. Grades",
      definition:
        "Les cousins issus de germains partagent des arrière-grands-parents ; leurs parents sont cousins germains. En droit allemand, ils sont parents au sixième degré.",
      fact: "Si chaque famille a deux enfants, vous avez sur le papier 4 cousins germains et 16 cousins issus de germains.",
      term: "Cousin issu de germains",
    },
    cousinOnceRemoved: {
      also: "à la mode de Bretagne, Neffe 2. Grades, Onkel 2. Grades",
      definition:
        "L’enfant de votre cousin germain est votre neveu ou votre nièce au 2e degré, et le cousin germain de votre père ou de votre mère est votre oncle ou votre tante au 2e degré. On dit aussi « à la mode de Bretagne ». L’allemand appelle aussi l’enfant un neveu ou une nièce du deuxième degré, Neffe 2. Grades.",
      term: "Neveu et oncle au 2e degré",
    },
    dnaTest: {
      also: "ADN autosomal, ADN-Y, ADNmt",
      definition:
        "Un test ADN compare votre ADN à celui d’autres personnes testées et propose des parents. L’ADN autosomal vient des deux parents et trouve des parents sur environ cinq générations. L’ADN-Y passe de père en fils le long de la lignée masculine ; l’ADN mitochondrial (ADNmt) passe d’une mère à tous ses enfants.",
      term: "Test ADN",
    },
    faecher: {
      also: "roue, éventail généalogique",
      definition:
        "Un éventail montre les ancêtres d’une personne en demi-cercle, la personne au centre et les générations plus anciennes vers l’extérieur. Vous voyez d’un coup d’œil quelles lignées remontent loin et où sont les lacunes.",
      inUrahn: "« Éventail » est l’une des vues de l’arbre généalogique.",
      term: "Éventail",
    },
    familienstammbuch: {
      also: "Stammbuch, livret de famille",
      definition:
        "Le Familienstammbuch est un classeur dans lequel un couple allemand garde les actes de sa famille : mariage, naissances et baptêmes des enfants, décès. Beaucoup de couples en recevaient un du bureau d’état civil à leur mariage. C’est souvent la première chose à chercher à la maison.",
      term: "Familienstammbuch",
    },
    fanClub: {
      also: "méthode FAN, recherche par grappes",
      definition:
        "FAN signifie friends, associates and neighbours, les amis, les relations et les voisins. La méthode remonte à la généalogiste américaine Elizabeth Shown Mills. Quand un ancêtre ne mène nulle part, cherchez les personnes autour de lui, qui ont souvent déménagé avec lui, ont été parrains ou témoins de ses actes.",
      example:
        "Au baptême de Johann Gottlieb Lindner en 1758, le meunier Georg Heinrich Richter était témoin ; son moulin se trouvait en face de la forge. En 1785, Johann Gottlieb a épousé sa fille. Et où Walter Lindner est tombé à Verdun en 1916, la famille ne le sait que par une lettre de son ami Alfred Kunze.",
      inUrahn:
        "L’« Entourage » d’une personne montre ses amis, voisins, collègues, parrains, marraines et témoins.",
      term: "FAN club",
    },
    gedcom: {
      also: "fichier .ged, fichier GEDCOM",
      definition:
        "GEDCOM est le format de fichier qu’utilisent les logiciels de généalogie pour échanger des arbres. Les fichiers se terminent par .ged et sont du texte brut. Les versions en usage sont la 5.5.1 de 1999 et la 7.0 de 2021.",
      inUrahn: "Urahn lit GEDCOM 5.5.1 et 7.0 et écrit les deux versions.",
      fact: "La première version est sortie en 1984, publiée par l’Église de Jésus-Christ des saints des derniers jours, qui gère encore aujourd’hui FamilySearch.",
      term: "GEDCOM",
    },
    gedzip: {
      also: ".gdz",
      definition:
        "GEDZIP est une archive ZIP qui contient un fichier GEDCOM 7 avec les images et les documents auxquels il renvoie. L’extension est .gdz. Un arbre et ses photos restent ensemble dans un seul fichier.",
      inUrahn: "Urahn lit et écrit les fichiers GEDZIP.",
      term: "GEDZIP",
    },
    geburtsname: {
      also: "nom de jeune fille, née, geb.",
      definition:
        "Le nom de naissance est le nom de famille avec lequel une femme est née. Les documents allemands l’écrivent après « geb. », abréviation de « geboren », née. Cherchez les femmes dans les documents anciens sous leur nom de naissance, car les registres paroissiaux les mentionnent souvent ainsi.",
      example:
        "Après son mariage, la mère de Sabine s’appelle Renate Wolf, née Brandt.",
      inUrahn:
        "Une personne peut avoir plusieurs noms, chacun avec son type, comme nom de naissance ou nom d’épouse.",
      term: "Nom de naissance",
    },
    genanntName: {
      also: "genannt, Hofname, Vulgoname",
      definition:
        "Un nom de ferme est un second nom, en général celui d’une ferme. En Westphalie et en Basse-Saxe, un homme qui épousait l’héritière d’une ferme en prenait souvent le nom, comme dans « Schulte genannt Brinkmann ». En Bavière et en Autriche, on parle de Vulgoname ou de nom de maison.",
      term: "Nom de ferme",
    },
    grossonkel: {
      also: "grand-tante, Großonkel",
      definition:
        "Votre grand-oncle est un frère de l’un de vos grands-parents, votre grand-tante une sœur. Vous partagez des arrière-grands-parents et êtes parents au quatrième degré. Pour la recherche, ils sont souvent une chance : grands-oncles et grands-tantes ont gardé des photos, des lettres et des souvenirs des arrière-grands-parents perdus depuis longtemps dans votre propre lignée. Et leurs descendants sont les parents qui apparaissent comme cousins issus de germains dans un test ADN.",
      example:
        "Gertrud Elsa Brandt est la sœur du grand-père de Sabine, donc sa grand-tante, et aussi sa marraine.",
      term: "Grand-oncle",
    },
    halbgeschwister: {
      also: "demi-frère, demi-sœur",
      definition:
        "Les demi-frères et demi-sœurs ont un seul parent en commun. Il y en avait autrefois dans presque chaque famille, parce que beaucoup de mères mouraient en couches et que le veuf se remariait vite, souvent en quelques mois. Pour la recherche, cela veut dire vérifier pour chaque enfant quelle épouse était sa mère. Si vous fondez deux mariages en un seul, vous rattachez des enfants à la mauvaise mère, et toute son ascendance avec. Un test ADN peut aider : des demi-frères et sœurs partagent environ un quart de leur ADN, des frères et sœurs germains environ la moitié.",
      example:
        "La première épouse de Carl August Lindner, Louise Bertha, est morte de fièvre puerpérale en 1851. Son fils Hermann Otto et Paul Richard, issu du second mariage avec Clara Therese Neumann, sont demi-frères. Un cas plus récent : Sabine Wolf et Stefan Peschel ont la même mère et des pères différents.",
      inUrahn:
        "La parenté appelle les demi-frères et demi-sœurs par ce nom et les distingue des quasi-frères et quasi-sœurs.",
      term: "Demi-frère, demi-sœur",
    },
    kalender: {
      also: "calendrier julien, ancien style, nouveau style",
      definition:
        "Le calendrier grégorien a remplacé le calendrier julien dans les pays catholiques en 1582, dans les régions protestantes d’Allemagne en 1700 et en Grande-Bretagne et dans ses colonies en 1752. Pendant cette période, les deux calendriers ont 10 à 11 jours d’écart. Certains scribes écrivaient les deux dates, comme dans « 3/13 février ».",
      inUrahn:
        "Urahn reprend les dates juliennes des fichiers GEDCOM et les place au bon endroit dans le temps.",
      fact: "À Rome, le jeudi 4 octobre 1582 a été suivi du vendredi 15 octobre. Dix jours n’ont tout simplement pas existé.",
      term: "Calendrier grégorien",
    },
    kekule: {
      also: "numéro de Kekulé, numéro Sosa-Stradonitz",
      definition:
        "Un numéro Sosa donne à chaque ancêtre une place fixe. La personne de départ porte le 1 ; si une personne a le numéro n, son père a 2n et sa mère 2n + 1. Les pères ont donc des numéros pairs et les mères des numéros impairs.",
      example:
        "Ida Marie Hoffmann porte le numéro 27 dans l’ascendance de Sabine. 27 divisé par 2 donne 13, et le numéro 13 est sa fille Elsa Marie Lindner.",
      inUrahn:
        "« Ascendance » et « Éventail » montrent le numéro de chaque personne. Quelqu’un qui apparaît plusieurs fois est montré avec tous ses numéros.",
      fact: "Stephan Kekulé von Stradonitz était le fils du chimiste August Kekulé, qui a décrit le cycle du benzène.",
      term: "Numéro Sosa",
    },
    kirchenbuch: {
      also: "registre paroissial, Kirchenbuch, Matrikel",
      definition:
        "Dans le registre paroissial (Kirchenbuch), le curé ou le pasteur notait les baptêmes, mariages et sépultures de la paroisse. Avant l’état civil, qui a commencé en Allemagne entre 1874 et 1876, les registres paroissiaux sont la principale source de la généalogie allemande. Beaucoup ne commencent qu’après la guerre de Trente Ans, parce que les plus anciens ont brûlé ou ont été perdus.",
      fact: "Le concile de Trente a rendu obligatoires les registres de baptêmes et de mariages pour les paroisses catholiques en 1563. En Angleterre, Thomas Cromwell avait déjà exigé un registre dans chaque paroisse en 1538.",
      term: "Registre paroissial",
    },
    kurrent: {
      also: "écriture allemande, Kurrentschrift",
      definition:
        "Le Kurrent est l’écriture manuscrite allemande dans laquelle la plupart des registres paroissiaux, des actes et des lettres ont été écrits du XVIe siècle jusqu’en 1941. Beaucoup de lettres ne ressemblent pas à celles d’aujourd’hui ; le e, par exemple, ressemble à un n. On l’apprend le plus facilement avec un tableau de l’alphabet et des noms que l’on connaît déjà.",
      fact: "Le nom vient du latin « currere », courir, parce que la plume quitte à peine le papier.",
      term: "Kurrent",
    },
    latein: {
      also: "natus, baptizatus, copulati, obiit",
      definition:
        "Les registres paroissiaux catholiques sont souvent tenus en latin, avec toujours les mêmes mots. natus ou nata veut dire né ou née, baptizatus baptisé, copulati mariés, obiit ou denatus décédé, sepultus inhumé. patrini sont les parrains et marraines, testes les témoins.",
      fact: "Les mois sont souvent écrits avec un chiffre et une terminaison : 7bris est septembre, 8bris octobre, 9bris novembre et Xbris décembre, d’après les nombres latins.",
      term: "Le latin des registres paroissiaux",
    },
    mannesstamm: {
      also: "ligne agnatique, Mannesstamm",
      definition:
        "La lignée paternelle va du fils au père, puis au père de celui-ci, par les hommes qui ont transmis le nom de famille. Les agnats sont les parents le long de cette lignée. L’ADN-Y suit le même chemin. Dans beaucoup d’arbres, c’est la lignée la plus longue, parce que le nom y est attaché. Cela ne la rend pas plus importante que la lignée des mères, seulement plus facile à trouver.",
      term: "Lignée paternelle",
    },
    mutterlinie: {
      also: "ligne utérine, lignée matrilinéaire, Mutterlinie",
      definition:
        "La lignée maternelle va de la fille à la mère, puis à la mère de celle-ci, et ainsi de suite. Elle est aussi ancienne que la lignée paternelle, mais dans la plupart des arbres elle est beaucoup plus courte : les femmes changeaient de nom au mariage, et les documents ne les nomment souvent que comme « épouse de … ». Longtemps, la généalogie a donc surtout suivi les pères. Les mères ont transmis tout autant, et l’ADN mitochondrial, elles le transmettent entièrement seules.",
      example:
        "La lignée maternelle de Sabine Wolf passe par Renate Brandt et Ilse Winkler jusqu’à Hedwig Lorenz, née en 1886. Qui était la mère de Hedwig reste ouvert. La lignée paternelle des Lindner, dans la même famille d’exemple, remonte sept générations, jusqu’en 1702.",
      fact: "L’ancien droit allemand nommait les deux côtés : les Schwertmagen étaient les parents par les hommes, les Spindelmagen ou Spillmagen les parents par les femmes. L’anglais dit encore spear side et distaff side, le côté de la lance et le côté de la quenouille.",
      inUrahn:
        "Dans l’ascendance, chaque mère a sa propre place à côté du père, et chaque femme peut porter son nom de naissance. Elle reste trouvable sous n’importe quel nom qu’elle a porté plus tard.",
      term: "Lignée maternelle",
    },
    nachfahrentafel: {
      also: "arbre de descendance, Nachfahrentafel",
      definition:
        "Un tableau de descendance part d’un couple et montre tous ses enfants, petits-enfants et arrière-petits-enfants, y compris les enfants des filles. C’est le sens inverse d’un tableau d’ascendance.",
      term: "Tableau de descendance",
    },
    nachkommen: {
      also: "descendance",
      definition:
        "Vos descendants sont toutes les personnes qui descendent de vous : enfants, petits-enfants, arrière-petits-enfants et au-delà.",
      inUrahn:
        "La vue « Arbre » montre ensemble les ancêtres et les descendants d’une personne.",
      term: "Descendant",
    },
    namensvariante: {
      also: "variante orthographique",
      definition:
        "Jusqu’au XIXe siècle, chaque scribe écrivait un nom comme il l’entendait. Le même homme s’appelle Meyer, Meier, Mayr ou Mair selon les documents. Cherchez toujours toutes les graphies qui se prononcent de la même façon.",
      example:
        "Johann Christoph Lindner apparaît dans un acte sous la forme « Hans Christoff Lindtner ».",
      inUrahn:
        "La recherche trouve les noms d’après leur prononciation, si bien que « Meier » trouve « Mayr ».",
      term: "Variante de nom",
    },
    ortsfamilienbuch: {
      also: "livre des familles d’un village, Ortssippenbuch",
      definition:
        "Un Ortsfamilienbuch range par famille les registres paroissiaux d’une paroisse : chaque couple avec ses enfants, ses dates et des renvois vers les parents et les enfants. Les plus anciens s’appellent Ortssippenbuch, un nom des années 1930, quand ces livres devaient aussi servir la recherche raciale nazie. Aujourd’hui, on dit Ortsfamilienbuch. Beaucoup sont imprimés, et beaucoup sont gratuits en ligne chez CompGen, l’association généalogique allemande.",
      term: "Ortsfamilienbuch",
    },
    passagierliste: {
      also: "manifeste de navire, liste d’émigrants",
      definition:
        "Les listes de passagers nomment les personnes à bord d’un navire, souvent avec l’âge, le métier et la ville d’origine. Les listes de Hambourg de 1850 à 1934 sont conservées ; la plupart des listes de Brême sont perdues. Les émigrants partis de Brême se trouvent souvent dans les listes d’arrivée des États-Unis.",
      term: "Liste de passagers",
    },
    pate: {
      also: "parrain, marraine, Pate",
      definition:
        "Le parrain et la marraine représentent l’enfant au baptême, et le registre paroissial les nomme. C’étaient souvent des parents, des voisins ou des amis des parents, et l’enfant recevait souvent le prénom de l’un d’eux. C’est pourquoi il vaut la peine de suivre les parrains et marraines comme des parents.",
      example:
        "Au baptême de Johann Gottlieb Lindner en 1758, Carl Friedrich et Anna Dorothea Lindner étaient parrain et marraine.",
      inUrahn:
        "Les parrains et marraines figurent sous le baptême et dans l’« Entourage » de la personne.",
      fact: "Le vieux mot allemand « Gevatter » veut dire co-père, d’après le latin « compater ».",
      term: "Parrain et marraine",
    },
    patronym: {
      also: "nom patronymique",
      definition:
        "Au sens strict, un patronyme est un nom formé sur le prénom du père, comme Jansen pour le fils de Jan. En Scandinavie, en Frise orientale et dans le Schleswig, le nom changeait ainsi à chaque génération jusque tard dans le XIXe siècle, quand des noms de famille fixes sont devenus obligatoires par la loi.",
      fact: "En Islande, l’usage existe toujours, et la fille de Jón s’appelle Jónsdóttir, son fils Jónsson.",
      term: "Patronyme",
    },
    personenstandsregister: {
      also: "registres d’état civil, Standesamt",
      definition:
        "Les bureaux d’état civil allemands enregistrent naissances, mariages et décès depuis 1874 en Prusse et depuis 1876 dans tout l’Empire allemand. Au bout de 110 ans (naissances), 80 ans (mariages) et 30 ans (décès), les registres vont aux archives. Les actes sont délivrés à la personne, à ses ascendants et à ses descendants.",
      example:
        "L’acte de naissance de Kurt Wolf, du bureau d’état civil Breslau III, 1907, est arrivé en 2009 en copie des Archives d’État de Wrocław.",
      fact: "La France a introduit l’état civil dès 1792, l’Angleterre et le pays de Galles en 1837. À l’ouest du Rhin, sous domination française, les registres allemands commencent donc en 1798.",
      term: "État civil allemand",
    },
    primaerquelle: {
      also: "source originale, source secondaire",
      definition:
        "Une source primaire a été établie au moment d’un événement, par quelqu’un qui était présent ou l’a enregistré officiellement, comme un acte de baptême. Une source secondaire reprend une autre source, comme un Ortsfamilienbuch ou un arbre en ligne. À strictement parler, ce sont deux questions : avez-vous l’original ou une copie ? Et celui qui a donné l’information la tenait-il de première main ? Un acte de sépulture est un original, mais l’âge qu’il donne est souvent un ouï-dire.",
      inUrahn:
        "Urahn pose les deux questions séparément, et vous pouvez laisser l’une ou l’autre ouverte : « Qu’avez-vous ? » et « Qui le savait ? ».",
      term: "Source primaire",
    },
    proband: {
      also: "Proband, personne principale",
      definition:
        "Le de cujus est la personne dont part un tableau d’ascendance, le numéro 1. C’est en général le chercheur ou un enfant de la famille.",
      example:
        "Sabine Wolf est la personne principale de la famille d’exemple.",
      inUrahn:
        "L’arbre généalogique s’ouvre sur la personne principale, et la parenté est calculée à partir d’elle. N’importe qui peut devenir la personne principale.",
      fact: "Le mot allemand « Proband » vient du latin « probandus », celui qu’il faut examiner.",
      term: "De cujus",
    },
    proofStandard: {
      also: "GPS",
      definition:
        "Le Genealogical Proof Standard est la référence que le Board for Certification of Genealogists fixe pour une généalogie soigneuse. Il a cinq parties : une recherche raisonnablement exhaustive, des citations complètes et exactes, l’analyse et la mise en relation des preuves, la résolution des preuves contradictoires, et une conclusion écrite et bien argumentée. Une conclusion qui remplit les cinq est considérée comme prouvée.",
      example:
        "L’acte de baptême de Johann Gottlieb Lindner nomme sa naissance, son baptême et ses parents. Selon le standard, il est cité pour les trois.",
      fact: "Le Board for Certification of Genealogists certifie des personnes qui travaillent selon le standard. Il ne certifie pas de logiciels.",
      inUrahn:
        "Urahn est construit selon le standard et ne l’exige jamais. Le filtre « Sans citations » de la liste des personnes montre ce qui n’a pas encore de source, et deux dates de naissance différentes venues d’un fichier GEDCOM sont gardées toutes les deux.",
      term: "Genealogical Proof Standard",
    },
    quelle: {
      also: "Quelle",
      definition:
        "Une source est tout ce dont vient un fait : un registre paroissial, un acte, une lettre, une pierre tombale, une conversation avec votre grand-mère. Notez où chaque source est conservée, pour que vous ou d’autres puissiez la retrouver.",
      inUrahn:
        "Les sources ont leur propre liste. Chacune indique son dépôt et ses citations.",
      term: "Source",
    },
    rufname: {
      also: "Rufname",
      definition:
        "Le prénom usuel est le prénom sous lequel une personne était réellement appelée. Avec plusieurs prénoms, ce n’était souvent pas le premier ; Johann Gottlob se faisait appeler Gottlob. Les actes allemands du XXe siècle le soulignent souvent.",
      inUrahn:
        "Quand un prénom usuel est saisi, l’arbre généalogique l’utilise comme nom court.",
      term: "Prénom usuel",
    },
    schwaegerschaft: {
      also: "alliance, parenté par alliance",
      definition:
        "Vous êtes allié aux parents de votre conjoint et aux conjoints de vos parents. Beaux-frères et belles-sœurs, beaux-parents et enfants du conjoint sont des alliés, pas des parents par le sang. En droit allemand, le lien subsiste après un divorce.",
      term: "Allié",
    },
    seitenlinie: {
      also: "ligne directe",
      definition:
        "Les parents en ligne directe descendent les uns des autres, comme le grand-père et le petit-enfant. Les parents en ligne collatérale descendent des mêmes ancêtres sans descendre les uns des autres : frères et sœurs, oncles, cousins.",
      example:
        "Gertrud Elsa Brandt, la sœur du grand-père de Sabine, appartient à la ligne collatérale de Sabine.",
      term: "Ligne collatérale",
    },
    stammbaum: {
      also: "Stammbaum",
      definition:
        "On appelle arbre généalogique tout dessin d’une famille. Au sens strict, un arbre généalogique montre les descendants et pousse vers le bas, avec le couple le plus ancien comme tronc. Le schéma des ancêtres est un tableau d’ascendance.",
      inUrahn:
        "La vue « Arbre » montre une personne avec ses ancêtres, ses conjoints et ses descendants ; « Éventail » et « Ascendance » ne montrent que les ancêtres.",
      fact: "L’image remonte à l’arbre de Jessé du Moyen Âge, qui montre les ancêtres de Jésus sous forme d’arbre.",
      term: "Arbre généalogique",
    },
    stammtafel: {
      also: "tableau de la lignée masculine",
      definition:
        "Une Stammtafel montre les descendants d’un homme qui portent son nom de famille, par les fils seulement. Les enfants des filles n’y figurent pas ; ils sont dans le tableau de descendance. Les filles en sortent à cause du nom, pas parce qu’elles seraient moins parentes. Elles sont aussi proches de leurs enfants que les fils des leurs.",
      term: "Stammtafel",
    },
    stiefeltern: {
      also: "beau-père, belle-mère, quasi-frère, quasi-sœur",
      definition:
        "Les beaux-parents, au sens de la famille recomposée, sont les conjoints de vos parents qui ne sont pas eux-mêmes vos parents. Les quasi-frères et quasi-sœurs n’ont aucun parent commun ; leurs parents sont mariés ensemble. On les rencontre sans cesse en recherche, parce qu’on se remariait très souvent. Un enfant grandissait alors chez son beau-père, prenait parfois son nom et figure dans son foyer dans les recensements et les annuaires. Si vous prenez le foyer pour la famille, vous cherchez le père biologique au mauvais endroit.",
      example:
        "Jürgen Peschel a épousé Renate, la mère de Sabine, en 1975, et il est le beau-père de Sabine.",
      inUrahn:
        "La parenté connaît beaux-parents, enfants du conjoint et quasi-frères et sœurs sans qu’il faille les saisir à part.",
      term: "Beaux-parents",
    },
    suetterlin: {
      also: "Sütterlinschrift",
      definition:
        "Le Sütterlin est une écriture scolaire que Ludwig Sütterlin a conçue pour la Prusse en 1911, une forme simplifiée du Kurrent. Les écoles prussiennes l’ont enseignée à partir de 1915, et le régime nazi l’a abolie par décret en 1941. Dans la langue courante, on appelle souvent Sütterlin toute ancienne écriture manuscrite allemande.",
      fact: "Ludwig Sütterlin était graphiste à Berlin. Il a aussi dessiné l’affiche de l’Exposition industrielle de Berlin de 1896.",
      term: "Sütterlin",
    },
    taufe: {
      also: "Taufe",
      definition:
        "Jusqu’au XIXe siècle, les enfants étaient en général baptisés quelques jours après la naissance, et le registre paroissial ne donne souvent que la date du baptême. Naissance et baptême sont deux événements avec leurs propres dates. Si seul le baptême est connu, la naissance a eu lieu peu avant.",
      example:
        "Johann Gottlieb Lindner est né le 12 mars 1758 et a été baptisé deux jours plus tard.",
      term: "Baptême",
    },
    toterPunkt: {
      also: "mur, blocage",
      definition:
        "Une impasse généalogique est un ancêtre au-delà duquel vous ne pouvez pas remonter, parce qu’aucune source ne nomme ses parents. Les variantes de nom, les paroisses voisines, les parrains et les témoins ou un test ADN aident souvent.",
      example:
        "La lignée Lindner s’arrête à Johann Christoph Lindner, né vers 1702. Ses parents sont inconnus.",
      term: "Impasse généalogique",
    },
    transkription: {
      also: "Abschrift",
      definition:
        "Une transcription est la copie lettre par lettre d’un texte ancien en écriture moderne. Elle garde les graphies et les abréviations ; une traduction ou un résumé vient à part.",
      example:
        "La transcription de la lettre d’Alfred Kunze commence par « Liebe Frau Lindner, schweren Herzens muss ich Ihnen schreiben … ».",
      inUrahn: "Une citation peut contenir la transcription de son acte.",
      term: "Transcription",
    },
    trauzeuge: {
      also: "Trauzeuge",
      definition:
        "Les témoins de mariage confirment un mariage et sont nommés dans le registre paroissial ou l’acte de mariage. C’étaient souvent des parents ou des voisins, parfois avec leur métier et leur domicile.",
      example:
        "Au mariage de Johann Gottlieb Lindner en 1785, Carl Friedrich Lindner était témoin pour le marié, avec le voisin Johann Samuel Krause, dont on ne connaît que le nom.",
      inUrahn:
        "Les témoins figurent sous le mariage, même quand seul leur nom est connu.",
      term: "Témoin de mariage",
    },
    unehelich: {
      also: "né hors mariage, légitimation, unehelich",
      definition:
        "Un enfant illégitime est né de parents qui n’étaient pas mariés. Les registres paroissiaux allemands le marquent « unehelich », « illeg. » ou « spurius », souvent sans nommer le père. Si les parents se mariaient plus tard, l’enfant était légitimé et prenait souvent le nom du père.",
      term: "Naissance illégitime",
    },
    unsicheresDatum: {
      also: "abt., bef., aft., circa",
      definition:
        "Souvent, une date n’est connue qu’approximativement : vers 1702, avant 1768, entre 1740 et 1742. Une date approximative vaut mieux que pas de date du tout, tant qu’on la reconnaît comme approximative. GEDCOM écrit ABT, BEF, AFT et BET … AND.",
      example:
        "Johann Christoph Lindner est né vers 1702 et mort avant le 3 mai 1768.",
      inUrahn:
        "Toute date peut être « vers », « avant », « après », « entre » ou estimée, et elle est quand même classée au bon endroit.",
      term: "Date approximative",
    },
    urahn: {
      also: "Urahne",
      definition:
        "Urahn est le mot allemand pour un ancêtre d’il y a très longtemps, dans certaines régions pour un arrière-grand-père. Le préfixe Ur- signifie origine, comme dans Urgroßvater, arrière-grand-père.",
      fact: "Le logiciel Urahn tient son nom de ce mot.",
      term: "Urahn",
    },
    verwandtschaftsgrad: {
      also: "degré de consanguinité",
      definition:
        "En droit allemand, le degré de parenté est le nombre de naissances qui relient deux personnes. Parents et enfants sont parents au premier degré, frères et sœurs au deuxième, cousins germains au quatrième.",
      inUrahn:
        "« Parenté » donne le terme, le chemin et le degré pour deux personnes quelconques.",
      fact: "En droit allemand, les parents en ligne directe et les frères et sœurs ne peuvent pas se marier entre eux ; les cousins germains le peuvent.",
      term: "Degré de parenté",
    },
    volkszaehlung: {
      also: "Volkszählung",
      definition:
        "Un recensement enregistrait chaque personne d’un foyer avec son âge, son métier et son lieu de naissance. En Allemagne, la plupart des listes nominatives ont été détruites ; celles du Mecklembourg-Schwerin de 1819, 1867, 1890 et 1900 sont conservées. Les recensements des États-Unis depuis 1790 sont conservés presque en entier et sont une source majeure pour les émigrants.",
      example:
        "Emilie Auguste Lindner a émigré à New York par Hambourg en 1848 et figure dans le recensement américain de 1850.",
      fact: "Le recensement américain de 1890 a été presque entièrement perdu dans un incendie en 1921.",
      term: "Recensement",
    },
    vorfahren: {
      also: "aïeul, Ahnen",
      definition:
        "Vos ancêtres sont les personnes dont vous descendez : parents, grands-parents, arrière-grands-parents et au-delà. Leur nombre double à chaque génération jusqu’à ce que l’implexe le ralentisse. Dix générations en arrière, il y a déjà jusqu’à 1 024 personnes, autant de femmes que d’hommes. Aucun arbre ne les retrouve toutes, et une grande partie de la généalogie consiste donc à choisir quelle piste suivre.",
      inUrahn:
        "« Éventail » et « Ascendance » montrent les ancêtres d’une personne.",
      term: "Ancêtre",
    },
  },
  title: "Les termes de la généalogie de A à Z",
  tryIt: {
    link: "Ouvrir Urahn dans votre navigateur",
    text: "La famille Lindner, avec tous les exemples de cette page, se charge dans Urahn en un clic.",
  },
};
