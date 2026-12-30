import type { Glossary } from "./types";

/**
 * The words of the companions of the lexicon, French. Examples come from
 * the demo family Lindner (`packages/core/src/demo/demo.ts`); where an
 * example is made up, its caption says so. Sources quoted from German
 * records stay German, their glosses are French.
 */
export const companionsFr: Pick<Glossary, "companions" | "kit" | "widgets"> = {
  companions: {
    adoption: {
      alt: "Wilhelmine Krause est la mère biologique d’Anna Martha Krause. Carl August et Clara Therese Lindner sont ses parents adoptifs ; la ligne vers eux est en pointillés.",
      caption:
        "Anna Martha a deux couples de parents : sa mère biologique, servante d’après le dossier d’adoption, et les Lindner, qui l’ont accueillie en 1861.",
      labels: { birth: "mère biologique" },
    },
    adressbuch: {
      caption:
        "Voici comment Carl August Lindner pourrait figurer dans l’annuaire de Dresde de 1852 et Paul Wolf dans celui de Breslau de 1912. Le métier et l’adresse viennent de la famille d’exemple, les abréviations sont les abréviations habituelles.",
      text: "[[Lindner, Carl Aug.|Le nom de famille d’abord, puis le prénom, souvent abrégé : Carl August Lindner.]], [[Kaufm.|Kaufmann, commerçant]], [[Pirn. Vorst.|Pirnaische Vorstadt, un quartier de Dresde. En général suivent la rue, le numéro et l’étage.]]\n[[Wolf, Paul|Paul Wolf, de Breslau]], [[Zugschaffn.|Zugschaffner, contrôleur de train aux chemins de fer de l’État]], [[Matthiasstr. 41|Matthiasstraße 41, son domicile]]",
      title: "Lire deux entrées",
    },
    ahnenliste: {
      caption:
        "Les trous dans les numéros sont des ancêtres que personne n’a encore trouvés. 838 et 839 renvoient à 832 et 833. Ce sont les mêmes personnes, parce qu’en 1785 deux petits-enfants de Johann Christoph Lindner se sont mariés.",
      labels: { generation: "Génération" },
      title: "La liste d’ascendance de Sabine Wolf",
    },
    ahnentafel: {
      alt: "Le tableau d’ascendance de Sabine Wolf sur quatre générations. Sabine à gauche avec le numéro 1, à droite ses parents avec 2 et 3, ses grands-parents avec 4 à 7 et ses arrière-grands-parents avec 8 à 15.",
      caption:
        "Le tableau d’ascendance de Sabine Wolf sur quatre générations. Chaque place est remplie ici ; à partir de la cinquième génération, la famille ne connaît plus que la lignée Lindner.",
    },
    aufgebot: {
      caption:
        "Johann Gottlieb Lindner et Maria Rosina Richter se sont mariés le mardi 17 mai 1785. Si les bans ont été lus les trois dimanches juste avant, c’étaient le 1er, le 8 et le 15 mai.",
      labels: { wedding: "Mariage" },
      title: "Les bans avant le mariage de 1785",
    },
    beleg: {
      caption:
        "La citation du baptême de Johann Gottlieb Lindner. Avec ces quatre indications, chacun peut retrouver l’acte.",
      items: [
        "Kirchenbuch Lindenthal, Taufen 1720–1790 | Source",
        "Pfarrarchiv Lindenthal | Dépôt",
        "KB 3 | Cote",
        "S. 112, Nr. 9 | Emplacement dans la source",
      ],
      title: "De quoi se compose une citation",
    },
    cousinOnceRemoved: {
      alt: "Deux lignes descendent des grands-parents. À gauche votre parent, vous et votre enfant ; à droite un oncle ou une tante, votre cousin germain et son enfant. Une ligne en pointillés va de vous à l’enfant de votre cousin, avec la mention neveu au 2e degré.",
      caption:
        "Une génération d’écart change le terme : l’enfant de votre cousin germain est votre neveu au 2e degré. Pour votre enfant, votre cousin germain est un oncle au 2e degré, dans l’autre sens.",
      labels: {
        child: "Votre enfant",
        cousin: "Cousin germain",
        cousinChild: "Enfant du cousin",
        grandparents: "Grands-parents",
        parent: "Parent",
        tie: "Neveu au 2e degré",
        uncle: "Oncle, tante",
        you: "Vous",
      },
    },
    descendants: {
      alt: "Un arbre de points avec les descendants de Johann Christoph Lindner sur onze générations, de lui en haut jusqu’à Johanna et Felix Engelhardt.",
      caption: "",
      choices: ["Tableau de descendance", "Stammtafel", "Lignée paternelle"],
      notes: [
        "Tous les descendants connus sur onze générations, y compris les enfants des filles. Johann Gottlieb et Maria Rosina sont cousins germains, leur fils August Wilhelm descend donc deux fois de Johann Christoph. Le point en pointillés est Anna Martha, la fille adoptive.",
        "Par les fils seulement, c’est-à-dire tous ceux qui ont porté le nom Lindner. Le tableau s’arrête à Walter, tué en 1916, à sa sœur Elsa et à Paul Richard, dont la famille ne connaît pas d’enfants. Les enfants et petits-enfants d’Elsa manquent ici, alors qu’ils descendent des Lindner tout autant.",
        "De Walter Lindner, de père en père, jusqu’à Johann Christoph, sept hommes de 1702 à 1916. Le chromosome Y a pris le même chemin. Leurs mères n’y figurent pas, alors que chacun des sept tenait autant de sa mère que de son père.",
      ],
      title: "Les descendants de Johann Christoph Lindner",
    },
    dnaTest: {
      alt: "Trois générations d’ancêtres sous forme de points. Selon le choix, la lignée des pères, la lignée des mères ou tous les ancêtres sont mis en évidence.",
      caption: "",
      choices: ["ADN-Y", "ADNmt", "ADN autosomal"],
      labels: {
        eighth: "⅛ chacun",
        half: "½ chacun",
        quarter: "¼ chacun",
        you: "Vous",
      },
      notes: [
        "Seul un homme a l’ADN-Y. Il le tient de son père, qui le tenait du sien, toujours le long de la même lignée.",
        "Chaque enfant reçoit l’ADN mitochondrial de sa mère, qui le tient de la sienne. Il suit lui aussi une seule lignée.",
        "L’ADN autosomal vient de tous vos ancêtres : la moitié de chaque parent, en moyenne un quart de chaque grand-parent et un huitième de chaque arrière-grand-parent.",
      ],
      title: "Quel ADN vient de qui",
    },
    fanClub: {
      alt: "Johann Gottlieb Lindner, né en 1758, au centre. Dans l’anneau intérieur ses parents, dans l’anneau du milieu son parrain et sa marraine Carl Friedrich et Anna Dorothea Lindner, dans l’anneau extérieur les voisins Georg Heinrich Richter et Johann Samuel Krause.",
      caption:
        "Le meunier d’en face a été témoin du baptême de Johann Gottlieb en 1758 et était le père de la mariée à ses noces en 1785, où son parrain Carl Friedrich était témoin. De Johann Samuel Krause, l’autre témoin, le registre paroissial ne donne que le nom.",
      labels: {
        family: "Famille",
        father: "Père",
        godfather: "Oncle, parrain",
        godmother: "Tante, marraine",
        godparents: "Parrain et marraine",
        krause: "Johann Krause",
        miller: "Meunier d’en face",
        mother: "Mère",
        neighbor: "Voisin",
        neighbors: "Voisins",
      },
    },
    februar1700: {
      caption:
        "Le dimanche 18 février a été suivi du lundi 1er mars. Onze jours ont été supprimés, parce que 1700 était bissextile dans le calendrier julien et pas dans le grégorien.",
      labels: { gone: "Supprimés :", march: "Mars", next: "Jour suivant" },
      title: "Février 1700 dans les terres protestantes allemandes",
    },
    gedcom: {
      caption:
        "Voici comment un logiciel écrit le baptême de Johann Gottlieb Lindner dans un fichier GEDCOM. Chaque logiciel choisit lui-même des identifiants comme @I9@.",
      text: "[[0|Le niveau. 0 commence un enregistrement, 1 en fait partie, 2 appartient à la ligne du dessus.]] [[@I9@|L’identifiant de la personne. D’autres enregistrements renvoient à elle par cet identifiant.]] [[INDI|individual, une personne]]\n1 [[NAME|Le nom. GEDCOM met le nom de famille entre barres obliques.]] Johann Gottlieb /Lindner/\n1 [[SEX|Le sexe, M pour masculin]] M\n1 [[BIRT|birth, la naissance]]\n2 [[DATE|La date, avec les abréviations anglaises des mois]] 12 MAR 1758\n2 [[PLAC|place, le lieu, du village au pays]] Lindenthal, Amt Lindenthal, Sachsen, Deutschland\n1 [[BAPM|baptism, le baptême]]\n2 DATE 14 MAR 1758\n2 [[SOUR|source, le renvoi vers l’enregistrement de la source]] @S1@\n3 [[PAGE|L’emplacement dans la source]] S. 112, Nr. 9\n1 [[FAMC|family child, la famille dont il est l’enfant]] @F3@\n1 [[FAMS|family spouse, la famille dont il est le mari]] @F5@",
      title: "Johann Gottlieb Lindner dans un fichier GEDCOM",
    },
    gedzip: {
      caption:
        "Le fichier GEDCOM s’appelle toujours gedcom.ged et nomme chaque image par son chemin dans l’archive. Le logiciel choisit les dossiers et les noms de fichiers en dessous.",
      items: [
        "lindner-family.gdz | l’archive, un seul fichier",
        "  gedcom.ged | l’arbre généalogique en GEDCOM 7",
        "  media/",
        "    baptism-1758.jpg",
        "    field-post-letter-1916.jpg",
        "    elsa-lindner.jpg",
      ],
      title: "Ce que contient un fichier GEDZIP",
    },
    geburtsname: {
      alt: "Trois barres à la suite : Renate Brandt de 1938 à 1962, Renate Wolf jusqu’en 1975, Renate Peschel depuis.",
      caption:
        "Renate s’est appelée tour à tour Brandt, Wolf et Peschel. Son nom de naissance Brandt figure dans chaque acte plus tardif après « geb. », née.",
    },
    grossonkel: {
      alt: "Friedrich Wilhelm Brandt et Elsa Marie Lindner avec leurs enfants Hans et Gertrud. Sous Hans viennent Renate et Sabine. Une ligne en pointillés relie Gertrud à Sabine.",
      caption:
        "Gertrud Elsa Brandt est la grand-tante de Sabine et aussi sa marraine.",
      labels: { ge: "1911–1999", tie: "Marraine" },
    },
    halbgeschwister: {
      alt: "Carl August Lindner entre ses deux épouses, Louise Bertha Franke et Clara Therese Neumann. En dessous, Hermann Otto du premier mariage et Paul Richard du second.",
      caption:
        "Louise Bertha est morte de fièvre puerpérale en 1851, quand Hermann Otto avait quatre ans. Carl August s’est remarié, et Paul Richard est né en 1856. Les deux ont le même père et des mères différentes.",
      labels: { tie: "Demi-frères" },
    },
    kirchenbuch: {
      caption:
        "Les transcriptions viennent de la famille d’exemple. Elles sont composées dans la police Wiegel Kurrent ; une main du XVIIIe siècle est moins régulière.",
      items: [
        "Baptêmes, p. 112, n° 9, 14 mars 1758 | d. 14. Martii ist Meister Johann Gottfried Lindners, Schmidts allhier, und Christianen Sophien geb. Bergerin Söhnlein getaufft worden, so den 12. huj. gebohren. Nahmens Johann Gottlieb. Pathen: Carl Friedrich Lindner, des Kindes Vaters Bruder; Anna Dorothea Richterin.",
        "Sépultures, p. 58, 3 mai 1768 | Mstr. Johann Christoph Lindner, alt 66 Jahr.",
        "Mariages, p. 201, n° 3, 17 mai 1785 | Der Junggeselle Johann Gottlieb Lindner mit Jungfer Maria Rosina Richterin; sind Geschwisterkinder, mit hoher Dispensation copuliret.",
      ],
      title: "Trois actes du registre paroissial de Lindenthal",
    },
    latein: {
      caption:
        "Voici comment un prêtre catholique aurait noté le baptême de Johann Gottlieb Lindner. À Lindenthal, le pasteur écrivait en allemand ; son acte se trouve sous « Baptême ».",
      text: "[[Die 14. Martii 1758|Le 14 mars 1758. Le mois est au génitif : Martii, Aprilis, Maii.]] [[baptizatus est|a été baptisé]] [[Joannes Gottlieb|Johann Gottlieb. Les prénoms étaient latinisés quand c’était possible.]], [[filius legitimus|fils légitime]] [[Joannis Godofredi Lindner|de Johann Gottfried Lindner]], [[fabri ferrarii|le forgeron]], et [[Christianae Sophiae natae Berger|et de Christiana Sophia, née Berger]], [[conjugum|époux]]. [[Natus est 12. huius|né le 12 de ce mois]]. [[Patrini|le parrain et la marraine]]: [[Carolus Fridericus Lindner|Carl Friedrich Lindner]] et Anna Dorothea Richter.",
      title: "Un baptême en latin",
    },
    lookalikes: {
      caption:
        "Isolées, elles sont difficiles à distinguer ; dans un mot, le contexte aide. Beaucoup de scripteurs mettent un arc sur le u pour qu’il ne ressemble pas à un n. ſ est le s long.",
      items: ["e n u", "a o", "h ſ f"],
      title: "Les lettres qui se ressemblent",
    },
    mannesstamm: {
      alt: "Sept lignes de vie sur une frise de 1700 à 1920 :",
      caption:
        "Sept Lindner, de père en père, du forgeron du village de Lindenthal au typographe de Dresde. Walter a été tué en 1916 ; la famille ne lui connaît pas d’enfants.",
      labels: {
        aw: "Propriétaire terrien",
        ca: "Commerçant",
        ho: "Imprimeur",
        jc: "Maréchal-ferrant et armurier",
        jg: "Maître forgeron",
        jgl: "Forgeron et marguillier",
        wh: "Typographe",
      },
    },
    mutterlinie: {
      alt: "Quatre lignes de vie sur une frise de 1700 à aujourd’hui, précédées d’une ligne en pointillés sans nom :",
      caption:
        "Quatre femmes, de mère en mère. Avant Hedwig Lorenz, la piste se perd, alors que la lignée paternelle des Lindner dans la même famille remonte jusqu’en 1702. Il y a bien sûr eu des mères avant elle ; leurs noms n’ont simplement pas été transmis.",
      labels: {
        hl: "Arrière-grand-mère",
        iw: "Grand-mère",
        rb: "Mère",
        sw: "Personne de départ",
      },
    },
    ortsfamilienbuch: {
      caption:
        "Les numéros sont inventés, les dates viennent de la famille d’exemple. Les renvois mènent de famille en famille, génération après génération.",
      items: [
        "[101] Lindner, Johann Christoph, maréchal-ferrant et armurier, * v. 1702, † av. 3.5.1768, □ 3.5.1768. ⚭ I 20.1.1728 Anna Rosina Vogel, * calc. 1706, † 1740/42. Enfants : Johann Gottfried * 14.2.1730 → [102], Anna Dorothea * 3.9.1733 → [103]. ⚭ II v. 1742 Maria Elisabeth Kühn, * 12.4.1715, † 2.11.1790. Enfant : Carl Friedrich * 28.6.1744.",
        "[102] Lindner, Johann Gottfried, maître forgeron, * 14.2.1730, ~ 16.2.1730, † 9.1.1801, parents → [101]. ⚭ 8.11.1756 Christiana Sophia Berger, * v. 1735, † 17.10.1795. Enfants : Johann Gottlieb * 12.3.1758 → [104], Johanna Christiana * 5.5.1761, † 19.1.1763 de la variole.",
        "[103] Richter, Georg Heinrich, meunier, * 1728, † apr. 1788. ⚭ 1755 Anna Dorothea Lindner, parents → [101]. Enfant : Maria Rosina * 22.11.1760, ~ 24.11.1760 → [104].",
        "[104] Lindner, Johann Gottlieb, forgeron et marguillier, * 12.3.1758, ~ 14.3.1758, † 30.8.1825, parents → [102]. ⚭ 17.5.1785 Maria Rosina Richter, * 22.11.1760, † 4.4.1831, parents → [103]. Enfants : August Wilhelm * 7.7.1788, Friederike Wilhelmine * 2.2.1791.",
      ],
      labels: {
        legend:
          "* né, ~ baptisé, ⚭ marié, † décédé, □ inhumé. Le numéro entre crochets est celui de la famille. Les dates sont jour, mois, année.",
      },
      title: "Les Lindner tels qu’un Ortsfamilienbuch les listerait",
    },
    passagierliste: {
      alt: "Frise de 1820 à 1940. Les listes de passagers de Hambourg conservées vont de 1850 à 1934 ; le départ d’Emilie en 1848 vient avant. Les listes d’arrivée de New York remontent à 1820.",
      caption:
        "Emilie Auguste Lindner a embarqué à Hambourg en 1848, deux ans avant le début des listes de Hambourg conservées. Elle réapparaît dans le recensement de 1850 à New York.",
      labels: {
        emilie: "Emilie, 1848",
        hamburg: "Listes de Hambourg",
        newYork: "Listes d’arrivée de New York",
      },
    },
    pate: {
      caption:
        "Sur neuf parrains et marraines de la famille d’exemple, huit sont des parents. La neuvième est une amie de la mère.",
      items: [
        "1758 | Johann Gottlieb Lindner | Carl Friedrich Lindner (oncle), Anna Dorothea Richter (tante)",
        "1760 | Maria Rosina Richter | Christiana Sophia Lindner (l’épouse de son oncle)",
        "1788 | August Wilhelm Lindner | Carl Friedrich Lindner (grand-oncle), Johann Gottfried Lindner (grand-père)",
        "1818 | Carl August Lindner | Friederike Wilhelmine Lindner (tante)",
        "1965 | Sabine Wolf | Gertrud Elsa Brandt (grand-tante)",
        "1995 | Felix Engelhardt | Stefan Peschel (oncle), Katrin Albrecht (amie de la mère)",
      ],
      labels: {
        child: "Enfant",
        godparents: "Parrain et marraine",
        year: "Année",
      },
      title: "Les parrains et marraines de la famille d’exemple",
    },
    patronym: {
      caption:
        "Un exemple inventé : sur quatre générations, chaque homme a un autre nom que son père, et l’arrière-petit-fils porte de nouveau le nom de son arrière-grand-père. Les filles recevaient leur propre nom : la fille de Jan s’appelait Jansdatter au Danemark, Jansdotter en Suède.",
      items: [
        "Jan | Hansen | fils de Hans",
        "Peter | Jansen | fils de Jan",
        "Hans | Petersen | fils de Peter",
        "Jan | Hansen | fils de Hans",
      ],
      title: "Un nom pour chaque génération",
    },
    primaerquelle: {
      alt: "Un champ en quatre parties : original et copie en haut, de première main et par ouï-dire sur le côté. La source choisie est un point dans sa partie.",
      caption: "",
      choices: ["Baptême 1758", "Sépulture 1768", "Liste de passagers 1848"],
      labels: {
        copy: "Copie",
        firsthand: "de première main",
        heard: "par ouï-dire",
        original: "Original",
      },
      notes: [
        "Le pasteur a baptisé Johann Gottlieb lui-même et l’a noté. L’acte est un original, et il connaissait le baptême de première main.",
        "L’acte de sépulture est un original. Mais le pasteur tenait l’âge de 66 ans de la famille, et l’année de naissance, vers 1702, en est calculée.",
        "La famille d’exemple a la liste en copie. Emilie a donné elle-même son nom et son âge, ils sont donc de première main.",
      ],
      title: "Deux questions pour trois sources",
    },
    proband: {
      alt: "Quatre générations des familles Brandt et Wolf. Selon le choix, Sabine, Renate ou Hans a le numéro 1, et les numéros des ancêtres changent avec.",
      caption: "",
      choices: ["Sabine", "Renate", "Hans"],
      notes: [
        "Sabine a le numéro 1. Sa mère Renate a le 3, le père de Renate, Hans, le 6, la mère de celui-ci, Elsa, le 13.",
        "Si Renate est la personne principale, elle a le 1 et son père Hans le 2. Sabine n’a pas de numéro, parce qu’elle n’est pas une ancêtre de Renate.",
        "Si Hans est la personne principale, il ne reste que ses parents dans son ascendance, avec 2 et 3.",
      ],
      title: "Qui a le numéro 1",
    },
    proofStandard: {
      caption:
        "Cela ne prouve pas l’année de naissance. Mais chacun peut suivre d’où elle vient et à quel point elle est sûre.",
      items: [
        "Recherche raisonnablement exhaustive | Le registre des baptêmes de Lindenthal n’a aucun Lindner avant 1720, le baptême de Johann Christoph n’y est donc pas.",
        "Citations complètes | L’acte de sépulture du 3 mai 1768 le dit « alt 66 Jahr », âgé de 66 ans, cité avec la page 58.",
        "Analyse | L’acte est un original, mais le pasteur n’a fait qu’entendre l’âge.",
        "Résolution des contradictions | Aucune autre source ne donne d’année de naissance. Si une le faisait, les deux resteraient jusqu’à ce que l’une d’elles puisse s’expliquer.",
        "Conclusion écrite | Une note sur la personne dit comment l’année est obtenue : vers 1702, d’après l’âge donné à la sépulture.",
      ],
      title:
        "Les cinq parties sur un exemple : quand Johann Christoph Lindner est-il né ?",
    },
    quelle: {
      alt: "Huit barres sur une frise de 1700 à 1930, une pour chaque source de la famille d’exemple, sur les années qu’elle couvre.",
      caption:
        "Chaque source ne couvre que ses propres années. Pour le XVIIIe siècle, la famille d’exemple n’a que les registres paroissiaux ; à partir de 1876, il y a l’état civil.",
      labels: {
        baptisms: "RP baptêmes",
        bible: "Bible familiale",
        breslau: "État civil Breslau III",
        burials: "RP sépultures",
        dresden: "État civil Dresden I",
        letter: "Lettre de la poste aux armées",
        marriages: "RP mariages",
        ship: "Liste de passagers",
      },
      title: "Les sources de la famille d’exemple",
    },
    rufname: {
      caption:
        "Le prénom souligné est celui sous lequel la famille les appelait, comme le montrent souvent les actes allemands du XXe siècle.",
      title: "Les prénoms usuels de la famille d’exemple",
    },
    schwaegerschaft: {
      alt: "Hans Brandt et Ilse Winkler avec leurs enfants Renate et Klaus. Klaus vit avec Michael Sommer en partenariat enregistré. Sous Renate se trouve Sabine.",
      caption:
        "Klaus est parent par le sang de Renate et de Sabine. Son partenaire Michael Sommer est leur allié à toutes les deux ; en droit allemand (§ 11 LPartG), cela vaut pour les partenaires enregistrés comme pour les conjoints.",
      labels: { inLaw: "allié", related: "parent par le sang" },
    },
    seitenlinie: {
      alt: "Quatre générations autour de Sabine Wolf. Selon le choix, ses ancêtres ou ses parents collatéraux sont mis en évidence.",
      caption: "",
      choices: ["Ligne directe", "Ligne collatérale"],
      notes: [
        "En ligne directe se trouvent Sabine, sa mère, ses grands-parents et arrière-grands-parents. Chacun descend du suivant.",
        "En ligne collatérale se trouvent sa grand-tante Gertrud, son oncle Klaus et son demi-frère Stefan. Ils partagent des ancêtres avec Sabine.",
      ],
      title: "Les lignes directe et collatérale de Sabine",
    },
    stiefeltern: {
      alt: "Renate Brandt entre ses deux maris, Dieter Wolf et Jürgen Peschel. En dessous, Sabine du premier mariage et Stefan du second. Une ligne en pointillés relie Jürgen à Sabine.",
      caption:
        "Jürgen Peschel a épousé la mère de Sabine quand Sabine avait dix ans. D’après les notes de la famille d’exemple, elle l’appelle toujours son père.",
      labels: { tie: "Beau-père" },
    },
    taufe: {
      caption:
        "L’acte enregistre le baptême et, au passage, la naissance. Les deux dates ont leur place dans l’arbre comme événements distincts.",
      text: "[[d. 14. Martii|le 14 mars ; le pasteur écrivait le mois en latin]] ist [[Meister|maître artisan]] Johann Gottfried Lindners, [[Schmidts allhier|forgeron de ce lieu]], und [[Christianen Sophien geb. Bergerin|Christiana Sophia, née Berger. Les noms de famille des femmes prenaient souvent la terminaison -in.]] [[Söhnlein|petit fils]] [[getaufft worden|a été baptisé]], [[so den 12. huj. gebohren|qui est né le 12 de ce mois, deux jours avant le baptême. huj. est l’abréviation du latin huius.]]. [[Nahmens|du nom de]] Johann Gottlieb. [[Pathen|Parrain et marraine]]: Carl Friedrich Lindner, [[des Kindes Vaters Bruder|le frère du père de l’enfant]]; Anna Dorothea Richterin.",
      title: "Un acte de baptême de 1758",
    },
    toterPunkt: {
      alt: "Quatorze ancêtres de Sabine Wolf dont personne ne connaît les parents, par année de naissance de 1702 à 1886.",
      caption:
        "L’une des lignées de Sabine s’arrête à chacun de ces quatorze ancêtres. Pour Martha Seidel, il y a une piste : d’après Gerda, elle venait d’un village près d’Oels, et personne n’y a encore cherché.",
      labels: { open: "Piste : Oels" },
    },
    transkription: {
      caption:
        "La lettre telle qu’elle figure dans la famille d’exemple, composée dans la police Wiegel Kurrent ; la transcription garde chaque mot. En français : « Chère Madame Lindner, c’est le cœur lourd que je dois vous écrire que votre Walter est tombé le matin du 9 mars devant Vaux. Il n’a pas souffert. Nous l’avons enterré derrière la ligne. Je vous envoie sa montre et la photo d’Elsa. Votre dévoué Alfred Kunze »",
      items: [
        "Lettre de la poste aux armées à Ida Lindner, feuillet 1 | Liebe Frau Lindner, schweren Herzens muss ich Ihnen schreiben, dass Ihr Walter am Morgen des 9. März vor Vaux gefallen ist. Er hat nicht gelitten. Wir haben ihn hinter der Linie begraben. Seine Uhr und das Bild von Elsa schicke ich Ihnen mit. Ihr ergebener Alfred Kunze",
      ],
      title: "La lettre d’Alfred Kunze, mars 1916",
    },
    trauzeuge: {
      alt: "Johann Gottlieb Lindner et Maria Rosina Richter en haut, en dessous les trois personnes présentes au mariage : Carl Friedrich Lindner, Georg Heinrich Richter et Johann Samuel Krause.",
      caption:
        "Seul le nom de Johann Samuel Krause figure dans le registre paroissial. Dans Urahn, il fait quand même partie du mariage, sans avoir sa propre personne dans l’arbre.",
      labels: {
        bride: "Mariée",
        cf: "Témoin",
        gh: "Père de la mariée",
        groom: "Marié",
        krause: "Voisin, nom seulement",
      },
      title: "Le mariage du 17 mai 1785",
    },
    volkszaehlung: {
      alt: "Les recensements américains tous les dix ans de 1790 à 1960. Jusqu’en 1840, ils ne nomment que le chef de foyer, celui de 1890 est perdu, celui de 1960 encore fermé.",
      caption:
        "Depuis 1850, le recensement américain nomme chaque personne du foyer, et dans ce premier recensement figure Emilie Auguste Lindner. Un recensement est rendu public après 72 ans.",
      labels: {
        closed: "1960 fermé",
        emilie: "Emilie, 1850",
        heads: "chefs de foyer seuls",
        lost: "1890 brûlé",
      },
    },
  },
  kit: {
    hint: "Touchez un mot souligné pour voir ce qu’il veut dire ici.",
    kurrent: ["En Kurrent", "Transcrit"],
    years: {
      about: "v.",
      after: "apr.",
      before: "av.",
      calculated: "calc.",
      estimated: "est.",
    },
  },
  widgets: {
    dates: {
      alt: "Frise avec une barre du {from} au {to}.",
      day: "Urahn la classe au {from}.",
      form: {
        chips: [
          { label: "vers 1702", values: { date: "vers 1702" } },
          {
            label: "avant le 3 mai 1768",
            values: { date: "avant le 3 mai 1768" },
          },
          {
            label: "entre 1740 et 1742",
            values: { date: "entre 1740 et 1742" },
          },
          { label: "calculée 1706", values: { date: "calculée 1706" } },
          { label: "après 1788", values: { date: "après 1788" } },
        ],
        chipsLabel: "Dates de la famille d’exemple",
        fields: { date: "Date telle que la source l’indique" },
        title: "Saisir une date approximative",
      },
      gedcom: "En GEDCOM : {gedcom}",
      invalid:
        "Ce champ ne peut pas lire cette date. Essayez « vers 1702 », « avant le 3 mai 1768 » ou « entre 1740 et 1742 ».",
      kinds: {
        about: "Une année approximative. Urahn la classe dans cette année.",
        after:
          "Après une date. Combien de temps après reste ouvert ; Urahn compte jusqu’à 25 ans.",
        before:
          "Avant une date. Combien de temps avant reste ouvert ; Urahn compte jusqu’à 25 ans.",
        between: "Un moment entre deux dates.",
        calculated: "Une date calculée, par exemple à partir d’un âge.",
        estimated: "Une date estimée qu’aucune source ne donne.",
        exact: "Une date exacte.",
        period: "Une période, par exemple pour un lieu de résidence.",
      },
      range: "Urahn la classe entre le {from} et le {to}.",
    },
    doubling: {
      alt: "{count} points, un pour chaque ancêtre de cette génération.",
      form: {
        fields: { generations: "Générations en arrière" },
        title: "Combien d’ancêtres ?",
      },
      more: "C’est plus de personnes qu’il n’en vit aujourd’hui. Les mêmes ancêtres occupent donc de nombreuses places, et c’est l’implexe.",
      result:
        "{generations} générations en arrière, vers {year}, chacun a sur le papier {count} ancêtres.",
      resultOne:
        "Une génération en arrière, vers {year}, chacun a sur le papier {count} ancêtres.",
      total: "Toutes les générations jusque-là ont ensemble {total} places.",
    },
    kekule: {
      demo: "Dans l’ascendance de Sabine, c’est {name}.",
      form: {
        chips: [
          { label: "6 · Hans Brandt", values: { number: "6" } },
          { label: "27 · Ida Marie Hoffmann", values: { number: "27" } },
          { label: "104 · August Wilhelm Lindner", values: { number: "104" } },
          {
            label: "838 · Johann Christoph Lindner",
            values: { number: "838" },
          },
        ],
        chipsLabel: "Numéros de l’ascendance de Sabine",
        fields: { number: "Numéro Sosa" },
        title: "Chercher un numéro",
      },
      tree: {
        father: "Père",
        mother: "Mère",
        person: "Personne de départ",
        skipped: "… {count} générations …",
      },
      treeAlt:
        "Un arbre du numéro 1 jusqu’au numéro {n}, génération par génération, avec les noms de l’ascendance de Sabine quand ils sont connus.",
      twice: "La même personne a aussi {numbers}.",
    },
    kinship: {
      alt: "Deux lignes descendent des ancêtres communs. Générations jusqu’à vous : {up}, jusqu’à l’autre personne : {down}. Pour vous, c’est : {term}.",
      collateral:
        "Parenté en ligne collatérale, degré {degree} selon le comput du droit civil (comme au § 1589 du Code civil allemand).",
      common: "ancêtres communs",
      direct:
        "Parenté en ligne directe, degré {degree} selon le comput du droit civil (comme au § 1589 du Code civil allemand).",
      form: {
        chips: [
          {
            label: "Cousine germaine",
            values: { down: "2", sex: "F", up: "2" },
          },
          { label: "Grand-oncle", values: { down: "1", sex: "M", up: "3" } },
          {
            label: "Neveu au 2e degré",
            values: { down: "3", sex: "M", up: "2" },
          },
          {
            label: "Arrière-grand-mère",
            values: { down: "0", sex: "F", up: "3" },
          },
        ],
        chipsLabel: "Exemples",
        fields: {
          down: "De là vers le bas",
          sex: "L’autre personne est",
          up: "De vous vers le haut",
        },
        intro:
          "Comptez les générations de vous jusqu’aux ancêtres que vous avez en commun, et de là jusqu’à l’autre personne.",
        options: { F: "une femme", M: "un homme" },
        title: "Calculer un lien de parenté",
      },
      result: "{term}",
      self: "Avec 0 et 0, c’est vous.",
      you: "Vous",
    },
    names: {
      different:
        "« {a} » et « {b} » ont des codes différents. Une recherche par le son ne trouve pas l’un par l’autre.",
      form: {
        chips: [
          {
            label: "Lindner, Lindtner",
            values: { a: "Lindner", b: "Lindtner" },
          },
          { label: "Meier, Mayr", values: { a: "Meier", b: "Mayr" } },
          { label: "Krause, Kraus", values: { a: "Krause", b: "Kraus" } },
          {
            label: "Hoffmann, Hofmann",
            values: { a: "Hoffmann", b: "Hofmann" },
          },
          { label: "Brandt, Berndt", values: { a: "Brandt", b: "Berndt" } },
        ],
        chipsLabel: "Exemples",
        fields: { a: "Un nom", b: "Un autre" },
        title: "Deux noms se prononcent-ils de la même façon ?",
      },
      how: "C’est la phonétique de Cologne (Kölner Phonetik), faite pour les noms allemands. Chaque lettre reçoit un chiffre, les chiffres répétés comptent une fois, et le 0 des voyelles tombe, sauf au début.",
      same: "« {a} » et « {b} » ont le même code, {code}. Chercher l’un trouve aussi l’autre.",
    },
    register: {
      archive:
        "Le {kind} de {year} a plus de {years} ans, il se trouve donc aux archives.",
      early:
        "En {year}, l’état civil n’existait pas encore, sauf à l’ouest du Rhin, où les registres remontent à l’époque française, vers 1798. Cherchez dans le registre paroissial.",
      form: {
        chips: [
          {
            label: "Naissance 1907, Kurt Wolf",
            values: { kind: "birth", year: "1907" },
          },
          {
            label: "Mariage 1962, Dieter et Renate",
            values: { kind: "marriage", year: "1962" },
          },
          {
            label: "Décès 1945, Friedrich Wilhelm Brandt",
            values: { kind: "death", year: "1945" },
          },
        ],
        chipsLabel: "Exemples de la famille d’exemple",
        fields: { kind: "Acte", year: "Année" },
        options: { birth: "Naissance", death: "Décès", marriage: "Mariage" },
        title: "Où se trouve le registre allemand ?",
      },
      invalid: "Saisissez une année de 1500 à l’année en cours.",
      kinds: {
        birth: "registre des naissances",
        death: "registre des décès",
        marriage: "registre des mariages",
      },
      office:
        "Le {kind} de {year} reste au bureau d’état civil pendant {years} ans, jusqu’en {until}.",
      prussia:
        "En 1874 et 1875, il n’y avait de bureaux d’état civil qu’en Prusse ; dans le reste du Reich, à partir de 1876.",
      where:
        "Demandez d’abord aux archives de la ville ou de l’arrondissement ; le bureau d’état civil sait où il a envoyé ses registres. Pour les anciens territoires de l’Est, ce sont le plus souvent les archives d’État polonaises.",
      who: "Jusque-là, les actes sont délivrés à la personne, à son conjoint, à ses ascendants et descendants, et aux autres seulement avec un intérêt légitime.",
    },
    school: {
      alt: "Frise des écritures enseignées dans les écoles allemandes de 1890 à 1960, avec une marque à l’année scolaire {start}.",
      bands: ["Kurrent", "Sütterlin en Prusse", "Sütterlin", "Écriture latine"],
      form: {
        chips: [
          { label: "Kurt Wolf, 1907", values: { year: "1907" } },
          { label: "Gerda Pietsch, 1910", values: { year: "1910" } },
          { label: "Renate Brandt, 1938", values: { year: "1938" } },
        ],
        chipsLabel: "Dans la famille d’exemple",
        fields: { year: "Année de naissance" },
        note: "Kurt Wolf et Gerda Pietsch ont tous deux grandi à Breslau, qui faisait partie de la Prusse. Lui a encore appris le Kurrent, elle déjà le Sütterlin.",
        title: "Quelle écriture quelqu’un a-t-il apprise à l’école ?",
      },
      invalid: "Saisissez une année de naissance entre 1850 et 2020.",
      kurrent:
        "À l’école, les enfants apprenaient le Kurrent allemand, et en général aussi l’écriture latine quelques années plus tard.",
      latin:
        "À l’école, les enfants apprenaient l’écriture latine, la règle partout depuis l’année scolaire 1941/42.",
      start: "Né en {year}, entré à l’école vers {start}.",
      suetterlin:
        "À partir de 1935, tous les enfants du Reich apprenaient le Sütterlin.",
      suetterlinPrussia:
        "En Prusse, les enfants apprenaient le Sütterlin à partir de 1915 ; dans d’autres États allemands, souvent encore le Kurrent.",
      switched:
        "À partir de l’année scolaire 1941/42, tout le monde apprenait l’écriture latine, cette classe d’âge dans sa {grade}e année d’école.",
    },
    sources: {
      abroad: {
        countries: [
          { from: 1792, name: "France" },
          { from: 1796, name: "Belgique" },
          { from: 1811, name: "Pays-Bas" },
          { from: 1837, name: "Angleterre et pays de Galles" },
          { from: 1855, name: "Écosse" },
          { from: 1864, name: "Irlande" },
          { from: 1866, name: "Italie" },
          { from: 1876, name: "Suisse" },
        ],
        none: "Ailleurs en Europe aussi, seules les Églises tenaient des registres.",
        some: "Des registres d’état civil existaient déjà dans ces pays : {list}.",
      },
      ahnenpass:
        "Les autorités exigeaient la preuve d’une « ascendance aryenne ». Celles et ceux qui ne pouvaient pas la fournir étaient exclus et persécutés. Les Ahnenpass que beaucoup de familles ont encore datent de ces années.",
      census1939:
        "Le recensement du 17 mai 1939 posait la question des grands-parents juifs. Les fiches des personnes juives sont aux Archives fédérales allemandes ; pour beaucoup, elles sont l’une des dernières traces.",
      calendar: {
        gregorian: "Grégorien, dans toute l’Allemagne depuis 1700.",
        julian: "Julien, partout.",
        mixed:
          "Grégorien dans les régions catholiques, encore julien dans les protestantes.",
      },
      census: {
        closed: "Le recensement de {census} ne sera rendu public qu’en {open}.",
        heads: "Le recensement de {census} ne nomme que le chef de foyer.",
        lost: "Le recensement de 1890 a presque entièrement brûlé en 1921.",
        names: "Le recensement de {census} nomme chaque personne du foyer.",
      },
      church: {
        before: "Avant 1563, conservés seulement dans quelques paroisses.",
        most: "Dans presque chaque paroisse, avec baptêmes, mariages et sépultures.",
        some: "Dans beaucoup de paroisses, même si certains registres ont brûlé pendant la guerre de Trente Ans.",
      },
      civil: {
        all: "Dans tout le Reich depuis 1876, avec naissances, mariages et décès.",
        none: "N’existait pas encore.",
        prussia: "En Prusse depuis le 1er octobre 1874.",
        rhine: "Seulement à l’ouest du Rhin, depuis l’époque française.",
      },
      form: {
        chips: [
          {
            label: "1730, naissance de Johann Gottfried",
            values: { year: "1730" },
          },
          { label: "1848, Emilie émigre", values: { year: "1848" } },
          { label: "1907, naissance de Kurt Wolf", values: { year: "1907" } },
        ],
        chipsLabel: "Années de la famille d’exemple",
        fields: { year: "Année" },
        title: "Quelles sources allemandes existent pour une année ?",
      },
      invalid: "Saisissez une année de 1500 à l’année en cours.",
      names: {
        abroad: "Ailleurs",
        ahnenpass: "Époque nazie",
        census1939: "Recensement de 1939",
        calendar: "Calendrier",
        census: "Recensement américain",
        church: "Registre paroissial",
        civil: "État civil",
        script: "Écriture",
        ships: "Émigration",
      },
      script: {
        kurrent:
          "Allemand le plus souvent en Kurrent, actes catholiques souvent en latin.",
        latin: "Écriture latine, depuis l’année scolaire 1941/42.",
      },
      ships: {
        before:
          "Les listes de passagers de Hambourg ne sont conservées qu’à partir de 1850. Cherchez dans les listes d’arrivée américaines.",
        hamburg:
          "Les listes de passagers de Hambourg de 1850 à 1934 sont conservées.",
      },
    },
    urahn: {
      and: "et",
      count: "À cette génération, chacun a {count} places dans son ascendance.",
      demo: "Pour Sabine Wolf, la famille d’exemple y connaît {names}.",
      form: {
        fields: { generations: "Générations en arrière" },
        title: "Combien d’« arrière » faut-il pour un ancêtre ?",
      },
      none: "Pour Sabine Wolf, la famille d’exemple n’y connaît personne.",
      short: "En plus court : {short}",
    },
  },
};
