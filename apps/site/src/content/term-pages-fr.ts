import type { TermPage, TermPageId } from "./types";

/**
 * The terms with a page of their own, in French, for people researching
 * German ancestors. Same facts and the same shape as `term-pages-de.ts`.
 */
export const termPagesFr: Readonly<Record<TermPageId, TermPage>> = {
  ahnenpass: {
    description:
      "Ce qu’est un Ahnenpass, qui devait en avoir un dans l’Allemagne nazie, et comment utiliser aujourd’hui les mentions de l’Ahnenpass de votre famille pour la généalogie.",
    lead: "Un Ahnenpass est un livret de l’époque nazie. Il servait à prouver une « ascendance aryenne », et celles et ceux qui ne le pouvaient pas étaient exclus et persécutés ; beaucoup ont été assassinés. Si vous en trouvez un dans votre famille aujourd’hui, vous tenez plus qu’une liste d’ancêtres. Pour la recherche, c’est quand même un bon point de départ, parce que les bureaux d’état civil et les paroisses en ont certifié les mentions et qu’il indique où se trouvent les actes.",
    sections: [
      {
        paragraphs: [
          "Selon la loi sur la fonction publique du 7 avril 1933, les fonctionnaires devaient prouver leur « ascendance aryenne ». Les médecins, les avocats et de nombreuses autres professions ont vite suivi, et après les lois de Nuremberg de 1935, presque tout le monde dans le Reich allemand.",
          "La preuve remontait en général jusqu’aux grands-parents, pour les membres du parti nazi jusqu’en 1800. On pouvait la fournir avec les actes un par un, un tableau d’ascendance certifié ou un Ahnenpass, que plusieurs éditeurs imprimaient comme livret à remplir.",
          "Celles et ceux qui ne pouvaient pas prouver une ascendance « aryenne » perdaient leur emploi, étaient exclus et persécutés ; beaucoup ont été assassinés. Chaque Ahnenpass rappelle aussi leur sort.",
        ],
        title: "À quoi servait un Ahnenpass ?",
      },
      {
        paragraphs: [
          "Un Ahnenpass donne pour chaque ancêtre la naissance ou le baptême, le mariage et le décès avec le lieu, souvent avec la paroisse ou le bureau d’état civil et le numéro de l’acte. Vous savez ainsi où commander l’acte et dans quel registre paroissial chercher.",
          "Les mentions ont été recopiées à la main, et la copie a produit des erreurs. Vérifiez chaque mention dans l’acte original avant de la reprendre, et citez l’Ahnenpass comme source dans votre arbre.",
          "Si un registre paroissial a été perdu depuis, la mention certifiée de l’Ahnenpass reste une preuve de ce qu’il contenait.",
        ],
        title: "Comment utiliser un Ahnenpass en généalogie ?",
      },
      {
        paragraphs: [
          "Un Ahnenpass dans votre propre famille soulève des questions, et il est juste de les poser. D’abord, il montre seulement que quelqu’un a dû fournir la preuve, comme des millions d’autres. Il dit peu de chose de ce qu’une personne pensait. Ce qu’elle a fait pendant ces années, d’autres sources le racontent, comme les lettres, les dossiers de personnel, le fichier des membres du parti nazi aux Archives fédérales allemandes ou les dossiers de dénazification dans les archives des Länder.",
          "Parfois, la recherche mène à des ancêtres qui n’ont pas pu fournir la preuve. Leurs traces se trouvent dans les Arolsen Archives, le livre mémorial des Archives fédérales et la base de noms de Yad Vashem, tous trois consultables gratuitement en ligne. Un arbre généalogique est un bon endroit pour se souvenir d’eux.",
        ],
        title: "Et si l’Ahnenpass soulève des questions ?",
      },
      {
        paragraphs: [
          "Numérisez chaque page, y compris celles avec des tampons et les versos vides portant des notes. Le papier des années 1930 est souvent cassant ; une pochette en papier sans acide le protège mieux qu’une pochette plastique.",
        ],
        title: "Comment conserver un Ahnenpass ?",
      },
    ],
    title: "Ahnenpass",
  },
  dnaTest: {
    description:
      "Quel test ADN pour la généalogie : ADN autosomal, ADN-Y et ADNmt expliqués, combien de centimorgans partagent des parents, et à quoi penser avant de faire le test.",
    lead: "Pour la généalogie, un test ADN autosomal est en général le bon choix, parce qu’il trouve des parents des deux côtés sur environ cinq générations. L’ADN-Y et l’ADNmt ne suivent que la lignée directe paternelle ou maternelle, mais beaucoup plus loin dans le temps.",
    sections: [
      {
        paragraphs: [
          "Seuls les hommes portent l’ADN-Y. Une femme qui veut tester sa lignée paternelle demande à son père, à un frère ou à un cousin de la même lignée de faire le test.",
        ],
        table: {
          caption: "Les trois types de test ADN",
          head: ["Test", "Transmis", "Remonte environ", "Utile pour"],
          rows: [
            [
              "ADN autosomal",
              "par les deux parents, mélangé à chaque fois",
              "cinq à six générations",
              "trouver des cousins, confirmer parents et grands-parents",
            ],
            [
              "ADN-Y",
              "de père en fils",
              "de nombreux siècles",
              "la lignée masculine directe, les familles du même nom",
            ],
            [
              "ADNmt",
              "de la mère à tous ses enfants",
              "de nombreux siècles",
              "la lignée maternelle directe",
            ],
          ],
        },
        title: "Quels types de test ADN existe-t-il ?",
      },
      {
        paragraphs: [
          "Un test mesure combien d’ADN vous partagez avec une correspondance, en centimorgans (cM). Les chiffres viennent du Shared cM Project de Blaine Bettinger, où des milliers de personnes ont mis en commun leurs résultats avec des parents connus (édition 2020).",
          "Les fourchettes montrent pourquoi un seul chiffre prouve rarement un lien. 250 cM convient à un cousin issu de germains, et tout aussi bien à un demi-cousin germain ou à un petit-neveu au 2e degré. Seul l’arbre de la correspondance montre quel chemin est le bon.",
        ],
        table: {
          caption: "ADN partagé selon le Shared cM Project",
          head: ["Lien", "Moyenne", "Fourchette"],
          rows: [
            ["Parent et enfant", "3 485 cM", "2 376 à 3 720 cM"],
            ["Frères et sœurs", "2 613 cM", "1 613 à 3 488 cM"],
            ["Cousins germains", "866 cM", "396 à 1 397 cM"],
            ["Cousins issus de germains", "229 cM", "41 à 592 cM"],
            ["Cousins au 3e degré", "73 cM", "0 à 234 cM"],
            ["Cousins au 4e degré", "35 cM", "0 à 139 cM"],
          ],
        },
        title: "Combien d’ADN des parents partagent-ils ?",
      },
      {
        paragraphs: [
          "Les grandes entreprises sont AncestryDNA, MyHeritage DNA et FamilyTreeDNA. La base de données compte plus que le test, parce que vous ne trouvez que des parents qui ont fait le test chez la même entreprise.",
          "La plupart des entreprises vous laissent télécharger vos données brutes. Certaines acceptent les données brutes d’autres entreprises, et vous figurez ainsi dans plusieurs bases sans second test.",
        ],
        title: "Avec quelle entreprise faire le test ?",
      },
      {
        paragraphs: [
          "Un test ADN peut montrer que quelqu’un n’est pas le père que tout le monde croyait, ou faire apparaître des demi-frères et demi-sœurs dont personne ne savait rien. Décidez avant si vous voulez le savoir.",
          "Votre ADN dit aussi quelque chose de parents à qui personne n’a rien demandé. Avant le test, lisez ce que l’entreprise fait des données et comment les supprimer.",
          "Urahn n’enregistre pas d’ADN. Ce qu’un test vous apprend sur un lien va dans une source rattachée aux personnes concernées.",
        ],
        title: "À quoi penser avant le test ?",
      },
    ],
    title: "Le test ADN pour la généalogie",
  },
  familienstammbuch: {
    description:
      "Ce qu’est un Familienstammbuch allemand (livret de famille), ce qu’il contient, comment en obtenir ou en remplacer un, et en quoi il diffère du Familienbuch de l’état civil.",
    lead: "Un Familienstammbuch est un classeur dans lequel une famille allemande garde ses actes : le mariage, les naissances des enfants, les décès. Il est facultatif et privé ; le bureau d’état civil en propose un au mariage.",
    sections: [
      {
        paragraphs: [
          "Il contient les actes de la famille : l’acte de mariage, les actes de naissance des enfants et plus tard les actes de décès. Beaucoup de classeurs ont aussi des pages pour le baptême, la confirmation ou la communion et un petit tableau d’ascendance.",
          "Les livrets plus anciens, comme ceux des années 1930, contiennent souvent des mentions de la paroisse et des informations sur les parents du couple. Pour la recherche, ils sont en général la première trouvaille dans votre propre maison, avec des dates, des lieux et les noms des bureaux d’état civil.",
        ],
        title: "Que contient un Familienstammbuch ?",
      },
      {
        paragraphs: [
          "La plupart des couples en reçoivent un du bureau d’état civil quand ils déclarent leur mariage ou se marient. Selon la reliure, il coûte de 20 à 50 euros environ, et on en trouve aussi en magasin.",
          "Un Familienstammbuch n’est pas obligatoire. Les administrations veulent voir les actes, pas le classeur.",
        ],
        title: "Comment obtenir un Familienstammbuch ?",
      },
      {
        paragraphs: [
          "Achetez un nouveau classeur et commandez les actes auprès des bureaux d’état civil qui les ont délivrés : l’acte de mariage au bureau du lieu du mariage, un acte de naissance au bureau du lieu de naissance. À Berlin, un acte coûte 12 euros, chaque acte supplémentaire commandé en même temps 6 euros (décembre 2026).",
        ],
        title: "Et si le Familienstammbuch est perdu ?",
      },
      {
        paragraphs: [
          "Le Familienbuch était un registre que le bureau d’état civil tenait pour chaque mariage jusqu’à fin 2008. Depuis le 1er janvier 2009, les bureaux d’état civil n’en ouvrent plus de nouveaux, et les registres sont tenus sous forme électronique.",
          "Le Familienstammbuch est le classeur que la famille garde elle-même. Il existait à côté du registre et existe toujours.",
        ],
        title: "Quelle différence entre Familienstammbuch et Familienbuch ?",
      },
    ],
    title: "Familienstammbuch",
  },
  kalender: {
    description:
      "Convertir une date du calendrier julien au calendrier grégorien : quand les États allemands ont changé de calendrier, combien de jours séparent les deux, et ce que veut dire « 3/13 février » dans un registre paroissial.",
    lead: "Le calendrier grégorien a remplacé le calendrier julien dans les pays catholiques en 1582 et dans les régions protestantes d’Allemagne en 1700. Pour convertir une date de cette époque, ajoutez 10 à 13 jours selon le siècle.",
    sections: [
      {
        paragraphs: [
          "Le pape Grégoire XIII a introduit le nouveau calendrier en 1582. À Rome, le jeudi 4 octobre a été suivi du vendredi 15 octobre. Les territoires catholiques du Saint-Empire ont suivi jusqu’en 1585.",
          "Les États protestants ont gardé le calendrier julien jusqu’en 1700. Là, le 18 février 1700 a été suivi du 1er mars. La Grande-Bretagne a changé en 1752, la Russie seulement en 1918.",
        ],
        title: "Quand l’Allemagne a-t-elle changé de calendrier ?",
      },
      {
        paragraphs: [
          "L’écart grandit parce que le calendrier julien a un jour bissextile tous les quatre ans, tandis que le grégorien le supprime pour les années séculaires non divisibles par 400. 1700, 1800 et 1900 n’étaient donc pas bissextiles dans le calendrier grégorien, mais 2000 l’était.",
        ],
        table: {
          caption: "Écart entre dates juliennes et grégoriennes",
          head: ["Date julienne", "La date grégorienne a de plus"],
          rows: [
            ["5 octobre 1582 au 28 février 1700", "10 jours"],
            ["29 février 1700 au 28 février 1800", "11 jours"],
            ["29 février 1800 au 28 février 1900", "12 jours"],
            ["29 février 1900 au 28 février 2100", "13 jours"],
          ],
        },
        title: "Combien de jours séparent les calendriers ?",
      },
      {
        paragraphs: [
          "Là où les deux calendriers étaient en usage côte à côte, certains curés écrivaient les deux dates, la julienne d’abord, puis la grégorienne. « 3/13 février 1690 » est un seul et même jour, le 3 dans l’ancien style et le 13 dans le nouveau.",
          "Les documents anglais et américains d’avant 1752 montrent souvent des années doubles comme « 1731/32 ». L’année y commençait le 25 mars jusqu’en 1752, si bien qu’un jour de janvier appartenait encore à l’année précédente.",
        ],
        title: "Que veut dire « 3/13 février » dans un registre paroissial ?",
      },
      {
        paragraphs: [
          "Recopiez la date telle que la source la donne et notez le calendrier. Une conversion faite en silence, personne ne peut la repérer plus tard.",
          "GEDCOM place @#DJULIAN@ (version 5.5.1) ou JULIAN (version 7) devant une telle date. Urahn lit ces dates et les place correctement dans le temps.",
        ],
        title: "Quelle date entre dans votre arbre ?",
      },
    ],
    title: "Calendrier julien et calendrier grégorien",
  },
  kirchenbuch: {
    description:
      "Les registres paroissiaux allemands en ligne : Matricula pour les paroisses catholiques et Archion pour les protestantes, FamilySearch, les prix (décembre 2026) et les mots latins que vous y lirez.",
    lead: "Beaucoup de registres paroissiaux allemands catholiques sont gratuits en ligne sur Matricula, les protestants sur Archion, qui coûte à partir de 19,90 euros pour 30 jours. Ce qui n’y est pas se trouve aux archives du diocèse ou de l’Église régionale.",
    sections: [
      {
        paragraphs: [
          "Matricula (data.matricula-online.eu) montre les registres paroissiaux de diocèses catholiques d’Allemagne, d’Autriche, de Pologne et d’autres pays. La consultation est gratuite.",
          "Archion (archion.de) est le portail des archives des Églises protestantes d’Allemagne. Vous consultez les pages avec un pass : 19,90 euros pour 30 jours, 52,20 euros pour 90 jours ou 178,80 euros pour un an (décembre 2026).",
          "FamilySearch a microfilmé beaucoup de registres paroissiaux depuis les années 1950. Certains se consultent gratuitement en ligne, d’autres seulement dans un centre FamilySearch ; dans les deux cas, il faut un compte gratuit.",
        ],
        title: "Où trouver les registres paroissiaux allemands en ligne ?",
      },
      {
        paragraphs: [
          "Adressez-vous alors aux archives du diocèse (catholique) ou de l’Église régionale (protestante). Les registres anciens y sont en général conservés, les plus récents souvent encore au presbytère.",
          "À partir de 1874 en Prusse et de 1876 ailleurs dans le Reich, l’état civil est souvent le chemin le plus simple. Ses registres sont écrits en allemand et, une fois les délais de communication écoulés, conservés aux archives de la ville ou de l’arrondissement.",
        ],
        title: "Et si le registre paroissial n’est pas en ligne ?",
      },
      {
        paragraphs: [
          "Les registres catholiques sont souvent tenus en latin, avec toujours les mêmes mots. Avec ceux-ci, vous comprenez la plupart des actes.",
        ],
        table: {
          caption: "Mots latins courants dans les registres paroissiaux",
          head: ["Latin", "Français"],
          rows: [
            ["natus, nata", "né, née"],
            ["baptizatus, baptizata", "baptisé, baptisée"],
            ["copulati", "mariés"],
            ["obiit, denatus", "décédé"],
            ["sepultus, sepulta", "inhumé, inhumée"],
            ["filius, filia", "fils, fille"],
            ["legitimus, illegitimus", "légitime, illégitime"],
            ["viduus, vidua", "veuf, veuve"],
            ["patrini", "parrain et marraine"],
            ["testes", "témoins"],
            [
              "7bris, 8bris, 9bris, Xbris",
              "septembre, octobre, novembre, décembre",
            ],
          ],
        },
        title: "Quels mots latins trouve-t-on dans les registres paroissiaux ?",
      },
      {
        paragraphs: [
          "Pour les paroisses catholiques, le concile de Trente a imposé en 1563 les registres de baptêmes et de mariages. Les ordonnances ecclésiastiques protestantes les exigeaient aussi dès le XVIe siècle.",
          "Beaucoup de registres ne commencent pourtant qu’après la guerre de Trente Ans (1618 à 1648), parce que les plus anciens ont brûlé ou ont été perdus.",
        ],
        title: "Jusqu’où remontent les registres paroissiaux ?",
      },
    ],
    title: "Les registres paroissiaux allemands en ligne",
  },
  kurrent: {
    description:
      "Apprendre à lire l’écriture Kurrent, l’ancienne écriture manuscrite allemande : l’alphabet, les lettres faciles à confondre, la différence avec le Sütterlin, et votre nom écrit en Kurrent.",
    lead: "L’écriture Kurrent est l’écriture manuscrite allemande dans laquelle les registres paroissiaux, les actes et les lettres ont été écrits jusqu’en 1941. Vous apprenez le plus vite à la lire avec l’alphabet et avec des noms que vous connaissez déjà.",
    sections: [
      {
        paragraphs: [
          "Commencez par un nom que vous connaissez. Écrivez-le en Kurrent ci-dessus, puis cherchez ses lettres dans un acte dont vous devinez le contenu, comme le baptême d’un grand-parent.",
          "Recopiez les lettres dont vous n’êtes pas sûr au lieu de deviner, et comparez-les avec d’autres endroits de la même page. Chaque curé avait sa propre main, et après une page ou deux, la lecture devient beaucoup plus facile.",
          "Les actes suivent des formules fixes. Si vous savez qu’après la date viennent en général le père, puis la mère, puis les parrains et marraines, vous lisez un mot mal écrit grâce au contexte.",
        ],
        title: "Comment apprendre à lire le Kurrent ?",
      },
      {
        paragraphs: [
          "La plupart des erreurs de lecture viennent de quelques lettres. Le e est fait de deux petits traits et ressemble à un n d’aujourd’hui. Le n, lui, ressemble au u, c’est pourquoi le u porte un petit arc.",
          "Le h et le s long descendent loin sous la ligne. Le s long se place au début et au milieu d’une syllabe, le s rond à la fin.",
        ],
        title: "Quelles lettres sont faciles à confondre ?",
      },
      {
        paragraphs: [
          "Le Sütterlin est une écriture scolaire que le graphiste berlinois Ludwig Sütterlin a conçue en 1911 pour le ministère prussien de l’Instruction. C’est un Kurrent simplifié, droit au lieu d’incliné et avec des courbes rondes au lieu d’angles aigus. Les écoles prussiennes l’ont introduit en 1915, et à partir de 1935 c’était l’écriture allemande enseignée à l’école.",
          "Dans la langue courante, on appelle souvent Sütterlin toute ancienne écriture manuscrite allemande. Mais les registres paroissiaux d’avant 1915 sont en Kurrent, et même plus tard la plupart des adultes ont continué à écrire comme ils l’avaient appris.",
        ],
        title: "Quelle différence entre le Kurrent et le Sütterlin ?",
      },
      {
        paragraphs: [
          "En 1941, les nazis ont interdit les écritures allemandes. À partir de l’année scolaire 1941/42, les enfants n’ont plus appris que la « Normalschrift » latine.",
          "Beaucoup de personnes âgées ont continué à écrire en Kurrent ou en Sütterlin pendant des décennies. C’est pourquoi des lettres des années 1950 sont souvent encore écrites ainsi.",
        ],
        title: "Quand l’écriture allemande a-t-elle été abolie ?",
      },
    ],
    title: "Comment lire l’écriture Kurrent, l’ancienne écriture allemande",
  },
  ortsfamilienbuch: {
    description:
      "Ce qu’est un Ortsfamilienbuch allemand (livre des familles d’un village), comment le lire, où le trouver en ligne et imprimé, et pourquoi le vérifier dans le registre paroissial.",
    lead: "Un Ortsfamilienbuch range par famille les registres paroissiaux d’un village ou d’une ville d’Allemagne, souvent aussi l’état civil. Beaucoup sont gratuits en ligne chez CompGen, l’association généalogique allemande, et bien d’autres existent en version imprimée.",
    sections: [
      {
        paragraphs: [
          "Chaque famille a un numéro. Sous ce numéro figurent le mari et la femme avec naissance, mariage et décès, et en dessous les enfants. Quand un enfant se marie au même endroit, un numéro renvoie à la famille qu’il fonde, et de là aux parents.",
          "Vous suivez ainsi une lignée sur plusieurs générations sans feuilleter le registre paroissial année par année. Les symboles sont les symboles généalogiques habituels : * né, ~ baptisé, ⚭ marié, † décédé.",
        ],
        title: "Comment un Ortsfamilienbuch est-il organisé ?",
      },
      {
        paragraphs: [
          "Le Verein für Computergenealogie (CompGen) publie gratuitement de nombreux Ortsfamilienbücher sur online-ofb.de, avec une recherche dans tous à la fois.",
          "Les versions imprimées se trouvent dans les associations généalogiques, à la Bibliothèque nationale allemande et souvent dans les bibliothèques d’arrondissement. Le GenWiki indique pour beaucoup de lieux s’il existe un Ortsfamilienbuch.",
        ],
        title: "Où trouver un Ortsfamilienbuch ?",
      },
      {
        paragraphs: [
          "Un Ortsfamilienbuch est une source dérivée. Quelqu’un a lu les registres paroissiaux, les a recopiés et a attribué les actes à des familles, ce qui peut entraîner des erreurs de lecture et des attributions fausses, par exemple quand deux hommes du même nom vivaient au village.",
          "Servez-vous-en comme d’un panneau indicateur, vérifiez chaque mention dans le registre paroissial et citez les deux. Les livres plus anciens s’appellent Ortssippenbuch, un nom des années 1930.",
        ],
        title: "Un Ortsfamilienbuch est-il une source fiable ?",
      },
    ],
    title: "Ortsfamilienbuch",
  },
  passagierliste: {
    description:
      "Où trouver les listes de passagers des émigrants allemands : les listes de Hambourg de 1850 à 1934, ce qui reste des listes de Brême, et les listes d’arrivée de New York.",
    lead: "Les listes de passagers des émigrants allemands partis de Hambourg entre 1850 et 1934 ont été conservées, tandis que la plupart des listes de Brême sont perdues. Les émigrants partis de Brême figurent souvent dans les listes d’arrivée américaines, que FamilySearch montre gratuitement.",
    sections: [
      {
        paragraphs: [
          "Les Archives d’État de Hambourg conservent les listes des navires d’émigrants de 1850 à 1934. Elles donnent le nom, l’âge, le métier, le lieu d’origine et la destination. Vous pouvez y chercher sur Ancestry (payant) et sur FamilySearch.",
        ],
        title: "Où sont les listes de passagers de Hambourg ?",
      },
      {
        paragraphs: [
          "Brême a rendu les listes de passagers obligatoires à partir de 1832. Les listes d’avant 1907 ont été détruites au bout de quelques années faute de place, et celles de 1898 à 1919 ont brûlé lors d’un bombardement pendant la Seconde Guerre mondiale. Seules les années 1907/08, 1913/14 et 1920 à 1939 sont conservées en entier.",
          "Toutes les listes conservées se consultent sur passagierlisten.de. Les originaux de 1920 à 1939 se trouvent aux archives de la chambre de commerce de Brême.",
        ],
        title: "Que reste-t-il des listes de Brême ?",
      },
      {
        paragraphs: [
          "Les navires arrivant à New York devaient remettre une liste de leurs passagers. FamilySearch les montre gratuitement, de 1820 à 1891 (Castle Garden), de 1892 à 1924 (Ellis Island) et de 1925 à 1957.",
          "La liste d’arrivée remplace souvent une liste de Brême perdue. À partir de 1907, elle nomme aussi un proche resté au pays, souvent avec sa ville.",
        ],
        title:
          "Où les émigrants figurent-ils dans les listes d’arrivée américaines ?",
      },
      {
        paragraphs: [
          "Emilie Auguste Lindner, de la famille d’exemple d’Urahn, a émigré par Hambourg en 1848, deux ans avant le début des listes de Hambourg. Elle figure dans le recensement américain de 1850.",
          "Si une liste manque, essayez les dossiers d’émigration aux archives de la ville d’origine, les annonces dans les journaux et les recensements du nouveau pays.",
        ],
        title: "Et si la liste de passagers manque ?",
      },
    ],
    title: "Les listes de passagers des émigrants allemands",
  },
  personenstandsregister: {
    description:
      "Comment obtenir les actes de l’état civil allemand de vos ancêtres (naissance, mariage, décès) : les délais, qui peut commander des actes, ce qu’ils coûtent et où se trouvent les registres plus anciens.",
    lead: "À l’état civil allemand, les registres des naissances, des mariages et des décès restent au bureau d’état civil pendant 110, 80 et 30 ans, puis vont aux archives. Les actes du bureau d’état civil sont délivrés à la personne, à son conjoint, à ses ascendants et à ses descendants.",
    sections: [
      {
        paragraphs: [
          "En Prusse, les bureaux d’état civil enregistrent naissances, mariages et décès depuis le 1er octobre 1874, dans le reste du Reich allemand depuis le 1er janvier 1876. À l’ouest du Rhin, il existait des registres d’état civil depuis l’époque française, vers 1800.",
        ],
        title: "Quand l’état civil a-t-il commencé en Allemagne ?",
      },
      {
        paragraphs: [
          "Tant qu’un acte se trouve au bureau d’état civil, c’est l’article 62 de la loi sur l’état civil (PStG) qui s’applique. Les actes sont délivrés à la personne concernée, à son conjoint ou partenaire enregistré, à ses ascendants et à ses descendants. Toute autre personne doit justifier d’un intérêt légitime.",
          "Adressez-vous au bureau d’état civil qui a enregistré l’événement, au lieu de la naissance, du mariage ou du décès. À Berlin, un acte coûte 12 euros, chaque acte supplémentaire commandé en même temps 6 euros (décembre 2026) ; les autres Länder fixent leurs propres tarifs.",
        ],
        title: "Qui peut obtenir un acte d’un bureau d’état civil allemand ?",
      },
      {
        paragraphs: [
          "Selon l’article 5 de la loi sur l’état civil, le bureau garde les registres pendant un délai fixé, puis les propose aux archives compétentes, en général celles de la ville ou de l’arrondissement. Le droit des archives s’y applique, et en règle générale tout le monde peut les consulter pour la recherche.",
        ],
        table: {
          caption:
            "Combien de temps les registres restent au bureau d’état civil",
          head: ["Registre", "Délai", "Aux archives (2026)"],
          rows: [
            ["Naissances", "110 ans", "naissances jusqu’en 1916"],
            ["Mariages", "80 ans", "mariages jusqu’en 1946"],
            ["Décès", "30 ans", "décès jusqu’en 1996"],
          ],
        },
        title: "Quand les registres vont-ils aux archives ?",
      },
      {
        paragraphs: [
          "Les registres de Silésie, de Poméranie, de Prusse-Orientale et de Prusse-Occidentale se trouvent aujourd’hui pour la plupart dans des archives polonaises ou russes. Ce qui est arrivé à l’ouest en 1945 est conservé par le Standesamt I de Berlin.",
          "L’acte de naissance de Kurt Wolf, de la famille d’exemple, délivré en 1907 par le bureau d’état civil Breslau III, est arrivé en 2009 en copie des Archives d’État de Wrocław.",
        ],
        title: "Où sont les registres des anciens territoires de l’Est ?",
      },
    ],
    title: "Les actes de l’état civil allemand",
  },
  stammbaum: {
    description:
      "Ce qu’est un arbre généalogique et en quoi il diffère d’un tableau d’ascendance, d’un tableau de descendance et d’une Stammtafel, avec un dessin des formes et les premiers pas vers votre propre arbre.",
    lead: "Au sens strict, un arbre généalogique montre les descendants d’un couple et un tableau d’ascendance les ancêtres d’une personne. Dans la langue courante, on appelle arbre généalogique toute image d’une famille.",
    sections: [
      {
        paragraphs: [
          "Pour être exact, les formes diffèrent par leur sens. Un tableau d’ascendance monte d’une personne vers ses parents, ses grands-parents et au-delà ; le tableau de descendance et la Stammtafel descendent à partir d’un couple.",
        ],
        table: {
          caption: "Les façons de dessiner une famille",
          head: ["Forme", "Part de", "Montre"],
          rows: [
            [
              "Arbre généalogique (sens courant)",
              "une personne ou un couple",
              "ancêtres et descendants ensemble",
            ],
            [
              "Tableau d’ascendance (Ahnentafel)",
              "une personne",
              "tous les ancêtres",
            ],
            [
              "Tableau de descendance",
              "un couple",
              "tous les descendants, aussi par les filles",
            ],
            [
              "Stammtafel (lignée masculine)",
              "un couple",
              "les descendants par les fils, une lignée du même nom",
            ],
          ],
        },
        title:
          "Quelle différence entre un arbre généalogique et un tableau d’ascendance ?",
      },
      {
        paragraphs: [
          "L’image remonte à l’arbre de Jessé, une représentation médiévale. Un arbre pousse de Jessé endormi et porte les ancêtres de Jésus.",
          "Les familles nobles ont repris l’image pour leurs arbres, avec le couple le plus ancien au tronc et les descendants dans les branches.",
        ],
        title: "D’où vient l’image de l’arbre ?",
      },
      {
        paragraphs: [
          "Commencez par vous-même et remontez une génération à la fois, vers les parents, les grands-parents et les arrière-grands-parents. Notez d’où vient chaque information, que ce soit un acte, le livret de famille ou un récit.",
          "Après quatre générations, le papier devient étroit. Un logiciel dessine la même famille en arbre, en ascendance ou en éventail et garde les sources avec les personnes. Dans Urahn, la vue « Arbre » montre une personne avec ses ancêtres, ses conjoints et ses descendants, tandis qu’« Éventail » et « Ascendance » ne montrent que les ancêtres.",
        ],
        title: "Comment commencer un arbre généalogique ?",
      },
      {
        paragraphs: [
          "Chaque génération double le nombre : 2 parents, 4 grands-parents, 8 arrière-grands-parents, 1 024 ancêtres à la dixième génération. Comme des parents se sont mariés entre eux, certains ancêtres apparaissent plusieurs fois, et c’est ce qu’on appelle l’implexe.",
        ],
        title: "Combien d’ancêtres avez-vous ?",
      },
    ],
    title: "Arbre généalogique, tableau d’ascendance et tableau de descendance",
  },
  toterPunkt: {
    description:
      "Que faire quand votre recherche bute sur une impasse généalogique : variantes de nom, paroisses voisines, parrains et témoins, Ortsfamilienbücher, émigration et ADN.",
    lead: "Une impasse généalogique, c’est un ancêtre dont aucune source ne nomme les parents. Il aide souvent de chercher plus largement autour de lui, sous d’autres graphies, dans les villages voisins, parmi les parrains et les témoins ou avec un test ADN.",
    sections: [
      {
        paragraphs: [
          "Souvent, le registre paroissial a brûlé, le nom était écrit autrement, ou la famille venait d’ailleurs et a fait baptiser ses enfants dans une autre paroisse. Il manque souvent le nom de naissance des femmes, et le père des enfants nés hors mariage.",
        ],
        title: "Pourquoi une lignée s’arrête-t-elle ?",
      },
      {
        paragraphs: [
          "Aux États-Unis, la recherche par les amis, les relations et les voisins s’appelle le « FAN club », d’après la généalogiste Elizabeth Shown Mills. Qui a été parrain avec un ancêtre, a déménagé avec lui ou habitait à côté venait souvent du même endroit.",
        ],
        table: {
          caption: "Les chemins pour sortir d’une impasse",
          head: ["Chemin", "Ce que vous cherchez"],
          rows: [
            [
              "Variantes de nom",
              "graphies à l’oreille, formes latines, Lindner et Lintner",
            ],
            [
              "Mariage et décès",
              "l’acte de mariage nomme souvent les parents et le lieu d’origine, l’acte de sépulture l’âge",
            ],
            [
              "Villages voisins",
              "les registres paroissiaux des paroisses alentour",
            ],
            [
              "Parrains et témoins",
              "des parents qui mènent à l’origine de la famille",
            ],
            [
              "Ortsfamilienbuch",
              "les familles du même nom dans tout le village",
            ],
            [
              "Émigration",
              "listes de passagers et recensements du nouveau pays",
            ],
            ["Test ADN", "les descendants des parents inconnus"],
          ],
        },
        title: "Qu’est-ce qui aide face à une impasse généalogique ?",
      },
      {
        paragraphs: [
          "La lignée Lindner de la famille d’exemple d’Urahn s’arrête à Johann Christoph Lindner, né vers 1702. Ses parents sont inconnus. Les étapes suivantes seraient les registres paroissiaux des villages voisins et les parrains et marraines de ses enfants.",
        ],
        title: "À quoi ressemble une impasse ?",
      },
      {
        paragraphs: [
          "Notez où vous avez déjà cherché et ce que vous avez trouvé, même quand ce n’était rien. Une note comme « baptêmes 1695 à 1710 vérifiés, pas de Johann Christoph » vous épargne, à vous et aux autres, la même recherche des années plus tard.",
        ],
        title: "Comment noter une impasse ?",
      },
    ],
    title: "L’impasse en généalogie",
  },
  volkszaehlung: {
    description:
      "Ce que le recensement allemand du 17 mai 1939 a enregistré, ce qui en reste, où se trouvent les fiches complémentaires et comment y chercher des ancêtres juifs.",
    lead: "Lors du recensement allemand du 17 mai 1939, chaque foyer remplissait une fiche complémentaire sur l’ascendance. Le régime nazi s’en est servi pour recenser les personnes juives, et pour beaucoup d’entre elles, la fiche est aujourd’hui l’une des dernières traces avant la déportation et l’assassinat. Les fiches des personnes juives sont conservées aux Archives fédérales allemandes, dans le fonds R 1509.",
    sections: [
      {
        paragraphs: [
          "Chaque personne indiquait si l’un de ses quatre grands-parents était juif, ainsi que sa scolarité et sa formation. D’où le nom de la fiche, « fiche complémentaire pour les indications sur l’ascendance et la formation ».",
        ],
        title: "Que demandait la fiche complémentaire ?",
      },
      {
        paragraphs: [
          "Les Archives fédérales conservent les fiches d’environ 130 000 foyers avec 277 531 personnes juives, soit environ 87 % des 318 320 recensées à l’époque. Il manque la Thuringe, la province de Rhénanie, les districts d’Erfurt et de Minden et quelques districts bavarois.",
        ],
        title: "Que reste-t-il du recensement de 1939 ?",
      },
      {
        paragraphs: [
          "Depuis 2001, les données se consultent sur demande dans la salle de lecture des Archives fédérales à Berlin-Lichterfelde ; les fiches originales ne sont plus communiquées.",
          "En ligne, la base de données Mapping the Lives (mappingthelives.org) montre plus de 406 000 personnes issues de ce recensement et d’autres sources, avec leur adresse en 1939. Celles et ceux qui ont été assassinés figurent souvent aussi dans le livre mémorial des Archives fédérales, consultable gratuitement en ligne.",
          "Derrière chaque fiche, il y a une personne avec une adresse, un métier et une famille. Si vous y trouvez un ancêtre, vous pouvez lui rendre sa place dans l’arbre généalogique, avec son nom, ses dates et la fiche comme source.",
        ],
        title: "Comment chercher dans le recensement de 1939 ?",
      },
      {
        paragraphs: [
          "En Allemagne, les listes nominatives des recensements ont été pour la plupart détruites. Certaines sont conservées, comme celles du Mecklembourg-Schwerin de 1819, 1867, 1890 et 1900.",
          "Les recensements américains depuis 1790 sont conservés presque en entier, sauf celui de 1890, qui a brûlé presque entièrement en 1921. Ils sont rendus publics après 72 ans, le dernier étant celui de 1950.",
        ],
        title: "Existe-t-il des listes nominatives d’autres recensements ?",
      },
    ],
    title: "Le recensement allemand de 1939",
  },
};
