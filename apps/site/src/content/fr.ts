import { glossaryFr } from "./glossary-fr";
import type { SiteText } from "./types";

export const fr: SiteText = {
  byline: {
    about:
      "Je m’appelle Manuel Dugué. Je développe des logiciels depuis plus de vingt ans, aujourd’hui comme product engineer à Dresde, souvent pour des instituts de recherche. Urahn est mon projet personnel, et je le garde aussi simple que possible. Les données restent chez les personnes à qui elles appartiennent. Il manque quelque chose ici, ou une information n’est plus à jour ? Écrivez-moi.",
    by: "Par",
    home: "manuel.fyi",
    mail: "Envoyer un e-mail",
    published: "Publié le",
    title: "À propos de moi",
  },
  channels: {
    bluesky: "Urahn sur Bluesky",
    instagram: "Urahn sur Instagram",
    label: "Suivre Urahn",
    x: "Urahn sur X",
    youtube: "Urahn sur YouTube",
  },
  support: "Offrez-nous un café",
  comparisons: {
    items: {
      compareLocal: {
        choose: {
          items: [
            {
              text: "Urahn fonctionne dans le navigateur et ne demande aucun compte.",
              title: "Commencer sans rien installer",
            },
            {
              text: "Gramps sur votre propre ordinateur, webtrees sur votre propre serveur.",
              title: "Logiciel libre",
            },
            {
              text: "Ahnenblatt.",
              title: "Sous Windows, avec des tableaux à imprimer",
            },
            {
              text: "MacFamilyTree.",
              title: "Appareils Apple uniquement, synchronisés par iCloud",
            },
            {
              text: "RootsMagic.",
              title: "Avec des suggestions d’Ancestry et de FamilySearch",
            },
            {
              text: "webtrees.",
              title: "En ligne, à plusieurs dans la famille",
            },
          ],
          title: "Quel logiciel pour qui ?",
        },
        columns: ["Fonctionne sur", "Prix", "Où l’arbre est conservé"],
        description:
          "Six logiciels de généalogie sans cloud, qui gardent vos données sur votre ordinateur : Urahn, Ahnenblatt, Gramps, MacFamilyTree, RootsMagic et webtrees, avec prix et systèmes en décembre 2026.",
        hero: {
          alt: "La page Accueil d’un projet dans Urahn avec 34 personnes, 14 familles, 11 lieux, 6 sources et 73 médias, et Sabine Wolf comme personne principale.",
          caption:
            "La page Accueil de la famille d’exemple dans Urahn. En bas à gauche, Urahn indique où le projet est conservé, ici uniquement dans ce navigateur.",
          shot: "overview",
        },
        intro:
          "Ces six logiciels de généalogie sans cloud gardent votre arbre sur votre ordinateur ou votre serveur. Deux d’entre eux sont des logiciels libres, l’un ne fonctionne que sous Windows et un autre uniquement sur Mac.",
        method: {
          paragraphs: [
            "Les prix et les systèmes viennent des sites des éditeurs, en décembre 2026.",
            "Urahn est mon propre logiciel, il vient donc en premier. Les autres suivent par ordre alphabétique.",
            "Les six lisent et écrivent le GEDCOM. Vous pouvez donc changer de logiciel plus tard et emporter vos données.",
          ],
          title: "Comment ce comparatif a été fait",
        },
        nav: "Logiciels sans cloud",
        overview: "Les six logiciels en un coup d’œil",
        programs: [
          {
            facts: [
              "macOS, Windows, navigateur",
              "Gratuit pendant la bêta",
              "Dans un dossier sur votre disque ou dans le stockage du navigateur",
            ],
            good: "Commencer sans installation ni compte, passer du Mac à Windows et au navigateur, ou travailler avec GEDCOM 7.",
            limit:
              "Urahn est en bêta. L’arbre s’imprime en affiche, les rapports imprimés n’existent pas encore, et Urahn ne fait pas de recherche dans les archives en ligne.",
            name: "Urahn",
            summary:
              "Urahn est le logiciel auquel appartient ce site. Il ne demande aucun compte et fonctionne sur Mac, sous Windows et dans le navigateur.",
            url: "https://urahn.app/fr/",
          },
          {
            facts: [
              "Windows",
              "Version 2.99 gratuite, version complète 59 €",
              "Dans un fichier sur votre ordinateur",
            ],
            good: "Les utilisateurs de Windows qui veulent imprimer des tableaux et des listes. L’éditeur et l’interface sont allemands.",
            limit:
              "Ahnenblatt ne fonctionne que sous Windows. La version gratuite 2.99 est une ancienne version avec moins de fonctions.",
            name: "Ahnenblatt",
            summary:
              "Ahnenblatt est un logiciel Windows venu d’Allemagne, utilisé par beaucoup de chercheurs germanophones.",
            url: "https://www.ahnenblatt.de/",
          },
          {
            facts: [
              "Linux, Windows, macOS",
              "Gratuit, open source",
              "Dans une base de données sur votre ordinateur",
            ],
            good: "Celles et ceux qui font des recherches approfondies et ont besoin de nombreux rapports et analyses.",
            limit:
              "Gramps fait énormément de choses, il faut donc du temps pour l’apprendre.",
            name: "Gramps",
            summary:
              "Gramps est un logiciel de généalogie gratuit, développé par des bénévoles.",
            url: "https://gramps-project.org/",
          },
          {
            facts: [
              "macOS",
              "69,99 $ US",
              "Sur le Mac, synchronisé par iCloud si vous le souhaitez",
            ],
            good: "Les personnes qui n’utilisent que des appareils Apple, aiment travailler avec des tableaux et veulent garder leurs appareils synchronisés par iCloud.",
            limit:
              "MacFamilyTree n’existe que pour les appareils Apple, et la synchronisation demande un compte iCloud.",
            name: "MacFamilyTree",
            summary:
              "MacFamilyTree est un logiciel pour Mac avec de nombreux tableaux et rapports.",
            url: "https://www.syniumsoftware.com/macfamilytree",
          },
          {
            facts: [
              "Windows, macOS",
              "Essentials gratuit, version complète 39,95 $ US sans abonnement",
              "Dans un fichier sur votre ordinateur",
            ],
            good: "Celles et ceux qui travaillent sur leur propre ordinateur et veulent des suggestions d’Ancestry et de FamilySearch.",
            limit:
              "Pour ces suggestions, il vous faut un compte chez Ancestry ou FamilySearch.",
            name: "RootsMagic",
            summary:
              "RootsMagic est un logiciel américain pour Windows et Mac qui fonctionne avec Ancestry et FamilySearch.",
            url: "https://rootsmagic.com/",
          },
          {
            facts: [
              "Votre propre serveur web",
              "Gratuit, open source",
              "Dans une base de données sur votre propre serveur",
            ],
            good: "Les familles et les associations qui travaillent ensemble sur un même arbre et gèrent leur propre serveur.",
            limit:
              "webtrees demande un serveur web avec PHP et MySQL, et quelqu’un qui le tient à jour.",
            name: "webtrees",
            summary:
              "webtrees est un logiciel libre qui tourne sur votre propre serveur web et s’utilise dans le navigateur.",
            url: "https://webtrees.net/",
          },
        ],
        related: {
          link: "Ancestry, MyHeritage et d’autres sites de généalogie en ligne comparés",
          text: "Vous vous demandez si un site de généalogie en ligne vous conviendrait mieux ?",
        },
        title: "Logiciels de généalogie sans cloud, le comparatif",
      },
      compareOnline: {
        choose: {
          items: [
            {
              text: "Ancestry.",
              title: "Beaucoup d’archives allemandes",
            },
            {
              text: "FamilySearch et WikiTree. Les deux tiennent un seul arbre commun à tout le monde.",
              title: "Gratuit, sans abonnement",
            },
            {
              text: "MyHeritage, gratuit jusqu’à 250 personnes.",
              title: "Un petit arbre pour essayer",
            },
            {
              text: "Geneanet l’héberge gratuitement, quelle que soit sa taille.",
              title: "Un grand arbre personnel sans frais",
            },
            {
              text: "Ancestry et MyHeritage en vendent un tous les deux.",
              title: "Avec un test ADN",
            },
          ],
          title: "Quel site pour qui ?",
        },
        columns: ["Coût", "Propriétaire", "Arbre en GEDCOM"],
        description:
          "Comparatif des sites de généalogie en ligne Ancestry, MyHeritage, FamilySearch, Geneanet et WikiTree : ce qu’ils coûtent, à qui ils appartiennent et si vous pouvez emporter votre arbre en fichier GEDCOM. En décembre 2026.",
        hero: {
          alt: "Liste des personnes avec dates, parents et conjoints, et au-dessus des filtres comme « Sans citations » et « Sans parents ».",
          caption:
            "La liste des personnes de la famille d’exemple dans Urahn. Un arbre venu d’Ancestry ou de MyHeritage s’y ouvre en fichier GEDCOM.",
          shot: "persons",
        },
        intro:
          "Sur un site de généalogie en ligne, votre arbre se trouve sur les serveurs de l’entreprise, et vous cherchez directement dans ses archives et dans les arbres des autres. Les cinq sites de ce comparatif diffèrent par leur prix, leur propriétaire et la possibilité de récupérer votre arbre.",
        method: {
          paragraphs: [
            "Les prix et les offres viennent des sites eux-mêmes, les propriétaires de Wikipédia, en décembre 2026. Les prix sont ceux affichés en Allemagne, en euros, et les offres de bienvenue changent souvent.",
            "Les sites sont classés par ordre alphabétique. Urahn n’est pas un site en ligne, il ne figure donc pas dans la liste. Je développe Urahn, je ne suis donc pas neutre.",
            "Si vous gardez votre arbre en ligne, téléchargez-le de temps en temps en fichier GEDCOM. Vous aurez ainsi une copie sur votre propre ordinateur.",
          ],
          title: "Comment ce comparatif a été fait",
        },
        nav: "Sites de généalogie en ligne",
        overview: "Les cinq sites en un coup d’œil",
        programs: [
          {
            facts: [
              "À partir de 9,99 € par mois (Allemagne Premium), essai de 14 jours",
              "Ancestry, Lehi (États-Unis), propriété du fonds d’investissement Blackstone",
              "Oui, sans les photos ni les documents",
            ],
            good: "Chercher dans beaucoup d’archives, allemandes comprises, et payer un abonnement pour cela.",
            limit:
              "La recherche dans les archives demande un abonnement. Un export GEDCOM laisse de côté les photos et les documents.",
            name: "Ancestry",
            summary:
              "Ancestry est un site américain avec plus de 30 milliards de documents, dont plus de 700 millions en allemand, selon ses propres chiffres.",
            url: "https://www.ancestry.com/",
          },
          {
            facts: [
              "Gratuit, compte obligatoire",
              "Organisation à but non lucratif, rattachée à l’Église de Jésus-Christ des saints des derniers jours, Salt Lake City (États-Unis)",
              "Pas directement, seulement par les logiciels d’autres entreprises",
            ],
            good: "Celles et ceux qui veulent chercher gratuitement et acceptent un arbre commun.",
            limit:
              "Tout le monde modifie l’arbre commun, y compris ce que vous avez saisi. Les personnes vivantes ne sont visibles que pour celui ou celle qui les a ajoutées.",
            name: "FamilySearch",
            summary:
              "FamilySearch est un site gratuit de l’Église de Jésus-Christ des saints des derniers jours, avec un seul arbre pour tout le monde.",
            url: "https://www.familysearch.org/",
          },
          {
            facts: [
              "Gratuit, Premium à partir de 4,13 € par mois",
              "Geneanet, Paris, propriété d’Ancestry depuis 2021",
              "Oui, même sans Premium",
            ],
            good: "Un grand arbre qui doit être en ligne sans frais, surtout avec des ancêtres en France.",
            limit:
              "Les photos et documents privés sont limités à 1 Go sans Premium et à 10 Go avec.",
            name: "Geneanet",
            summary:
              "Geneanet est un site parisien où l’on publie son arbre généalogique. Ancestry en est propriétaire depuis 2021.",
            url: "https://en.geneanet.org/",
          },
          {
            facts: [
              "Gratuit jusqu’à 250 personnes, abonnements à partir de 99 € par an, à partir de 59 € la première année",
              "MyHeritage, Or Yehuda (Israël), propriété du fonds d’investissement Francisco Partners",
              "Oui, avec des liens vers les photos, envoyé par e-mail",
            ],
            good: "Un petit arbre pour commencer, peut-être avec un test ADN.",
            limit:
              "Au-delà de 250 personnes, et pour chercher dans les archives, il faut un abonnement. La deuxième année coûte nettement plus cher que la première.",
            name: "MyHeritage",
            summary:
              "MyHeritage est un site israélien avec plus de 43 milliards de documents et son propre test ADN. Geni lui appartient aussi.",
            url: "https://www.myheritage.com/",
          },
          {
            facts: [
              "Gratuit, sans abonnement",
              "WikiTree (États-Unis), financé par la publicité",
              "Oui",
            ],
            good: "Celles et ceux qui veulent faire des recherches gratuitement avec d’autres.",
            limit:
              "Ce que vous saisissez entre dans l’arbre commun auquel tout le monde travaille. Les pages publiques affichent de la publicité.",
            name: "WikiTree",
            summary:
              "WikiTree est un arbre commun du monde entier, tenu par des bénévoles à la manière d’un wiki.",
            url: "https://www.wikitree.com/",
          },
        ],
        related: {
          link: "Logiciels de généalogie sans cloud, le comparatif",
          text: "Vous préférez garder votre arbre sur votre propre ordinateur ?",
        },
        title:
          "Ancestry, MyHeritage et d’autres sites de généalogie en ligne comparés",
      },
    },
    labels: {
      good: "Convient pour",
      limit: "Bon à savoir",
      program: "Nom",
      site: "Site web",
    },
  },
  download: {
    allReleases: "Toutes les versions et modifications",
    browser: {
      link: "Ouvrir Urahn dans le navigateur",
      text: "Urahn fonctionne aussi dans le navigateur, sur ordinateur et sur téléphone. Vous n’installez rien, et vos données restent dans ce navigateur, sur votre appareil.",
      title: "Vous préférez essayer d’abord ?",
    },
    guides: {
      mac: {
        button: "Télécharger pour macOS",
        requirement: "Pour les Mac avec puce Apple et avec processeur Intel",
        steps: [
          "Ouvrez le fichier téléchargé et faites glisser Urahn dans le dossier Applications.",
          "Lancez Urahn. macOS indique qu’il n’a pas pu vérifier l’app. Fermez le message avec « OK ».",
          "Ouvrez Réglages Système, allez dans « Confidentialité et sécurité » et cliquez plus bas sur « Ouvrir quand même » à côté d’Urahn.",
          "Jusqu’à macOS 14, il existe un chemin plus court : clic droit sur Urahn, puis « Ouvrir ».",
        ],
        stepsTitle: "Lancer Urahn pour la première fois",
      },
      windows: {
        button: "Obtenir sur le Microsoft Store",
        installer: "Ou télécharger le programme d’installation sans le Store",
        requirement: "Pour Windows 10 et 11 (64 bits)",
        steps: [
          "Le bouton ouvre Urahn dans le Microsoft Store. Installez Urahn depuis cette page.",
          "Vous trouverez ensuite Urahn dans le menu Démarrer. Windows installe les nouvelles versions via le Store.",
          "Avec le programme d’installation hors du Store, Windows affiche « Windows a protégé votre ordinateur ». Cliquez sur « Informations complémentaires », puis sur « Exécuter quand même ».",
        ],
        stepsTitle: "Installer Urahn",
      },
    },
    intro:
      "Urahn est en bêta. Vous pouvez travailler avec, mais des choses changent encore. Enregistrez donc votre arbre dans un fichier de temps en temps.",
    title: "Télécharger Urahn",
    unsigned:
      "La bêta pour Mac n’est pas encore signée auprès d’Apple, macOS demande donc une confirmation au premier lancement. Les étapes figurent sous le téléchargement. Dans le Microsoft Store, Microsoft a vérifié et signé Urahn.",
  },
  explainers: {
    ahnentafel: {
      description:
        "La numérotation Sosa-Stradonitz donne à chaque ancêtre d’une personne un numéro fixe, le numéro Sosa. Comment fonctionnent les numéros, d’où ils viennent et ce qu’est l’implexe.",
      hero: {
        alt: "L’ascendance de Sabine Wolf dans Urahn, d’elle jusqu’à ses arrière-arrière-grands-parents. Chaque case porte un numéro : Sabine 1, son père Dieter Wolf 2, sa mère Renate Brandt 3, les parents de Renate 6 et 7.",
        caption:
          "L’ascendance de la famille d’exemple dans Urahn. Le petit chiffre à droite de chaque case est le numéro Sosa.",
        shot: "pedigree",
      },
      lead: "La numérotation Sosa-Stradonitz classe les ancêtres d’une personne : parents, grands-parents, arrière-grands-parents et au-delà. Chaque ancêtre reçoit un numéro fixe qui dit où il se trouve dans la liste. En allemand, cette liste s’appelle Ahnentafel.",
      related: {
        link: "Qu’est-ce qu’un cousin issu de germains ?",
        page: "kinshipTerms",
        text: "Comment appeler grands-oncles, cousins issus de germains et neveux au 2e degré, c’est expliqué dans",
      },
      sections: [
        {
          paragraphs: [
            "La personne dont la liste montre les ancêtres porte le numéro 1. Si une personne a le numéro n, son père a le numéro 2n et sa mère le numéro 2n + 1.",
            "Les pères ont donc des numéros pairs et les mères des numéros impairs, sauf le numéro 1. Les parents du numéro 6 sont 12 et 13, ceux du numéro 13 sont 26 et 27.",
          ],
          table: {
            caption: "Les numéros des six premières générations",
            head: ["Génération", "Qui", "Numéros"],
            rows: [
              ["1", "La personne", "1"],
              ["2", "Parents", "2 et 3"],
              ["3", "Grands-parents", "4 à 7"],
              ["4", "Arrière-grands-parents", "8 à 15"],
              ["5", "Arrière-arrière-grands-parents", "16 à 31"],
              ["6", "3× arrière-grands-parents", "32 à 63"],
            ],
          },
          title: "Comment fonctionne la numérotation Sosa ?",
        },
        {
          paragraphs: [
            "Chaque génération commence à une puissance de deux : 1, 2, 4, 8, 16, 32. Le numéro 27 se situe entre 16 et 31, il appartient donc à la cinquième génération, celle des arrière-arrière-grands-parents.",
            "Divisez un numéro par deux en laissant tomber le reste, et vous obtenez l’enfant. Dans l’ascendance ci-dessus, le numéro 27 est Ida Marie Hoffmann. La moitié de 27, arrondie vers le bas, fait 13, et le numéro 13 est sa fille Elsa Marie Lindner.",
          ],
          title: "Comment trouver la génération et l’enfant d’un numéro ?",
        },
        {
          paragraphs: [
            "Stephan Kekulé von Stradonitz a utilisé cette numérotation dans son « Ahnentafel-Atlas » de 1898 et l’a fait connaître largement. Il s’appuyait sur les travaux antérieurs de Michael Eytzinger et de Jerónimo de Sosa, d’où le nom de système Sosa-Stradonitz.",
          ],
          title: "D’où vient la numérotation ?",
        },
        {
          paragraphs: [
            "Une ascendance part d’une personne et remonte vers ses ancêtres. Un tableau de descendance va dans l’autre sens, d’un couple vers tous ses enfants, petits-enfants et arrière-petits-enfants. Dans la langue courante, on parle d’arbre généalogique pour les deux.",
            "Dans Urahn, la vue « Arbre » montre ensemble les ancêtres et les descendants d’une personne. « Éventail » et « Ascendance » ne montrent que les ancêtres.",
          ],
          title: "Ascendance ou arbre généalogique ?",
        },
        {
          paragraphs: [
            "Le nombre de places double à chaque génération. Dix générations en arrière, il y en a 1 024. Il y a moins de personnes que de places, parce que des parents se sont mariés entre eux. La même personne figure alors plusieurs fois dans la liste, et c’est ce qu’on appelle l’implexe.",
            "Dans la famille d’exemple d’Urahn, Johann Gottlieb Lindner et Maria Rosina Richter se marient en 1785. Tous deux sont petits-enfants de Johann Christoph et Anna Rosina Lindner, qui apparaissent donc deux fois dans l’ascendance de chaque descendant du couple.",
          ],
          title: "Qu’est-ce que l’implexe ?",
        },
      ],
      title: "Qu’est-ce que la numérotation Sosa-Stradonitz ?",
      tryIt: {
        link: "Ouvrir Urahn dans votre navigateur",
        text: "Urahn affiche l’ascendance avec ces numéros pour chaque personne de votre arbre.",
      },
    },
    kinshipTerms: {
      description:
        "Les cousins issus de germains partagent des arrière-grands-parents. Les degrés de parenté en tableau, des frères et sœurs aux cousins au 3e degré, et ce que veut dire neveu ou oncle au 2e degré.",
      hero: {
        alt: "Le calculateur de parenté d’Urahn avec Sabine Wolf comme personne A et Gertrud Elsa Brandt comme personne B. Il indique « Gertrud Elsa Brandt est la grand-tante de Sabine Wolf », avec le chemin par leurs arrière-grands-parents communs et le degré de parenté 4.",
        caption:
          "Gertrud Elsa Brandt est la sœur du grand-père de Sabine, donc sa grand-tante, parente au quatrième degré.",
        shot: "kinship",
      },
      lead: "Deux cousins issus de germains ont les mêmes arrière-grands-parents, et leur degré de parenté est le sixième ; leurs parents sont cousins germains. L’enfant de votre cousin germain est votre neveu au 2e degré, et le cousin germain de votre père ou de votre mère est votre oncle au 2e degré.",
      related: {
        link: "Qu’est-ce que la numérotation Sosa-Stradonitz ?",
        page: "ahnentafel",
        text: "Comment on numérote les ancêtres d’une ascendance est expliqué dans",
      },
      sections: [
        {
          paragraphs: [
            "Comptez les générations de chaque personne jusqu’à l’ancêtre commun le plus proche. Deux générations de chaque côté jusqu’aux grands-parents communs font des cousins germains, trois jusqu’aux arrière-grands-parents des cousins issus de germains, quatre des cousins au 3e degré.",
            "Si les deux comptes diffèrent, celle des deux personnes qui est plus près de l’ancêtre commun est l’oncle ou la tante, l’autre le neveu ou la nièce. Le petit-enfant de votre cousin germain se trouve quatre générations sous vos grands-parents communs, vous deux générations ; il est votre petit-neveu au 2e degré.",
          ],
          title: "Comment trouver le bon terme pour un cousin ?",
        },
        {
          paragraphs: [
            "En ligne directe, quand l’une des personnes descend de l’autre, le degré est le nombre de générations qui les séparent.",
          ],
          table: {
            caption: "Degrés de parenté en ligne directe",
            head: ["Lien", "Degré"],
            rows: [
              ["Père, mère, fils, fille", "1"],
              ["Grands-parents, petits-enfants", "2"],
              ["Arrière-grands-parents, arrière-petits-enfants", "3"],
              [
                "Arrière-arrière-grands-parents, arrière-arrière-petits-enfants",
                "4",
              ],
            ],
          },
          title: "Ligne directe",
        },
        {
          paragraphs: [
            "Le degré de parenté est le nombre de naissances entre deux personnes, en remontant jusqu’à l’ancêtre commun puis en redescendant. C’est ainsi que compte le droit civil, le droit allemand compris (§ 1589 BGB). Les cousins germains sont parents au quatrième degré.",
          ],
          table: {
            caption: "Cousins et autres parents, avec leurs ancêtres communs",
            head: ["Lien", "Ancêtres communs", "Degré"],
            rows: [
              ["Frère, sœur", "Parents", "2"],
              ["Oncle, tante", "Grands-parents", "3"],
              ["Neveu, nièce", "Parents", "3"],
              ["Cousin germain, cousine germaine", "Grands-parents", "4"],
              ["Grand-oncle, grand-tante", "Arrière-grands-parents", "4"],
              ["Petit-neveu, petite-nièce", "Parents", "4"],
              [
                "Neveu, nièce au 2e degré (enfant de votre cousin germain)",
                "Grands-parents",
                "5",
              ],
              [
                "Oncle, tante au 2e degré (cousin germain de votre père ou de votre mère)",
                "Arrière-grands-parents",
                "5",
              ],
              [
                "Cousin issu de germains, cousine issue de germains",
                "Arrière-grands-parents",
                "6",
              ],
              [
                "Neveu, nièce au 3e degré (enfant de votre cousin issu de germains)",
                "Arrière-grands-parents",
                "7",
              ],
              [
                "Cousin, cousine au 3e degré",
                "Arrière-arrière-grands-parents",
                "8",
              ],
            ],
          },
          title: "Tableau des cousins",
        },
        {
          paragraphs: [
            "Un cousin issu de germains est un Cousin 2. Grades, dans certaines régions un Großcousin. Un neveu au 2e degré est un Neffe 2. Grades, un oncle au 2e degré un Onkel 2. Grades.",
            "Le chiffre du nom allemand n’est pas le degré de parenté, et il en va de même pour le « 2e degré » en français. Les cousins issus de germains sont parents au sixième degré.",
          ],
          title: "Comment les appelle-t-on dans les documents allemands ?",
        },
        {
          paragraphs: [
            "L’enfant de votre cousin germain est votre neveu ou votre nièce au 2e degré. Vos enfants et les enfants de votre cousin germain sont cousins issus de germains.",
          ],
          title: "Qu’est pour moi l’enfant de mon cousin germain ?",
        },
        {
          paragraphs: [
            "Pas par le sang. Les parents de votre conjoint sont vos alliés. Le droit allemand appelle ce lien Schwägerschaft et lui donne ses propres degrés (§ 1590 BGB), si bien que le frère de votre conjoint est votre allié au deuxième degré.",
          ],
          title: "Mon beau-frère est-il un parent ?",
        },
        {
          paragraphs: [
            "Le calculateur de parenté d’Urahn trouve le chemin entre deux personnes de votre arbre. Il nomme le lien dans les deux sens, les ancêtres communs et le degré de parenté. Quand deux personnes sont apparentées de plusieurs façons, il montre chaque chemin.",
          ],
          title: "Le calcul dans Urahn",
        },
      ],
      title:
        "Qu’est-ce qu’un cousin issu de germains, et comment compter les degrés de parenté ?",
      tryIt: {
        link: "Ouvrir Urahn dans votre navigateur",
        text: "Le calculateur de parenté fait partie de l’app web et ne demande aucun compte.",
      },
    },
    viewGedcom: {
      description:
        "Une visionneuse GEDCOM en ligne : Urahn affiche un fichier .ged dans votre navigateur sous forme d’arbre, d’éventail et d’ascendance. Sans compte, et le fichier n’est pas envoyé.",
      hero: {
        alt: "Urahn montre l’arbre de la famille d’exemple : quatre générations en arbre, et à côté la personne sélectionnée avec ses parents et ses images.",
        caption:
          "Un fichier GEDCOM de la famille d’exemple Lindner, affiché en arbre dans l’app web.",
        shot: "tree",
      },
      lead: "Avec la visionneuse GEDCOM en ligne d’Urahn, vous regardez un fichier GEDCOM dans votre navigateur, et rien n’est envoyé. Urahn lit le fichier .ged sur votre appareil et montre la famille en arbre, en éventail et en ascendance.",
      related: {
        link: "Comment ouvrir un fichier GEDCOM",
        page: "openGedcom",
        text: "Chaque étape de l’import, avec des images, se trouve dans le guide",
      },
      sections: [
        {
          paragraphs: [
            "Allez sur app.urahn.app, cliquez sur « Apporter votre arbre » quand Urahn vous accueille et choisissez le fichier. Après l’import, Urahn indique ce que contenait le fichier, par exemple le nombre de personnes, de familles et de sources.",
            "Urahn lit GEDCOM 5.5.1 et 7.0 ainsi que les archives GEDZIP (.gdz), qui contiennent aussi les images.",
          ],
          title: "Comment ouvrir le fichier ?",
        },
        {
          paragraphs: [
            "Non. L’app web lit le fichier dans le navigateur et enregistre votre arbre sur votre appareil, dans le stockage du navigateur. Il n’y a pas de compte, et votre arbre ne va sur aucun serveur.",
            "Ce stockage appartient à un navigateur sur un appareil. Si vous effacez les données de site du navigateur, le projet est supprimé aussi. Urahn ne modifie pas le fichier .ged lui-même.",
          ],
          title: "Le fichier est-il envoyé ?",
        },
        {
          figure: {
            alt: "Éventail avec cinq générations d’ancêtres autour d’une personne.",
            caption:
              "L’éventail montre les ancêtres d’une personne, une génération par anneau.",
            shot: "fan",
          },
          paragraphs: [
            "L’arbre montre une personne avec ses parents, ses conjoints et ses enfants. Un clic met une autre personne au centre. L’éventail montre d’un coup d’œil où des ancêtres manquent encore.",
          ],
          title: "Arbre et éventail",
        },
        {
          figure: {
            alt: "L’ascendance de Sabine Wolf dans Urahn, d’elle jusqu’à ses arrière-arrière-grands-parents, chaque personne avec son numéro Sosa.",
            caption:
              "L’ascendance numérote les ancêtres selon le système Sosa.",
            shot: "pedigree",
          },
          paragraphs: [
            "L’ascendance liste les ancêtres d’une personne génération par génération, chacun avec son numéro Sosa. Vous choisissez au-dessus combien de générations elle montre.",
          ],
          title: "Ascendance",
        },
        {
          figure: {
            alt: "Profil d’une personne avec portrait, images, chronologie, parents et lieux.",
            caption:
              "Le profil montre tout ce que le fichier contient sur une personne.",
            shot: "person",
          },
          paragraphs: [
            "Pour chaque personne, le profil montre les événements de sa vie, ses parents, conjoints et enfants, ses images, ses lieux et les sources que cite le fichier. La recherche trouve aussi des mots dans les notes et les événements.",
          ],
          title: "Personnes et sources",
        },
        {
          paragraphs: [
            "Oui. Urahn est un logiciel de généalogie complet, pas une simple visionneuse. Vous pouvez ajouter des personnes, rattacher des sources et exporter à nouveau l’arbre en fichier GEDCOM.",
          ],
          title: "Puis-je aussi modifier l’arbre ?",
        },
      ],
      title: "Une visionneuse GEDCOM en ligne qui n’envoie pas le fichier",
      tryIt: {
        link: "Ouvrir Urahn dans votre navigateur",
        text: "L’app web fonctionne sans inscription.",
      },
    },
  },
  glossary: glossaryFr,
  facts: {
    items: [
      {
        text: "Apportez votre arbre depuis un autre logiciel et exportez-le à nouveau quand vous voulez. Urahn lit et écrit GEDCOM 5.5.1 et 7.0, avec les images en GEDZIP.",
        title: "Import et export GEDCOM",
      },
      {
        text: "Toutes les sources ne donnent pas le jour exact. Vous écrivez « vers 1740 » ou « avant 1788 », comme c’est noté, et Urahn trie la date correctement. Il connaît aussi le calendrier julien.",
        title: "« Vers 1740 » suffit",
      },
      {
        text: "Vous notez la source directement à côté de l’information, par exemple avec la page et l’acte du registre paroissial. Un clic montre ce qui n’a pas encore de citation. Urahn est construit selon le Genealogical Proof Standard, et rien de tout cela n’est obligatoire.",
        title: "D’où le savez-vous ?",
      },
      {
        text: "Choisissez deux personnes, et Urahn vous donne le nom de leur lien, par exemple « arrière-grand-tante ». Vous voyez aussi le chemin qui les relie.",
        title: "Quel est le lien entre ces deux personnes ?",
      },
      {
        text: "Les vérifications trouvent ce genre de contradictions et vous mènent tout de suite au bon endroit.",
        title: "Plus âgé que sa propre mère ?",
      },
      {
        text: "Photos, actes, sons et films se trouvent juste à côté de votre arbre. Découpez un portrait dans une photo de groupe, et voyez sur la carte où votre famille a vécu.",
        title: "Photos, actes, lieux",
      },
    ],
    title: "Ce qu’Urahn sait faire aussi",
  },
  faq: {
    contact: {
      subject: "Retour sur Urahn",
      text: "Dites-moi ce qui ne fonctionne pas, ce qui manque ou ce qui vous gêne. Décrivez brièvement ce que vous avez fait et ce qui s’est passé ensuite. Inutile d’envoyer de vraies données familiales.",
      title: "Un bug ? Ou une idée ?",
    },
    description:
      "Questions et réponses sur Urahn : où se trouve votre arbre généalogique, comment l’apporter et le reprendre, et ce que signifie la bêta.",
    groups: [
      {
        icon: "data",
        id: "data",
        items: [
          {
            parts: [
              {
                browser: "Dans le stockage de ce navigateur, sur cet appareil.",
                desktop:
                  "Dans un dossier que vous créez vous-même sur votre disque : une base de données SQLite et vos images en originaux. Vous le sauvegardez, le copiez et le déplacez comme n’importe quel autre dossier.",
                kind: "pair",
              },
            ],
            short: "Sur votre appareil. Il n’est envoyé nulle part.",
            title: "Où se trouve mon arbre généalogique ?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "À votre prochaine visite, vous reprenez là où vous vous étiez arrêté.",
              },
              {
                kind: "important",
                text: "Le stockage appartient au navigateur. Effacer ses données de site supprime aussi le projet, et quand la place devient très juste, un navigateur peut, dans de rares cas, faire du ménage de lui-même. Enregistrez donc votre projet de temps en temps en fichier de projet (.urahn).",
              },
              {
                kind: "text",
                text: "Pour des recherches sur de nombreuses années, l’app de bureau est le meilleur choix. Le projet y est un dossier sur votre disque.",
              },
            ],
            short:
              "Oui, même quand vous fermez l’onglet ou redémarrez l’appareil.",
            title: "Mon arbre reste-t-il enregistré dans le navigateur ?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn ne va chercher que deux choses sur le réseau : les images de la carte, que vous pouvez désactiver dans les paramètres, et, quand vous le demandez d’un clic, le type, la position et les autres noms d’un lieu. Le nom du lieu, avec les lieux dans lesquels il se trouve, part alors au service de recherche d’OpenStreetMap, et rien d’autre. Les liens sous « Chercher ailleurs » ouvrent dans votre navigateur une page de genealogy.net, GEDBAS, FamilySearch, du GOV, de Matricula ou d’OpenStreetMap quand vous cliquez dessus.",
              },
              {
                browser:
                  "Votre navigateur charge l’app web une fois depuis le serveur, comme n’importe quel site. Ensuite, elle fonctionne hors ligne.",
                desktop:
                  "Elle est installée sur votre ordinateur et fonctionne entièrement sans internet.",
                kind: "pair",
              },
              {
                kind: "text",
                text: "En cas de problème dans Urahn, l’app envoie un rapport d’erreur anonyme pour que je puisse corriger le défaut. Il indique l’endroit du programme, la version d’Urahn, votre navigateur et votre système d’exploitation, et rien de votre arbre généalogique. Vous pouvez aussi le désactiver dans les paramètres.",
              },
            ],
            short:
              "Non. Votre arbre généalogique ne quitte jamais votre appareil.",
            title: "Urahn envoie-t-il mes données sur internet ?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn n’envoie aucune information sur des personnes à un modèle d’IA ni à aucun autre service.",
              },
            ],
            short: "Non.",
            title: "Une IA lit-elle mes données ?",
          },
        ],
        title: "Vos données",
      },
      {
        icon: "exchange",
        id: "moving",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "Exportez votre arbre de votre logiciel actuel en fichier GEDCOM et ouvrez-le dans Urahn avec « Apporter votre arbre ».",
              },
            ],
            short:
              "Oui. Urahn lit GEDCOM 5.5.1 et 7.0, et GEDZIP avec les images.",
            title: "Puis-je apporter mon arbre depuis un autre logiciel ?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn écrit GEDCOM 5.5.1 et 7.0 ainsi que GEDZIP avec toutes les images. Vous pouvez aussi enregistrer le projet entier dans un fichier de projet (.urahn).",
              },
            ],
            short: "Oui, à tout moment.",
            title: "Puis-je récupérer mon arbre ?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "C’est ainsi que vous emportez un arbre du navigateur vers l’app de bureau, d’un Mac vers un PC Windows ou vers un téléphone.",
              },
              {
                kind: "note",
                text: "Il n’y a pas de synchronisation automatique entre les appareils.",
              },
            ],
            short:
              "Avec un fichier de projet (.urahn) que vous ouvrez sur l’autre appareil.",
            title: "Comment mettre mon projet sur un autre appareil ?",
          },
        ],
        title: "Import et export",
      },
      {
        icon: "basics",
        id: "gedcom",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "Le format est maintenu par FamilySearch. Les versions 5.5.1 et 7.0 sont les plus répandues ; Urahn lit et écrit les deux.",
              },
              {
                kind: "link",
                page: "openGedcom",
                text: "Guide pour ouvrir un fichier GEDCOM",
              },
            ],
            short:
              "Un fichier texte qui se termine par .ged et enregistre un arbre généalogique d’une manière que presque tous les logiciels de généalogie savent lire.",
            title: "Qu’est-ce qu’un fichier GEDCOM ?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Un GEDZIP (.gdz) réunit le fichier GEDCOM et les images dans une seule archive. Urahn lit et écrit GEDZIP, mais pas tous les logiciels.",
              },
            ],
            short:
              "Non. Il ne contient que des renvois vers les images, pas les images elles-mêmes.",
            title: "Un fichier GEDCOM contient-il les images ?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Chez Ancestry, les photos et les documents ne sont pas dans le fichier. MyHeritage y met des renvois vers les photos.",
              },
              {
                kind: "link",
                page: "ancestry",
                text: "Guide pour exporter depuis Ancestry",
              },
              {
                kind: "link",
                page: "myHeritage",
                text: "Guide pour exporter depuis MyHeritage",
              },
            ],
            short:
              "En fichier GEDCOM, que vous exportez dans les paramètres de votre arbre.",
            title:
              "Comment sortir mon arbre généalogique d’Ancestry ou de MyHeritage ?",
          },
          {
            parts: [
              {
                kind: "link",
                page: "compareLocal",
                text: "Six logiciels comparés",
              },
            ],
            short:
              "Tout logiciel que vous installez et qui garde votre arbre sur votre ordinateur, par exemple Urahn, Ahnenblatt, Gramps, MacFamilyTree et RootsMagic.",
            title: "Quel logiciel de généalogie fonctionne sans cloud ?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Des sites comme Ancestry et MyHeritage demandent un compte, et en général un abonnement pour chercher dans leurs archives. Pour noter, organiser et transmettre vos propres recherches, vous n’avez besoin ni de l’un ni de l’autre.",
              },
              {
                kind: "link",
                page: "compareOnline",
                text: "Les sites de généalogie en ligne comparés",
              },
            ],
            short:
              "Non. Un logiciel sur votre propre appareil garde un arbre généalogique sans compte et sans frais courants.",
            title:
              "Faut-il un compte ou un abonnement pour un arbre généalogique ?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn est construit selon le Genealogical Proof Standard, la référence que le Board for Certification of Genealogists fixe pour une recherche soigneuse. Il demande entre autres que chaque fait cite sa source, et que les preuves contradictoires soient gardées jusqu’à ce que quelqu’un tranche, avec ses raisons.",
              },
              {
                kind: "text",
                text: "Dans Urahn, vous ajoutez l’acte du registre paroissial ou l’acte d’état civil directement au fait que vous en tenez. Le filtre « Sans citations » de la liste des personnes montre ce qui manque encore. Quand vous exportez un fichier GEDCOM, les citations partent avec.",
              },
              {
                kind: "note",
                text: "Si vous voulez seulement saisir des noms et des dates, vous n’avez besoin de rien de tout cela. Urahn ne demande rien et n’affiche aucun avertissement.",
              },
            ],
            short:
              "Oui, si vous le souhaitez. Rien de tout cela n’est obligatoire.",
            title: "Urahn m’aide-t-il à bien citer mes sources ?",
          },
        ],
        title: "GEDCOM et autres logiciels",
      },
      {
        icon: "apps",
        id: "apps",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "Il n’y a rien à installer. Urahn existe aussi en app de bureau pour macOS (puce Apple et Intel) et pour Windows 10 et 11. L’interface est disponible en allemand, anglais, espagnol, français et portugais.",
              },
            ],
            short:
              "Sur tout appareil doté d’un navigateur récent : ordinateur, tablette et téléphone.",
            title: "Sur quels appareils Urahn fonctionne-t-il ?",
          },
          {
            parts: [
              {
                browser:
                  "Le projet se trouve dans le stockage du navigateur. C’est le moyen le plus rapide de découvrir Urahn, et cela fonctionne aussi sur un téléphone.",
                desktop:
                  "Le projet est un dossier sur votre disque. L’app se comporte comme un logiciel de votre système et gère de grandes collections d’images et de vidéos. Pour un travail sur la durée, c’est le meilleur choix.",
                kind: "pair",
              },
              {
                kind: "note",
                text: "Vous pouvez changer à tout moment. Enregistrez votre projet en fichier de projet (.urahn) et ouvrez-le dans l’autre app.",
              },
            ],
            short:
              "Les deux font la même chose. Elles diffèrent par l’endroit où votre projet est enregistré.",
            title: "Quelle différence entre l’app web et l’app de bureau ?",
          },
        ],
        title: "App web et app de bureau",
      },
      {
        icon: "beta",
        id: "beta",
        items: [
          {
            parts: [
              {
                kind: "important",
                text: "Pendant la bêta, sauvegardez votre projet régulièrement.",
              },
              {
                kind: "text",
                text: "Urahn vous signale quand une nouvelle version existe et l’installe sur un clic de votre part. Vos projets restent où ils sont. Seule la version 0.1.0 doit encore être remplacée à la main par la nouvelle.",
              },
            ],
            short:
              "Vous pouvez travailler avec Urahn, mais des choses changent encore, et il peut y avoir des bugs.",
            title: "Que signifie « bêta » ?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "macOS demande donc une confirmation au premier lancement. Les étapes se trouvent sur la page d’accueil, sous le téléchargement. Sous Windows, seul le programme d’installation hors du Store affiche un avertissement ; Urahn depuis le Microsoft Store est signé par Microsoft.",
              },
            ],
            short: "La bêta pour Mac n’est pas encore signée auprès d’Apple.",
            title:
              "Pourquoi macOS affiche-t-il un avertissement à l’installation ?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Restent gratuits les personnes, familles, lieux, sources et médias sans limite, toutes les vues de l’arbre, les fichiers GEDCOM et l’enregistrement du projet dans un fichier. Vous créez aussi gratuitement des affiches et des cartes, et vous les enregistrez ou les imprimez jusqu’au A4.",
              },
              {
                kind: "text",
                text: "Urahn Plus comprendrait sans doute les affiches à partir du A3, sur plusieurs feuilles ou pour un imprimeur, les affiches et cartes sans « urahn.app » et l’index des noms. Dans l’app, elles portent la mention « Plus ». Tant qu’Urahn est en bêta, elles sont gratuites aussi. Si Urahn Plus arrive, quand et à quel prix, ce n’est pas encore décidé.",
              },
              {
                kind: "note",
                text: "Ce que vous utilisez aujourd’hui sans la mention « Plus » reste gratuit, même si Urahn Plus arrive. Des nouveautés pourront en faire partie, mais rien de gratuit ne deviendra payant.",
              },
            ],
            short:
              "Urahn reste gratuit. Plus tard viendra sans doute Urahn Plus, pour les grandes affiches et quelques extras.",
            title: "Combien coûte Urahn ?",
          },
        ],
        title: "Bêta et prix",
      },
    ],
    intro: "Votre question n’y est pas ? Écrivez-moi.",
    labels: {
      browser: "Dans le navigateur",
      desktop: "App de bureau",
      important: "Important :",
      note: "Bon à savoir :",
      topics: "Thèmes",
    },
    title: "Questions et réponses",
  },
  guides: {
    description:
      "Guides de généalogie : logiciels et sites en ligne comparés, comment ouvrir un fichier GEDCOM, et comment exporter un arbre depuis Ancestry ou MyHeritage.",
    elsewhere: {
      faq: {
        link: "questions et réponses",
        text: "Où Urahn enregistre votre arbre généalogique et comment l’en sortir, c’est dans les",
      },
      glossary: {
        link: "glossaire",
        text: "Des mots comme de cujus, implexe et parrain sont expliqués dans le",
      },
    },
    intro:
      "Vous commencez votre arbre ou vous voulez changer de logiciel ? Voici des guides pas à pas et des comparatifs. Les boutons et les menus y portent les mêmes noms qu’à l’écran.",
    items: {
      ahnenblattMac: {
        description:
          "Ahnenblatt ne fonctionne que sous Windows. Comment emporter votre arbre sur Mac en fichier GEDCOM, avec les sources et les images, en cinq étapes.",
        hero: {
          alt: "L’ascendance de Sabine Wolf dans Urahn, d’elle jusqu’à ses arrière-arrière-grands-parents. Chaque case porte un numéro : Sabine 1, son père Dieter Wolf 2, sa mère Renate Brandt 3, les parents de Renate 6 et 7.",
          caption:
            "L’ascendance dans Urahn, ici avec la famille d’exemple. Après l’import, vous verrez votre propre arbre de la même façon.",
          shot: "pedigree",
        },
        lead: "Non. D’après son manuel, Ahnenblatt pour Mac n’existe pas, le logiciel ne fonctionne que sous Windows. Vous enregistrez votre arbre dans Ahnenblatt en fichier GEDCOM et vous l’ouvrez sur le Mac dans un autre logiciel, par exemple dans Urahn.",
        sections: [
          {
            paragraphs: [
              "D’après le manuel, Ahnenblatt enregistre toutes les données dans un fichier GEDCOM. Il réécrit au passage les dates dans la notation GEDCOM, ce qui peut transformer « ca. 1900 » en « um 1900 » (vers 1900).",
              "Ce que seul Ahnenblatt connaît, comme la personne de départ du navigateur, n’est pas dans le fichier.",
            ],
            title: "Ce que contient le fichier GEDCOM",
          },
          {
            paragraphs: [
              "Urahn lit GEDCOM 5.5.1 et 7.0 dans les jeux de caractères UTF-8, ANSI et ANSEL. Il connaît aussi les ajouts que les logiciels allemands écrivent selon l’addendum GEDCOM-L, comme les prénoms usuels, les parrains et marraines et les lieux avec un identifiant GOV.",
              "Ce qu’Urahn ne connaît pas, il le garde tel quel et le réécrit dans le fichier au prochain export.",
            ],
            title: "Ce qu’Urahn lit dans le fichier",
          },
          {
            paragraphs: [
              "« Speichern unter … » (Enregistrer sous) crée un nouveau fichier. Votre fichier Ahnenblatt (.ahn) reste inchangé, et vous pouvez continuer à utiliser Ahnenblatt sur l’ordinateur Windows.",
              "Urahn fonctionne aussi sous Windows, vous pouvez donc l’essayer à côté d’Ahnenblatt avant de changer.",
            ],
            title: "Puis-je continuer à utiliser Ahnenblatt ?",
          },
          {
            paragraphs: [
              "Les libellés sont les libellés allemands du manuel d’Ahnenblatt 4. Si quelque chose porte un autre nom chez vous, cherchez sous « Datei » (Fichier) l’enregistrement dans un autre format.",
              "Urahn n’a aucun lien avec Ahnenblatt.",
            ],
            title: "Bon à savoir",
          },
        ],
        steps: [
          {
            path: ["Datei", "Speichern unter …", "GEDCOM-Datei (*.ged)"],
            text: "Ouvrez votre fichier familial dans Ahnenblatt et cliquez sur « Datei » (Fichier), puis sur « Speichern unter … » (Enregistrer sous). Choisissez « GEDCOM-Datei (*.ged) » comme type de fichier et enregistrez.",
            title: "Enregistrer en fichier GEDCOM",
          },
          {
            text: "En enregistrant, Ahnenblatt peut créer un nouveau dossier de médias et y copier toutes les images et tous les fichiers. Si vous avez ajouté des images à des personnes, acceptez. Le fichier GEDCOM lui-même ne fait que renvoyer aux images.",
            title: "Emporter les images",
          },
          {
            text: "Copiez le fichier .ged et le dossier de médias sur le Mac, par exemple avec une clé USB.",
            title: "Copier sur le Mac",
          },
          {
            text: "Ouvrez app.urahn.app dans le navigateur ou lancez l’app de bureau pour Mac. Cliquez sur « Apporter votre arbre » dans l’écran d’accueil et choisissez le fichier .ged. Le rapport qui suit indique ce qu’Urahn a lu.",
            title: "Ouvrir dans Urahn",
          },
          {
            text: "Les images dont le fichier manque encore portent la mention « Fichier manquant » sous Médias dans Urahn. Faites-y glisser les fichiers du dossier de médias. Urahn les reconnaît à leur nom de fichier.",
            title: "Rattacher les images",
          },
        ],
        stepsTitle: "En cinq étapes",
        title: "Existe-t-il une version d’Ahnenblatt pour Mac ?",
      },
      ancestry: {
        description:
          "Comment exporter votre arbre généalogique depuis Ancestry en fichier GEDCOM : cinq étapes par Tree Settings, avec le chemin des clics. Ce que le fichier laisse de côté.",
        hero: {
          alt: "Les sources dans Urahn, classées par dépôt : trois registres paroissiaux de Lindenthal, un registre des naissances de Dresde, une Bible familiale et des listes de passagers de Hambourg.",
          caption:
            "Les citations de sources du fichier ont leur propre liste dans Urahn, classée par dépôt. Ce sont les sources de la famille d’exemple.",
          shot: "sources",
        },
        lead: "Ancestry vous permet d’exporter votre arbre généalogique en fichier GEDCOM. L’export se trouve dans Tree Settings ; les photos et les documents ne sont pas dans le fichier.",
        sections: [
          {
            paragraphs: [
              "Le fichier GEDCOM contient les personnes, les familles, les événements, les lieux et les citations de sources. D’après Ancestry, les photos, les documents et les autres médias n’y sont pas.",
              "Téléchargez une à une, depuis la page de chaque personne, les images qui comptent pour vous.",
            ],
            title: "Ce que contient le fichier et ce qui manque",
          },
          {
            paragraphs: [
              "Seul le propriétaire d’un arbre peut l’exporter. Qui le voit comme invité, contributeur ou éditeur ne trouvera pas l’export.",
              "Vous n’avez pas besoin d’un abonnement payant pour cela, vous pouvez donc encore télécharger le fichier après une résiliation, tant que votre compte existe.",
            ],
            title: "Qui peut exporter",
          },
          {
            paragraphs: [
              "Les libellés sont ceux de décembre 2026, dans l’interface anglaise. Si quelque chose porte un autre nom chez vous, cherchez l’export dans les paramètres de votre arbre.",
              "Urahn n’a aucun lien avec Ancestry.",
            ],
            title: "Bon à savoir",
          },
        ],
        steps: [
          {
            path: ["Trees", "Your tree"],
            text: "Connectez-vous à Ancestry, cliquez sur l’onglet « Trees » et sélectionnez l’arbre à exporter.",
            title: "Ouvrir l’arbre",
          },
          {
            path: ["More", "Tree Settings"],
            text: "Dans la barre d’outils à gauche, cliquez sur « More » (les trois points) et sélectionnez « Tree Settings ».",
            title: "Aller dans Tree Settings",
          },
          {
            path: ["Export tree", "Export"],
            text: "Sous « Manage your tree », cliquez sur « Export tree », puis sur « Export ».",
            title: "Lancer l’export",
          },
          {
            text: "Ancestry prépare le fichier. Pour un grand arbre, cela prend quelques minutes. Si rien ne s’est passé au bout de dix minutes, rechargez la page et cliquez de nouveau.",
            title: "Attendre le fichier",
          },
          {
            path: ["Download Your GEDCOM File"],
            text: "Cliquez sur « Download Your GEDCOM File ». Le fichier arrive en archive ZIP ; décompressez-la et vous obtenez un fichier qui se termine par .ged.",
            title: "Télécharger le fichier",
          },
        ],
        stepsTitle: "En cinq étapes",
        title: "Comment exporter mon arbre généalogique depuis Ancestry ?",
      },
      macFamilyTreeWindows: {
        description:
          "MacFamilyTree ne fonctionne que sur les appareils Apple. Comment emporter votre arbre sur un ordinateur Windows en fichier GEDCOM, avec les sources et les images, en cinq étapes.",
        hero: {
          alt: "Éventail avec cinq générations d’ancêtres autour d’une personne.",
          caption:
            "L’éventail dans Urahn, ici avec la famille d’exemple. Éventail, arbre et ascendance fonctionnent sur Mac, sous Windows et dans le navigateur.",
          shot: "fan",
        },
        lead: "Non. MacFamilyTree pour Windows n’existe pas, le logiciel n’est disponible que pour Mac, avec MobileFamilyTree pour iPhone et iPad. Pour passer à Windows, vous exportez votre arbre en fichier GEDCOM et vous l’ouvrez là-bas dans un autre logiciel, par exemple dans Urahn.",
        sections: [
          {
            paragraphs: [
              "Le fichier GEDCOM contient les personnes, les familles, les événements, les lieux, les sources et les notes. Il ne contient pas d’images, seulement des renvois vers elles. Si vous emportez les images, MacFamilyTree les place pendant l’export dans un dossier à part.",
              "GEDCOM n’a pas de place pour les graphiques et les livres enregistrés. Ils restent dans MacFamilyTree.",
            ],
            title: "Ce qui vient avec",
          },
          {
            paragraphs: [
              "Urahn lit GEDCOM 5.5.1 et 7.0 dans les jeux de caractères UTF-8, ANSI et ANSEL. Ce qu’Urahn ne connaît pas, il le garde tel quel et le réécrit dans le fichier au prochain export.",
              "Sous Windows, Urahn fonctionne en app de bureau pour Windows 10 et 11 ou dans le navigateur.",
            ],
            title: "Ce qu’Urahn lit dans le fichier",
          },
          {
            paragraphs: [
              "Urahn fonctionne sur Mac, sous Windows et dans le navigateur. Vous passez un projet d’un ordinateur à l’autre en fichier de projet (.urahn), par exemple du Mac de vos parents à votre propre portable Windows.",
            ],
            title: "Mac et Windows dans la même famille",
          },
          {
            paragraphs: [
              "Les étapes décrivent MacFamilyTree 11 avec l’interface anglaise. Si quelque chose porte un autre nom chez vous, cherchez l’export dans le menu « File ».",
              "Urahn n’a aucun lien avec Synium Software, l’éditeur de MacFamilyTree.",
            ],
            title: "Bon à savoir",
          },
        ],
        steps: [
          {
            text: "Ouvrez votre arbre dans MacFamilyTree et choisissez « File », « Export » et « GEDCOM ».",
            title: "Ouvrir l’export",
          },
          {
            text: "Dans la fenêtre d’export, choisissez toutes les personnes et UTF-8 comme format. Sous les médias, vous choisissez quels types de fichiers viennent avec. Pour un changement de logiciel, prenez-les tous.",
            title: "Choisir les réglages",
          },
          {
            text: "Cliquez sur « Start GEDCOM Export », choisissez un dossier et enregistrez le fichier. Copiez le fichier .ged et les images sur l’ordinateur Windows, par exemple avec une clé USB.",
            title: "Enregistrer et copier",
          },
          {
            text: "Ouvrez app.urahn.app dans le navigateur ou lancez l’app de bureau pour Windows. Cliquez sur « Apporter votre arbre » dans l’écran d’accueil et choisissez le fichier .ged. Le rapport qui suit indique ce qu’Urahn a lu.",
            title: "Ouvrir dans Urahn",
          },
          {
            text: "Les images dont le fichier manque encore portent la mention « Fichier manquant » sous Médias dans Urahn. Faites-y glisser les fichiers du dossier d’export. Urahn les reconnaît à leur nom de fichier.",
            title: "Rattacher les images",
          },
        ],
        stepsTitle: "En cinq étapes",
        title: "MacFamilyTree existe-t-il pour Windows ?",
      },
      myHeritage: {
        description:
          "Comment exporter votre arbre généalogique depuis MyHeritage en fichier GEDCOM : quatre étapes par « Manage Trees », avec le chemin des clics. Ce que deviennent les photos.",
        hero: {
          alt: "Les médias dans Urahn : des dessins d’une église et de villes, et des portraits peints du XVIIIe siècle.",
          caption:
            "Les photos que vous avez enregistrées depuis votre site familial peuvent être ajoutées de nouveau dans Urahn et reliées aux personnes qu’elles montrent. Ce sont les médias de la famille d’exemple.",
          shot: "media",
        },
        lead: "MyHeritage vous permet d’exporter votre arbre généalogique en fichier GEDCOM. Vous lancez l’export sous « Manage Trees », et le lien vers le fichier arrive par e-mail.",
        sections: [
          {
            paragraphs: [
              "Un fichier GEDCOM est un fichier texte et ne contient pas de photos. Si vous le souhaitez, le fichier de MyHeritage renvoie aux photos de votre site familial.",
              "Enregistrez les images elles-mêmes séparément tant que vous avez encore accès à votre site familial.",
            ],
            title: "Ce que deviennent les photos",
          },
          {
            paragraphs: [
              "Téléchargez le fichier avant de supprimer votre compte. Quand le compte disparaît, l’arbre disparaît avec lui.",
            ],
            title: "Avant de supprimer votre compte",
          },
          {
            paragraphs: [
              "Si vous travaillez avec Family Tree Builder, le logiciel de MyHeritage, exportez depuis le menu du logiciel, pas depuis le site.",
            ],
            title: "Family Tree Builder",
          },
          {
            paragraphs: [
              "Les libellés sont ceux de décembre 2026, dans l’interface anglaise. Si quelque chose porte un autre nom chez vous, cherchez l’export là où vos arbres sont gérés.",
              "Urahn n’a aucun lien avec MyHeritage.",
            ],
            title: "Bon à savoir",
          },
        ],
        steps: [
          {
            text: "Connectez-vous à votre site familial sur MyHeritage.",
            title: "Se connecter",
          },
          {
            path: ["Family tree", "Manage Trees"],
            text: "Passez la souris sur « Family tree » et cliquez sur « Manage Trees ».",
            title: "Manage Trees",
          },
          {
            path: ["Export to GEDCOM", "Begin the export"],
            text: "Cliquez sur « Export to GEDCOM » à côté du nom de l’arbre. Sur la page suivante, choisissez si le fichier doit renvoyer à vos photos, puis cliquez sur « Begin the export ».",
            title: "Lancer l’export",
          },
          {
            text: "MyHeritage vous envoie un e-mail avec un lien pour télécharger le fichier qui se termine par .ged.",
            title: "Télécharger le fichier",
          },
        ],
        stepsTitle: "En quatre étapes",
        title: "Comment exporter mon arbre généalogique depuis MyHeritage ?",
      },
      openGedcom: {
        description:
          "Comment ouvrir un fichier GEDCOM (.ged) : avec un logiciel de généalogie, par exemple Urahn, directement dans le navigateur, sans compte ni envoi du fichier.",
        hero: {
          alt: "L’accueil d’Urahn. L’une des trois façons de commencer est « Apporter votre arbre », pour un fichier GEDCOM d’Ancestry, de MyHeritage ou d’un autre logiciel.",
          caption:
            "L’accueil dans l’app web. L’import commence par « Apporter votre arbre ».",
          shot: "import",
        },
        lead: "Pour ouvrir un fichier GEDCOM (.ged), il vous faut un logiciel de généalogie. Dans Urahn, cela se fait directement dans le navigateur, sans rien installer et sans compte, et le fichier ne quitte pas votre appareil.",
        sections: [
          {
            paragraphs: [
              "Un fichier GEDCOM est un fichier texte qui enregistre un arbre généalogique d’une manière que presque tous les logiciels de généalogie savent lire. Son nom se termine par .ged.",
              "Les versions 5.5.1 et 7.0 sont les plus répandues. Urahn lit les deux.",
            ],
            title: "Qu’est-ce qu’un fichier GEDCOM ?",
          },
          {
            paragraphs: [
              "Un fichier GEDCOM ne contient pas d’images, seulement des renvois vers elles. Un GEDZIP (.gdz) réunit le fichier GEDCOM et les images dans une seule archive ; Urahn l’ouvre de la même façon.",
            ],
            title: "Et les images ?",
          },
          {
            paragraphs: [
              "Oui, puisque c’est un fichier texte. Vous verrez des lignes avec des codes comme INDI pour une personne ou BIRT pour une naissance, mais pas d’arbre généalogique.",
              "Pour le lire et le modifier, il vous faut un logiciel de généalogie.",
            ],
            title: "Puis-je ouvrir le fichier dans un éditeur de texte ?",
          },
          {
            paragraphs: [
              "Urahn lit le fichier sur votre appareil et ne l’envoie nulle part. C’est vrai pour l’app web comme pour l’app de bureau.",
            ],
            title: "Le fichier reste-t-il privé ?",
          },
        ],
        steps: [
          {
            text: "Ouvrez app.urahn.app dans votre navigateur ou lancez l’app de bureau. Vous n’avez pas besoin de compte.",
            title: "Ouvrir Urahn",
          },
          {
            text: "Quand Urahn vous accueille, cliquez sur « Apporter votre arbre » et choisissez le fichier. Dans un projet nouveau et vide, la page Accueil propose la même chose sous « Vous avez déjà un arbre dans un autre logiciel ? ». Cliquez-y sur « Choisir un fichier… » ou déposez-y le fichier. Une fois que vous avez des projets, cliquez en haut à gauche sur le nom de votre projet, puis sur « Ouvrir un fichier… ».",
            title: "Choisir le fichier",
          },
          {
            figure: {
              alt: "Le rapport « Importation terminée » : 34 personnes, 14 familles, 107 événements, 11 lieux, 6 sources, 11 citations, 2 dépôts, 3 notes, 0 média.",
              caption:
                "Le rapport après l’import d’un fichier GEDCOM de la famille d’exemple Lindner.",
              shot: "import-report",
            },
            text: "Urahn lit le fichier et indique ce qu’il a trouvé : personnes, familles, événements, lieux, sources. Les données que seul un autre logiciel connaît sont gardées telles quelles.",
            title: "Lire le rapport",
          },
          {
            text: "Fermez le rapport. Vous voyez alors votre arbre généalogique en arbre, en éventail ou en ascendance. Urahn ne modifie pas le fichier lui-même.",
            title: "Regarder l’arbre",
          },
        ],
        stepsTitle: "En quatre étapes",
        title: "Comment ouvrir un fichier GEDCOM ?",
      },
      startResearch: {
        description:
          "Comment rechercher des ancêtres allemands : ce qu’il faut noter d’abord, quels actes délivre un Standesamt allemand, et où se trouvent les registres paroissiaux d’avant 1874.",
        hero: {
          alt: "Un acte de baptême de 1758 du registre paroissial de Lindenthal, comme source dans Urahn avec page et numéro d’acte.",
          caption:
            "Chaque source a sa propre page dans Urahn. Voici un acte de baptême de la famille d’exemple.",
          shot: "source",
        },
        lead: "Rechercher des ancêtres allemands commence par ce que vous savez. Notez vos parents et grands-parents, réunissez les papiers de la famille, puis interrogez les bureaux d’état civil allemands, les archives et les portails de registres paroissiaux.",
        sections: [
          {
            paragraphs: [
              "L’état civil vous ramène aux années 1870, les registres paroissiaux souvent au XVIIe siècle. Beaucoup de registres paroissiaux ne commencent qu’après la guerre de Trente Ans (1618 à 1648), parce que les plus anciens ont été perdus.",
              "Les actes des registres paroissiaux sont le plus souvent écrits dans l’ancienne écriture allemande Kurrent, les actes catholiques souvent en latin.",
            ],
            title: "Jusqu’où puis-je remonter ?",
          },
          {
            paragraphs: [
              "Non. Des sites comme Ancestry et MyHeritage ont de grandes collections et des tests ADN, mais ils sont payants, et votre arbre se trouve alors sur leurs serveurs. Pour commencer, les papiers de la famille, les bureaux d’état civil, les archives et les portails de registres paroissiaux suffisent.",
            ],
            title: "Ai-je besoin d’un compte sur un site de généalogie ?",
          },
        ],
        steps: [
          {
            text: "Notez votre nom, votre date et votre lieu de naissance, puis la même chose pour vos parents et grands-parents. Notez d’où vient chaque information. Un souvenir est une piste ; seul un document est une preuve.",
            title: "Commencer par vous-même",
          },
          {
            text: "Les parents plus âgés connaissent des noms, des lieux et des métiers qu’aucun document ne contient. Demandez les lieux de naissance, les déménagements, les frères et sœurs de vos grands-parents, et les photos. Notez les réponses avec la date à laquelle vous avez posé la question.",
            title: "Interroger la famille",
          },
          {
            text: "Beaucoup de familles allemandes tenaient un Familienstammbuch, un livret de famille avec des actes ou des copies de l’état civil. De l’époque nazie, il reste souvent un Ahnenpass qui liste les ancêtres avec dates et lieux. Ses mentions ont été recopiées, vérifiez-les donc dans les registres. Les lettres, les faire-part de décès et les photos avec des noms au dos aident aussi.",
            title: "Chercher des papiers à la maison",
          },
          {
            text: "Les bureaux d’état civil (Standesämter) enregistrent les naissances, mariages et décès en Prusse depuis le 1er octobre 1874 et dans tout l’Empire allemand depuis le 1er janvier 1876. Vous vous adressez au bureau compétent pour le lieu où l’événement a eu lieu. La personne concernée, son conjoint, ses ascendants et ses descendants peuvent faire la demande ; toute autre personne doit justifier d’un intérêt légitime (§ 62 PStG).",
            title: "Demander des actes au Standesamt",
          },
          {
            text: "Un bureau d’état civil ne garde ses registres que pendant un délai fixé : naissances 110 ans, mariages 80 ans et décès 30 ans (§ 5 PStG). Il les propose ensuite aux archives publiques compétentes, en général les archives de la ville ou de l’arrondissement (§ 7 PStG). Pour une naissance en 1910, cherchez donc d’abord aux archives.",
            title: "Trouver les registres plus anciens aux archives",
          },
          {
            figure: {
              alt: "Les citations d’une source dans Urahn : page et numéro d’acte, date, l’acte transcrit et les événements qu’il prouve.",
              caption:
                "Un acte transcrit devient une citation dans Urahn, avec les événements qu’il prouve.",
              shot: "citations",
            },
            text: "Avant l’état civil, les curés et pasteurs inscrivaient baptêmes, mariages et sépultures dans les registres paroissiaux (Kirchenbücher). Les registres catholiques de nombreux diocèses d’Allemagne et d’Autriche se consultent gratuitement sur Matricula. Les registres protestants sont pour la plupart sur Archion, qui demande un pass. 30 jours coûtent 19,90 € (décembre 2026).",
            title: "Lire les registres paroissiaux d’avant 1874",
          },
          {
            figure: {
              alt: "Liste des personnes avec dates de vie, parents et conjoints, et au-dessus des filtres comme « Sans citations » et « Sans parents ».",
              caption:
                "Les filtres de la liste des personnes montrent à qui il manque encore des parents ou des citations.",
              shot: "persons",
            },
            text: "Saisissez chaque personne avec ses dates dans un logiciel de généalogie, et rattachez à chaque fait la source dont il vient. Dans Urahn, la liste des personnes montre à qui il manque encore des parents ou des citations.",
            title: "Tout garder au même endroit",
          },
        ],
        stepsTitle: "Les premiers pas",
        title: "Comment commencer à rechercher vos ancêtres allemands",
      },
    },
    next: {
      figure: {
        alt: "L’accueil d’Urahn. L’une des trois façons de commencer est « Apporter votre arbre », pour un fichier GEDCOM d’Ancestry, de MyHeritage ou d’un autre logiciel.",
        caption: "Dans Urahn, « Apporter votre arbre » lit le fichier.",
        shot: "import",
      },
      link: "Comment ouvrir un fichier GEDCOM ?",
      text: "Ce fichier s’ouvre dans n’importe quel logiciel de généalogie, par exemple dans Urahn, directement dans le navigateur.",
      title: "Et ensuite ?",
    },
    path: "Chemin des clics",
    shortWay: "Tous les clics en un coup d’œil",
    title: "Guides",
  },
  hero: {
    browser: "Ou essayez Urahn tout de suite dans le navigateur.",
    lead: "Avec Urahn, vos noms, vos photos et vos souvenirs de famille deviennent un arbre généalogique. Vous commencez tout simplement, sans mode d’emploi. Pas de compte, pas de cloud.",
    note: "La bêta est gratuite et fonctionne sous macOS et Windows.",
    shotAlt:
      "Urahn montre l’arbre de la famille d’exemple : quatre générations en arbre, et à côté la personne sélectionnée avec ses parents et ses images.",
    title: "Votre arbre généalogique. Et il reste chez vous.",
  },
  imprint: {
    description: "Mentions légales d’Urahn : éditeur, adresse et contact.",
    contact: "Contact",
    credits: {
      paragraphs: [
        "Les captures d’écran montrent une famille d’exemple inventée. Les portraits historiques qu’elles contiennent sont des œuvres du domaine public ou placées sous CC0, du Rijksmuseum d’Amsterdam, du Metropolitan Museum of Art et de la State Library of New South Wales. Ils ne représentent pas les personnes inventées auxquelles ils sont attribués. Toutes les autres images de la famille d’exemple sont des illustrations.",
        "Les polices Inter et Bricolage Grotesque sont sous licence SIL Open Font License 1.1. Le Kurrent du glossaire est composé en Wiegel Kurrent de Peter Wiegel (peter-wiegel.de), libre aussi pour un usage commercial.",
      ],
      title: "Crédits des images",
    },
    liability: {
      paragraphs: [
        "Le contenu de ces pages a été rédigé avec soin. Je ne peux pas garantir qu’il soit exact, complet et à jour.",
        "Ce site renvoie à des pages d’autres fournisseurs. Seuls leurs exploitants sont responsables du contenu qui s’y trouve. Au moment où les liens ont été posés, aucune infraction à la loi n’était visible.",
      ],
      title: "Responsabilité pour le contenu et les liens",
    },
    provider:
      "Informations selon le § 5 DDG (loi allemande sur les services numériques)",
    responsible:
      "Responsable du contenu selon le § 18 (2) MStV (traité inter-Länder allemand sur les médias)",
    title: "Mentions légales",
    vatId:
      "Numéro d’identification à la TVA selon le § 27 a de la loi allemande sur la TVA",
  },
  meta: {
    description:
      "Urahn est un logiciel de généalogie pour macOS, Windows et le navigateur. Vous commencez tout simplement, et votre arbre reste chez vous : sans compte, sans cloud. Ouvre les fichiers GEDCOM d’Ancestry, de MyHeritage et d’autres logiciels.",
    imageAlt:
      "L’icône d’Urahn, des anneaux de papier, à côté de la phrase « Votre arbre généalogique. Et il reste chez vous. »",
    locale: "fr_FR",
    title: "Logiciel de généalogie sans cloud",
  },
  notFound: {
    home: "Vers la page d’accueil",
    text: "Il n’y a rien à cette adresse. La page a peut-être été déplacée.",
    title: "Page introuvable",
  },
  footer: { legal: "Informations légales", product: "Urahn", read: "À lire" },
  more: {
    faq: {
      link: "Toutes les questions",
      text: "Où se trouve votre arbre, comment l’apporter et ce que signifie la bêta.",
      title: "Questions et réponses",
    },
    glossary: {
      link: "Ouvrir le glossaire",
      text: "{count} termes de généalogie de A à Z, chacun expliqué en deux ou trois phrases.",
      title: "Glossaire",
    },
    guides: {
      link: "Tous les guides",
      text: "Des guides pratiques et des comparatifs pour débuter en généalogie ou changer de logiciel.",
      title: "Guides",
    },
    news: {
      link: "Toutes les versions",
      text: "Ce que les dernières versions ont apporté.",
      title: "Nouveautés d’Urahn",
    },
    title: "Pour aller plus loin",
  },
  nav: {
    crumbs: "Fil d’Ariane",
    download: "Télécharger",
    faq: "FAQ",
    features: "Fonctions",
    glossary: "Glossaire",
    guides: "Guides",
    home: "Urahn, vers la page d’accueil",
    homeCrumb: "Accueil",
    main: "Navigation principale",
    menu: "Menu",
    menuClose: "Fermer le menu",
    news: "Nouveautés",
    openApp: "Ouvrir l’app web",
    language: "Langue",
    skip: "Aller au contenu",
  },
  news: {
    all: {
      one: "La modification de la version {version}",
      other: "Les {count} modifications de la version {version}",
    },
    description:
      "Ce qui a changé dans Urahn : nouvelles fonctions et corrections dans l’app web et l’app de bureau, la version la plus récente en premier.",
    detailDescription:
      "{headline} : Urahn version {version} du {date}, avec chaque nouvelle fonction et chaque correction.",
    detailTitle: "Urahn {version} : {headline}",
    detailUpcomingDescription:
      "{headline} : ce qu’apporte la version {version} d’Urahn et que l’app web a déjà, avec chaque modification.",
    feed: {
      link: "S’abonner au flux RSS",
      title: "Nouveautés d’Urahn",
    },
    neighbours: {
      label: "Autres versions",
      newer: "Version plus récente",
      older: "Version plus ancienne",
    },
    others: "Autres",
    showAll: "Les {count} modifications depuis la version {version}",
    since: "Depuis la version {version}",
    upcoming: "Arrive avec la version {version}",
    download: {
      link: "Aller au téléchargement",
      text: "Vous pouvez télécharger la dernière app de bureau pour macOS et Windows depuis la page d’accueil.",
    },
    intro:
      "L’app web reçoit chaque modification dès qu’elle est prête. L’app de bureau la reçoit avec la version suivante et demande au démarrage s’il faut la mettre à jour. Si vous l’avez installée depuis le Microsoft Store, Windows la met à jour via le Store.",
    kinds: {
      feat: "Nouveau",
      fix: "Corrigé",
      perf: "Plus rapide",
      revert: "Retiré",
    },
    lead: "Ce qui a changé dans Urahn, la version la plus récente en premier.",
    more: "Nouveau aussi",
    title: "Nouveautés d’Urahn",
    unreleased: {
      text: "Ceci est arrivé après la version {version}. Vous pouvez déjà l’utiliser dans l’app web ; l’app de bureau le recevra avec la version suivante.",
      title: "Déjà dans l’app web",
    },
    version: "Version {version}",
  },
  ownership: {
    items: [
      {
        text: "Vous téléchargez Urahn et vous commencez. Personne ne vous demande votre adresse e-mail.",
        title: "Pas de compte",
      },
      {
        text: "Vous enregistrez votre arbre dans un fichier et vous le transmettez à qui vous voulez. Le fichier de projet (.urahn) contient aussi toutes les images. Un fichier GEDCOM se lit aussi dans d’autres logiciels.",
        title: "Un fichier qui vous appartient",
      },
      {
        text: "Urahn se connecte pour la carte, pour les nouvelles versions et pour un rapport d’erreur anonyme en cas de problème. Le reste ne se fait qu’à votre demande, par exemple quand vous recherchez les données d’un lieu. La carte et les rapports d’erreur peuvent être désactivés.",
        title: "Fonctionne aussi sans internet",
      },
      {
        text: "Urahn n’envoie aucune information sur les personnes à un modèle d’IA ni à un autre service.",
        title: "Aucune IA ne lit vos données",
      },
    ],
    lead: "Dans un arbre généalogique, il y a aussi des personnes en vie. Leurs données ne regardent personne d’autre. C’est pourquoi Urahn n’a ni compte ni cloud.",
    title: "Votre arbre reste chez vous",
  },
  press: {
    contact: {
      subject: "Demande de presse sur Urahn",
      text: "Pour des questions, un entretien ou une démonstration, écrivez-moi par e-mail. Je réponds en général sous deux jours ouvrés.",
      title: "Contact",
    },
    description:
      "Urahn pour la presse, les blogs et les associations : résumé, faits, captures d’écran et contact.",
    facts: {
      items: [
        { text: "Logiciel de recherche généalogique", title: "Quoi" },
        {
          text: "macOS, Windows et dans le navigateur, aussi sur un téléphone",
          title: "Où il fonctionne",
        },
        {
          text: "Allemand, anglais, espagnol, français, portugais",
          title: "Langues",
        },
        {
          text: "GEDCOM 5.5.1 et 7.0, GEDZIP, son propre fichier de projet (.urahn)",
          title: "Formats",
        },
        {
          text: "Sur votre propre appareil. Pas de compte, pas de cloud, aucune transmission de données personnelles.",
          title: "Où sont les données",
        },
        {
          text: "Bêta publique depuis décembre 2026, gratuite",
          title: "Statut",
        },
        { text: "Manuel Dugué, Dresde, Allemagne", title: "Développeur" },
      ],
      title: "Faits",
    },
    images: {
      items: [
        {
          file: "/shots/tree-en-light.webp",
          label: "Arbre généalogique, clair",
        },
        {
          file: "/shots/tree-en-dark.webp",
          label: "Arbre généalogique, sombre",
        },
        { file: "/shots/fan-en-light.webp", label: "Éventail, clair" },
        { file: "/shots/fan-en-dark.webp", label: "Éventail, sombre" },
        {
          file: "/shots/person-en-light.webp",
          label: "Profil d’une personne, clair",
        },
        {
          file: "/shots/person-en-dark.webp",
          label: "Profil d’une personne, sombre",
        },
        {
          file: "/shots/persons-en-light.webp",
          label: "Liste des personnes, clair",
        },
        {
          file: "/shots/persons-en-dark.webp",
          label: "Liste des personnes, sombre",
        },
        { file: "/og-en.png", label: "Image pour les liens partagés" },
        { file: "/logo.svg", label: "Logo (SVG)" },
        { file: "/app-icon.png", label: "Icône de l’application (PNG)" },
      ],
      text: "Les images montrent une famille d’exemple inventée et peuvent être utilisées pour des articles sur Urahn. L’interface y est en anglais.",
      title: "Images",
    },
    intro:
      "Tout ce qu’il vous faut pour écrire sur Urahn. Vous pouvez essayer Urahn dans le navigateur sans inscription, avec une famille d’exemple sur onze générations.",
    summary: {
      paragraphs: [
        "Urahn est un logiciel de généalogie que l’on prend en main sans mode d’emploi. L’arbre reste sur l’appareil de chacun, sans compte et sans cloud.",
        "Personnes, familles, lieux, sources et images se trouvent dans un même projet, enregistré dans un dossier sur le disque ou dans le stockage du navigateur. Urahn montre l’arbre en graphe, en éventail et en ascendance, prend les dates telles que les sources les donnent, cherche les contradictions et nomme le lien de parenté entre deux personnes. Il ouvre les arbres d’autres logiciels en fichiers GEDCOM (5.5.1 et 7.0) et les exporte de la même façon.",
      ],
      title: "Urahn en bref",
    },
    title: "Presse",
  },
  privacy: {
    description:
      "Confidentialité chez Urahn : pas de cookies, pas de comptes, pas de publicité. Votre arbre généalogique ne quitte jamais votre appareil.",
    controller: "Responsable du traitement",
    intro:
      "Votre arbre généalogique ne quitte pas votre appareil. Le site et l’app ne posent pas de cookies et n’ont pas de comptes. Seules des pages vues anonymes sont comptées. En cas de problème dans l’app, elle envoie un rapport d’erreur qui ne contient rien de votre arbre généalogique.",
    sections: [
      {
        paragraphs: [
          "Ce site est hébergé par Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis. Quand vous ouvrez une page, Vercel traite les données de connexion nécessaires : votre adresse IP, la date et l’heure, l’adresse demandée et ce que votre navigateur indique sur lui-même.",
          "C’est nécessaire pour livrer la page et la protéger contre les attaques (art. 6, par. 1, point f du RGPD). Vercel agit en tant que sous-traitant. Pour le transfert vers les États-Unis, Vercel est certifié selon le EU-U.S. Data Privacy Framework.",
          "Les polices et les images sont servies par ce site lui-même. Les seuls contenus de tiers sont les vidéos YouTube de la page d’accueil et de certains guides, et chacune ne se charge que lorsque vous cliquez dessus (voir « Vidéos »).",
        ],
        title: "Visite du site",
      },
      {
        paragraphs: [
          "Pour savoir combien de personnes visitent ce site et l’app web, j’utilise Vercel Web Analytics. Le service ne pose pas de cookies et n’enregistre rien sur votre appareil. Il enregistre la page demandée, la page d’où vous venez, le pays, ainsi que le type d’appareil, de navigateur et de système d’exploitation.",
          "Pour compter les visites, Vercel calcule un code court à partir de l’adresse IP et de l’identification du navigateur, et le supprime au bout de 24 heures. L’adresse IP elle-même n’est pas enregistrée, et le service ne vous reconnaît pas d’un jour à l’autre ni d’un site à l’autre. La base légale est mon intérêt légitime à connaître la portée du site sans suivre ses visiteurs (art. 6, par. 1, point f du RGPD).",
          "Dans l’app web, seul le fait qu’elle a été ouverte est compté, pas ce que vous y regardez. L’app de bureau ne compte rien.",
        ],
        title: "Comptage des visites",
      },
      {
        paragraphs: [
          "Les fichiers d’installation sont hébergés par GitHub (GitHub Inc., 88 Colin P Kelly Jr Street, San Francisco, CA 94107, États-Unis). Quand vous cliquez sur un téléchargement, votre navigateur y récupère le fichier et GitHub apprend votre adresse IP. La déclaration de confidentialité de GitHub s’applique.",
        ],
        title: "Téléchargements",
      },
      {
        paragraphs: [
          "La page d’accueil et certains guides montrent des vidéos hébergées par YouTube (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irlande). Tant que vous n’en lancez pas une, la page n’affiche qu’une image d’aperçu qu’elle sert elle-même et n’établit aucune connexion avec YouTube.",
          "C’est seulement quand vous cliquez sur « Lire la vidéo » que votre navigateur charge le lecteur depuis youtube-nocookie.com, le mode de confidentialité renforcée de YouTube. Google apprend alors votre adresse IP et des informations sur votre navigateur. YouTube peut aussi enregistrer des données sur votre appareil, et Google peut transférer les données vers les États-Unis. En cliquant, vous y consentez (art. 6, par. 1, point a du RGPD, § 25 (1) TDDDG). La politique de confidentialité de Google s’applique.",
          "L’app montre les mêmes vidéos au premier lancement et dans un nouveau projet, là aussi seulement sous forme d’image d’aperçu jusqu’à ce que vous cliquiez sur l’une d’elles. Dans l’app de bureau, le lecteur se charge par la page urahn.app/play, qui ne charge rien d’autre et ne compte rien. Rien de votre arbre généalogique ne va à YouTube.",
        ],
        title: "Vidéos",
      },
      {
        paragraphs: [
          "L’app de bureau enregistre vos projets uniquement sur votre appareil. Elle ne transmet rien sur les personnes de votre arbre généalogique, ni à moi ni à personne d’autre.",
          "L’app web sur app.urahn.app est livrée par Vercel, comme ce site. Vos projets sont gardés dans le stockage de votre navigateur, sur votre appareil, et ne sont pas envoyés.",
          "Quand Urahn affiche une carte, il charge les tuiles de la carte depuis OpenFreeMap (tiles.openfreemap.org). Le service apprend votre adresse IP et la portion de carte affichée, mais rien de votre arbre généalogique. Vous pouvez désactiver les cartes dans les paramètres d’Urahn.",
          "Quand vous cliquez sur « Rechercher les données du lieu » pour un lieu, Urahn envoie son nom, avec les lieux dans lesquels il se trouve, à Nominatim, le service de recherche d’OpenStreetMap (nominatim.openstreetmap.org). Le service apprend votre adresse IP et le nom que vous avez cherché. Auparavant, Urahn demande à urahn.app si ce service est toujours le bon, sans transmettre de nom de lieu. Si le service a changé, Urahn vous indique le nouveau avant de lui envoyer quoi que ce soit. Cela ne se produit que sur votre clic, jamais de lui-même.",
          "Sur le profil d’une personne et sur la page d’un lieu, « Chercher ailleurs » propose des liens vers d’autres sites : la recherche de genealogy.net, GEDBAS, FamilySearch, le GOV et Matricula. Un tel lien transmet le nom de famille, le prénom, l’année de naissance ou le lieu de naissance, pour que la recherche y soit déjà remplie. Il ne s’ouvre dans votre navigateur que lorsque vous cliquez dessus, et le site apprend ce qui figure dans l’adresse, comme si vous l’aviez tapé vous-même. Pointez le petit globe à côté d’un lien pour voir ce qu’il transmet. Les personnes marquées comme privées n’ont pas de tels liens.",
          "Après son lancement, l’app de bureau demande à GitHub (github.com) s’il existe une nouvelle version, et la télécharge de là si vous êtes d’accord. GitHub apprend votre adresse IP, mais rien de votre arbre généalogique.",
        ],
        title: "L’app",
      },
      {
        paragraphs: [
          "Si un problème survient dans Urahn qui indique un défaut du programme, l’app envoie un rapport d’erreur à Sentry (Functional Software, Inc., 45 Fremont Street, San Francisco, CA 94105, États-Unis). Les rapports sont stockés dans l’UE, à Francfort-sur-le-Main. C’est ainsi que j’apprends l’existence des défauts et peux les corriger (art. 6, par. 1, point f du RGPD). Sentry agit en tant que sous-traitant.",
          "Un rapport contient le type d’erreur, la façon dont Urahn l’a remarquée, l’endroit dans le code du programme, la version d’Urahn, la langue de l’interface, ainsi que le navigateur et le système d’exploitation. Il ne contient ni noms, ni dates, ni lieux, ni notes, ni images de votre arbre généalogique, aucun nom de fichier, et pas l’adresse de la page ouverte. Urahn laisse aussi de côté le texte du message d’erreur, parce qu’il pourrait citer du contenu. Seules quelques formules fixes du navigateur comme « Load failed » sont gardées, prises dans une liste propre à Urahn et non dans le message.",
          "Quand un rapport est envoyé, Sentry apprend votre adresse IP mais ne l’enregistre pas. Aucun identifiant ne relie plusieurs rapports entre eux ou à vous. Votre session n’est pas enregistrée.",
          "Vous pouvez désactiver les rapports d’erreur dans les paramètres d’Urahn, sous « Rapports d’erreur ». Urahn n’établit alors aucune connexion pour eux.",
        ],
        title: "Rapports d’erreur",
      },
      {
        paragraphs: [
          "Si vous m’envoyez un e-mail, j’utilise vos informations pour vous répondre (art. 6, par. 1, point f du RGPD) et je les supprime une fois l’affaire réglée.",
        ],
        title: "Contact par e-mail",
      },
      {
        paragraphs: [
          "Vous avez le droit d’accéder aux données traitées vous concernant, de les faire rectifier ou effacer, d’en faire limiter le traitement, le droit à la portabilité des données et le droit de vous opposer au traitement. Écrivez-moi à l’adresse ci-dessus.",
          "Vous pouvez aussi introduire une réclamation auprès d’une autorité de contrôle de la protection des données, par exemple celle de votre lieu de résidence.",
        ],
        title: "Vos droits",
      },
    ],
    title: "Confidentialité",
    updated: "Dernière mise à jour : décembre 2026",
  },
  showcases: [
    {
      alt: "Éventail avec cinq générations d’ancêtres autour d’une personne.",
      shot: "fan",
      text: "Regardez votre famille en arbre, en éventail ou en ascendance. Cliquez sur quelqu’un, et tout s’organise autour de cette personne. Parents, conjoints et enfants s’ajoutent directement dans l’arbre.",
      title: "Un clic, et votre grand-mère est au centre",
    },
    {
      alt: "Profil d’une personne avec portrait, images, chronologie, parents et lieux.",
      shot: "person",
      text: "Vous saisissez la naissance, le mariage, le métier et les déménagements, et Urahn en fait la chronologie d’une vie. À côté se trouvent la famille, les photos et les lieux. Et pour chaque information, vous pouvez noter d’où elle vient.",
      title: "Toute une vie sur une page",
    },
    {
      alt: "Liste des personnes avec dates de vie, parents et conjoints, et au-dessus des filtres comme « Sans citations » et « Sans parents ».",
      shot: "persons",
      text: "À qui manquent les parents, à qui la date de naissance, où manque la source ? Les listes vous montrent où continuer à chercher. Et la recherche retrouve aussi ce que vous avez écrit un jour dans une note.",
      title: "Qui manque encore ?",
    },
  ],
  videos: {
    items: {
      addRelatives: {
        alt: "Vignette de la vidéo, en anglais : « Add relatives, right in the tree » à côté d’un arbre généalogique avec Sabine Wolf.",
        caption:
          "Passez l’arbre en mode édition, cliquez sur une place libre et ajoutez un parent, un conjoint ou un enfant.",
        title: "Ajouter des proches",
      },
      backup: {
        alt: "Vignette de la vidéo : « Sauvegarder votre arbre » à côté du fichier « wolf-family.urahn ».",
        caption:
          "Enregistrez tout votre projet dans un seul fichier. Pour d’autres logiciels, exportez un fichier GEDCOM avec les photos.",
        title: "Sauvegarder votre arbre",
      },
      kinship: {
        alt: "Vignette de la vidéo : « Quel lien de parenté ? » à côté du chemin de Richard Wolf à Otto Wolf, avec le mot « Grand-oncle ».",
        caption:
          "Choisissez deux personnes, et Urahn vous dit quel est leur lien de parenté. Vous voyez aussi le chemin de l’une à l’autre.",
        title: "Quel est notre lien de parenté ?",
      },
      openGedcom: {
        alt: "Vignette de la vidéo : « Ouvrir un fichier GEDCOM » à côté du début d’un fichier GEDCOM.",
        caption:
          "Comment ouvrir dans Urahn un fichier GEDCOM d’Ancestry, de MyHeritage ou d’un autre logiciel, sans compte et directement dans votre navigateur.",
        title: "Ouvrir un fichier GEDCOM",
      },
      views: {
        alt: "Vignette de la vidéo : « Trois façons de voir votre famille » à côté d’un éventail.",
        caption:
          "La même famille, une fois en arbre, une fois en éventail et une fois en ascendance.",
        title: "Arbre, éventail ou ascendance",
      },
    },
    lead: "En moins d’une minute, la vidéo montre comment ouvrir dans Urahn un fichier GEDCOM d’Ancestry, de MyHeritage ou d’un autre logiciel, directement dans votre navigateur et sans compte.",
    more: "Autres courtes vidéos",
    note: "Sous-titré. Rien ne se charge depuis YouTube avant que vous cliquiez sur « Lire la vidéo ».",
    play: "Lire la vidéo",
    title: "Vous avez déjà un arbre ? Apportez-le.",
  },
};
