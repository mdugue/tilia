import type { Glossary } from "./types";

/**
 * The words of the companions of the lexicon, English. Examples come from
 * the demo family Lindner (`packages/core/src/demo/demo.ts`); where an
 * example is made up, its caption says so. Sources quoted from German
 * records stay German, their glosses are English.
 */
export const companionsEn: Pick<Glossary, "companions" | "kit" | "widgets"> = {
  companions: {
    adoption: {
      alt: "Wilhelmine Krause is the birth mother of Anna Martha Krause. Carl August and Clara Therese Lindner are her adoptive parents; the line to them is dashed.",
      caption:
        "Anna Martha has two sets of parents: her birth mother, a maidservant according to the adoption file, and the Lindners, who took her in in 1861.",
      labels: { birth: "birth mother" },
    },
    adressbuch: {
      caption:
        "This is how Carl August Lindner might appear in the Dresden directory of 1852 and Paul Wolf in the Breslau one of 1912. Trade and address come from the demo family, the abbreviations are the usual ones.",
      text: "[[Lindner, Carl Aug.|Surname first, then the given name, often shortened: Carl August Lindner.]], [[Kaufm.|Kaufmann, merchant]], [[Pirn. Vorst.|Pirnaische Vorstadt, a district of Dresden. Usually the street, house number and floor follow.]]\n[[Wolf, Paul|Paul Wolf of Breslau]], [[Zugschaffn.|Zugschaffner, train conductor with the state railway]], [[Matthiasstr. 41|Matthiasstraße 41, his home]]",
      title: "Reading two entries",
    },
    ahnenliste: {
      caption:
        "The gaps in the numbers are ancestors nobody has found yet. 838 and 839 point back to 832 and 833. They are the same people, because in 1785 two grandchildren of Johann Christoph Lindner married each other.",
      labels: { generation: "Generation" },
      title: "Sabine Wolf's ancestor list",
    },
    ahnentafel: {
      alt: "Sabine Wolf's ahnentafel over four generations. Sabine on the left with number 1, to the right her parents with 2 and 3, her grandparents with 4 to 7 and her great-grandparents with 8 to 15.",
      caption:
        "Sabine Wolf's ahnentafel over four generations. Every place is filled here; from the fifth generation on, the family only knows the Lindner line.",
    },
    aufgebot: {
      caption:
        "Johann Gottlieb Lindner and Maria Rosina Richter married on Tuesday, 17 May 1785. If the banns were read on the three Sundays just before, that was 1, 8 and 15 May.",
      labels: { wedding: "Wedding" },
      title: "The banns before the wedding in 1785",
    },
    beleg: {
      caption:
        "The citation for Johann Gottlieb Lindner's baptism. With these four details anyone can find the entry again.",
      items: [
        "Kirchenbuch Lindenthal, Taufen 1720–1790 | Source",
        "Pfarrarchiv Lindenthal | Archive",
        "KB 3 | Call number",
        "S. 112, Nr. 9 | Where in the source",
      ],
      title: "What a citation is made of",
    },
    cousinOnceRemoved: {
      alt: "Two lines lead down from the grandparents. On the left your parent, you and your child; on the right an uncle or aunt, your cousin and their child. A dashed line from you to your cousin's child reads first cousin once removed.",
      caption:
        "One generation apart turns a first cousin into a first cousin once removed. Your cousin is the same to your child: once removed, in the other direction.",
      labels: {
        child: "Your child",
        cousin: "First cousin",
        cousinChild: "Cousin's child",
        grandparents: "Grandparents",
        parent: "Parent",
        tie: "Once removed",
        uncle: "Uncle, aunt",
        you: "You",
      },
    },
    descendants: {
      alt: "A tree of dots with the descendants of Johann Christoph Lindner over eleven generations, from him at the top down to Johanna and Felix Engelhardt.",
      caption: "",
      choices: ["Descendant chart", "Stammtafel", "Male line"],
      notes: [
        "All known descendants over eleven generations, the daughters' children included. Johann Gottlieb and Maria Rosina are first cousins, so their son August Wilhelm descends from Johann Christoph twice. The dashed dot is Anna Martha, the adopted daughter.",
        "Through the sons only, that is everyone who carried the name Lindner. The chart ends with Walter, killed in 1916, his sister Elsa and Paul Richard, of whose children the family knows nothing. Elsa's children and grandchildren are missing here, though they descend from the Lindners just the same.",
        "From Walter Lindner back father by father to Johann Christoph, seven men from 1702 to 1916. The Y chromosome took the same path. Their mothers don't appear in it, though each of the seven got as much from his mother as from his father.",
      ],
      title: "The descendants of Johann Christoph Lindner",
    },
    dnaTest: {
      alt: "Three generations of ancestors as dots. Depending on the choice, the line of fathers, the line of mothers or all ancestors are highlighted.",
      caption: "",
      choices: ["Y-DNA", "mtDNA", "Autosomal DNA"],
      labels: {
        eighth: "⅛ each",
        half: "½ each",
        quarter: "¼ each",
        you: "You",
      },
      notes: [
        "Only a man has Y-DNA. He has it from his father, who had it from his, always along the same line.",
        "Every child gets mitochondrial DNA from its mother, who has it from hers. It too follows a single line.",
        "Autosomal DNA comes from all your ancestors: half from each parent, on average a quarter from each grandparent and an eighth from each great-grandparent.",
      ],
      title: "Which DNA comes from whom",
    },
    fanClub: {
      alt: "Johann Gottlieb Lindner, born 1758, in the centre. In the inner ring his parents, in the middle ring his godparents Carl Friedrich and Anna Dorothea Lindner, in the outer ring the neighbours Georg Heinrich Richter and Johann Samuel Krause.",
      caption:
        "The miller across the road witnessed Johann Gottlieb's baptism in 1758 and was the bride's father at his wedding in 1785, where his godfather Carl Friedrich was a witness. Of Johann Samuel Krause, the other witness, the church book gives only the name.",
      labels: {
        family: "Family",
        father: "Father",
        godfather: "Uncle, godfather",
        godmother: "Aunt, godmother",
        godparents: "Godparents",
        krause: "Johann Krause",
        miller: "Miller opposite",
        mother: "Mother",
        neighbor: "Neighbour",
        neighbors: "Neighbours",
      },
    },
    februar1700: {
      caption:
        "Sunday, 18 February, was followed by Monday, 1 March. Eleven days were dropped, because 1700 was a leap year in the Julian calendar and not in the Gregorian one.",
      labels: { gone: "Dropped:", march: "March", next: "Next day" },
      title: "February 1700 in the Protestant German lands",
    },
    gedcom: {
      caption:
        "This is how a program writes Johann Gottlieb Lindner's baptism into a GEDCOM file. Each program picks identifiers such as @I9@ itself.",
      text: "[[0|The level. 0 starts a record, 1 belongs to it, 2 to the line above.]] [[@I9@|The person's identifier. Other records point to the person with it.]] [[INDI|individual, a person]]\n1 [[NAME|The name. GEDCOM puts the surname between slashes.]] Johann Gottlieb /Lindner/\n1 [[SEX|Sex, M for male]] M\n1 [[BIRT|birth]]\n2 [[DATE|The date, with English month abbreviations]] 12 MAR 1758\n2 [[PLAC|place, from village to country]] Lindenthal, Amt Lindenthal, Sachsen, Deutschland\n1 [[BAPM|baptism]]\n2 DATE 14 MAR 1758\n2 [[SOUR|source, the pointer to the source record]] @S1@\n3 [[PAGE|Where in the source]] S. 112, Nr. 9\n1 [[FAMC|family child, the family he is a child in]] @F3@\n1 [[FAMS|family spouse, the family he is a husband in]] @F5@",
      title: "Johann Gottlieb Lindner in a GEDCOM file",
    },
    gedzip: {
      caption:
        "The GEDCOM file is always called gedcom.ged and names every picture by its path in the archive. The program chooses the folders and file names below it.",
      items: [
        "lindner-family.gdz | the archive, one single file",
        "  gedcom.ged | the family tree in GEDCOM 7",
        "  media/",
        "    baptism-1758.jpg",
        "    field-post-letter-1916.jpg",
        "    elsa-lindner.jpg",
      ],
      title: "What is inside a GEDZIP file",
    },
    geburtsname: {
      alt: "Three bars in a row: Renate Brandt from 1938 to 1962, Renate Wolf until 1975, Renate Peschel since then.",
      caption:
        "Renate was called Brandt, Wolf and Peschel in turn. Her maiden name Brandt appears in every later certificate after “geb.”, née.",
    },
    grossonkel: {
      alt: "Friedrich Wilhelm Brandt and Elsa Marie Lindner with their children Hans and Gertrud. Below Hans come Renate and Sabine. A dashed line joins Gertrud to Sabine.",
      caption:
        "Gertrud Elsa Brandt is Sabine's great-aunt and also her godmother.",
      labels: { ge: "1911–1999", tie: "Godmother" },
    },
    halbgeschwister: {
      alt: "Carl August Lindner between his two wives, Louise Bertha Franke and Clara Therese Neumann. Below, Hermann Otto from the first marriage and Paul Richard from the second.",
      caption:
        "Louise Bertha died of childbed fever in 1851, when Hermann Otto was four. Carl August married again, and Paul Richard was born in 1856. The two have the same father and different mothers.",
      labels: { tie: "Half-brothers" },
    },
    kirchenbuch: {
      caption:
        "The transcripts come from the demo family. They are set in the typeface Wiegel Kurrent; an 18th-century hand is less even.",
      items: [
        "Baptisms, p. 112, no. 9, 14 March 1758 | d. 14. Martii ist Meister Johann Gottfried Lindners, Schmidts allhier, und Christianen Sophien geb. Bergerin Söhnlein getaufft worden, so den 12. huj. gebohren. Nahmens Johann Gottlieb. Pathen: Carl Friedrich Lindner, des Kindes Vaters Bruder; Anna Dorothea Richterin.",
        "Burials, p. 58, 3 May 1768 | Mstr. Johann Christoph Lindner, alt 66 Jahr.",
        "Marriages, p. 201, no. 3, 17 May 1785 | Der Junggeselle Johann Gottlieb Lindner mit Jungfer Maria Rosina Richterin; sind Geschwisterkinder, mit hoher Dispensation copuliret.",
      ],
      title: "Three entries from the Lindenthal church book",
    },
    latein: {
      caption:
        "This is how a Catholic priest would have recorded Johann Gottlieb Lindner's baptism. In Lindenthal the pastor wrote in German; his entry is under “Baptism”.",
      text: "[[Die 14. Martii 1758|On 14 March 1758. The month is in the genitive: Martii, Aprilis, Maii.]] [[baptizatus est|was baptised]] [[Joannes Gottlieb|Johann Gottlieb. Given names were latinised where possible.]], [[filius legitimus|legitimate son]] [[Joannis Godofredi Lindner|of Johann Gottfried Lindner]], [[fabri ferrarii|the blacksmith]], et [[Christianae Sophiae natae Berger|and of Christiana Sophia, née Berger]], [[conjugum|a married couple]]. [[Natus est 12. huius|born on the 12th of this month]]. [[Patrini|the godparents]]: [[Carolus Fridericus Lindner|Carl Friedrich Lindner]] et Anna Dorothea Richter.",
      title: "A baptism in Latin",
    },
    lookalikes: {
      caption:
        "On their own they are hard to tell apart; in a word the context helps. Many writers put an arc over the u so that it doesn't look like an n. ſ is the long s.",
      items: ["e n u", "a o", "h ſ f"],
      title: "Letters that look alike",
    },
    mannesstamm: {
      alt: "Seven lifelines on a timeline from 1700 to 1920:",
      caption:
        "Seven Lindners, father by father, from the village smith in Lindenthal to the typesetter in Dresden. Walter was killed in 1916; the family knows of no children of his.",
      labels: {
        aw: "Landowner",
        ca: "Merchant",
        ho: "Printer",
        jc: "Farrier and armourer",
        jg: "Master smith",
        jgl: "Smith and churchwarden",
        wh: "Typesetter",
      },
    },
    mutterlinie: {
      alt: "Four lifelines on a timeline from 1700 to today, with a dashed line without a name before them:",
      caption:
        "Four women, mother by mother. Before Hedwig Lorenz the trail goes cold, while the Lindner male line in the same family reaches back to 1702. There were mothers before her, of course; their names just weren't passed down.",
      labels: {
        hl: "Great-grandmother",
        iw: "Grandmother",
        rb: "Mother",
        sw: "Starting person",
      },
    },
    ortsfamilienbuch: {
      caption:
        "The numbers are made up, the dates come from the demo family. The cross-references take you from family to family, generation by generation.",
      items: [
        "[101] Lindner, Johann Christoph, farrier and armourer, * c. 1702, † before 3.5.1768, □ 3.5.1768. ⚭ I 20.1.1728 Anna Rosina Vogel, * calc. 1706, † 1740/42. Children: Johann Gottfried * 14.2.1730 → [102], Anna Dorothea * 3.9.1733 → [103]. ⚭ II c. 1742 Maria Elisabeth Kühn, * 12.4.1715, † 2.11.1790. Child: Carl Friedrich * 28.6.1744.",
        "[102] Lindner, Johann Gottfried, master smith, * 14.2.1730, ~ 16.2.1730, † 9.1.1801, parents → [101]. ⚭ 8.11.1756 Christiana Sophia Berger, * c. 1735, † 17.10.1795. Children: Johann Gottlieb * 12.3.1758 → [104], Johanna Christiana * 5.5.1761, † 19.1.1763 of smallpox.",
        "[103] Richter, Georg Heinrich, miller, * 1728, † after 1788. ⚭ 1755 Anna Dorothea Lindner, parents → [101]. Child: Maria Rosina * 22.11.1760, ~ 24.11.1760 → [104].",
        "[104] Lindner, Johann Gottlieb, smith and churchwarden, * 12.3.1758, ~ 14.3.1758, † 30.8.1825, parents → [102]. ⚭ 17.5.1785 Maria Rosina Richter, * 22.11.1760, † 4.4.1831, parents → [103]. Children: August Wilhelm * 7.7.1788, Friederike Wilhelmine * 2.2.1791.",
      ],
      labels: {
        legend:
          "* born, ~ baptised, ⚭ married, † died, □ buried. The number in square brackets is the family's number. Dates are day, month, year.",
      },
      title: "The Lindners as an Ortsfamilienbuch would list them",
    },
    passagierliste: {
      alt: "Timeline from 1820 to 1940. The surviving Hamburg passenger lists run from 1850 to 1934; Emilie's departure in 1848 comes before them. The New York arrival lists go back to 1820.",
      caption:
        "Emilie Auguste Lindner sailed from Hamburg in 1848, two years before the surviving Hamburg lists begin. She turns up again in the 1850 census of New York.",
      labels: {
        emilie: "Emilie, 1848",
        hamburg: "Hamburg lists",
        newYork: "New York arrival lists",
      },
    },
    pate: {
      caption:
        "Of nine godparents in the demo family, eight are relatives. The ninth is a friend of the mother.",
      items: [
        "1758 | Johann Gottlieb Lindner | Carl Friedrich Lindner (uncle), Anna Dorothea Richter (aunt)",
        "1760 | Maria Rosina Richter | Christiana Sophia Lindner (her uncle's wife)",
        "1788 | August Wilhelm Lindner | Carl Friedrich Lindner (great-uncle), Johann Gottfried Lindner (grandfather)",
        "1818 | Carl August Lindner | Friederike Wilhelmine Lindner (aunt)",
        "1965 | Sabine Wolf | Gertrud Elsa Brandt (great-aunt)",
        "1995 | Felix Engelhardt | Stefan Peschel (uncle), Katrin Albrecht (friend of the mother)",
      ],
      labels: { child: "Child", godparents: "Godparents", year: "Year" },
      title: "Godparents in the demo family",
    },
    patronym: {
      caption:
        "A made-up example: over four generations each man has a different surname from his father, and the great-grandson is named like his great-grandfather again. Daughters got names of their own: Jan's daughter was Jansdatter in Denmark, Jansdotter in Sweden.",
      items: [
        "Jan | Hansen | son of Hans",
        "Peter | Jansen | son of Jan",
        "Hans | Petersen | son of Peter",
        "Jan | Hansen | son of Hans",
      ],
      title: "A surname for every generation",
    },
    primaerquelle: {
      alt: "A field in four parts: original and copy across the top, first-hand and hearsay down the side. The chosen source sits as a dot in its part.",
      caption: "",
      choices: ["Baptism 1758", "Burial 1768", "Passenger list 1848"],
      labels: {
        copy: "Copy",
        firsthand: "first-hand",
        heard: "hearsay",
        original: "Original",
      },
      notes: [
        "The pastor baptised Johann Gottlieb himself and wrote it down. The entry is an original, and he knew of the baptism first-hand.",
        "The burial entry is an original. But the pastor heard the age of 66 from the family, and the birth year of about 1702 is worked out from it.",
        "The demo family has the list as a copy. Emilie gave her name and age herself, so they are first-hand.",
      ],
      title: "Two questions for three sources",
    },
    proband: {
      alt: "Four generations of the Brandt and Wolf families. Depending on the choice, Sabine, Renate or Hans has number 1, and the ancestors' numbers change with it.",
      caption: "",
      choices: ["Sabine", "Renate", "Hans"],
      notes: [
        "Sabine has number 1. Her mother Renate has 3, Renate's father Hans 6, his mother Elsa 13.",
        "If Renate is the home person, she has 1 and her father Hans 2. Sabine has no number, because she is not Renate's ancestor.",
        "If Hans is the home person, only his parents are left in his ahnentafel, with 2 and 3.",
      ],
      title: "Who has number 1",
    },
    proofStandard: {
      caption:
        "That doesn't prove the birth year. But anyone can follow where it comes from and how certain it is.",
      items: [
        "Reasonably exhaustive search | The Lindenthal baptism book has no Lindner before 1720, so Johann Christoph's baptism isn't there.",
        "Complete citations | The burial entry of 3 May 1768 calls him “alt 66 Jahr”, aged 66, cited with page 58.",
        "Analysis | The entry is an original, but the pastor only heard the age.",
        "Resolving conflicts | No other source gives a birth year. If one did, both would stay until one of them can be explained.",
        "Written conclusion | A note on the person says how the year is worked out: about 1702, from the age given at the burial.",
      ],
      title:
        "The five parts by example: when was Johann Christoph Lindner born?",
    },
    quelle: {
      alt: "Eight bars on a timeline from 1700 to 1930, one for each source of the demo family, covering its years.",
      caption:
        "Each source covers only its own years. For the 18th century the demo family has only the church books; from 1876 there is the civil register.",
      labels: {
        baptisms: "CB baptisms",
        bible: "Family Bible",
        breslau: "Civil register Breslau III",
        burials: "CB burials",
        dresden: "Civil register Dresden I",
        letter: "Field post letter",
        marriages: "CB marriages",
        ship: "Passenger list",
      },
      title: "The sources of the demo family",
    },
    rufname: {
      caption:
        "Underlined is the name the family called them by, as 20th-century German certificates often show it.",
      title: "Call names in the demo family",
    },
    schwaegerschaft: {
      alt: "Hans Brandt and Ilse Winkler with their children Renate and Klaus. Klaus lives with Michael Sommer in a registered partnership. Below Renate is Sabine.",
      caption:
        "Klaus is related to Renate and Sabine by blood. His partner Michael Sommer is related to both by marriage; under German law (§ 11 LPartG) this holds for registered partners just as for spouses.",
      labels: { inLaw: "in-law", related: "blood relative" },
    },
    seitenlinie: {
      alt: "Four generations around Sabine Wolf. Depending on the choice, her ancestors or her collateral relatives are highlighted.",
      caption: "",
      choices: ["Direct line", "Collateral line"],
      notes: [
        "In the direct line are Sabine, her mother, her grandparents and great-grandparents. Each descends from the next.",
        "In the collateral line are her great-aunt Gertrud, her uncle Klaus and her half-brother Stefan. They share ancestors with Sabine.",
      ],
      title: "Sabine's direct and collateral lines",
    },
    stiefeltern: {
      alt: "Renate Brandt between her two husbands, Dieter Wolf and Jürgen Peschel. Below, Sabine from the first marriage and Stefan from the second. A dashed line joins Jürgen to Sabine.",
      caption:
        "Jürgen Peschel married Sabine's mother when Sabine was ten. The demo family's notes say she still calls him her father.",
      labels: { tie: "Stepfather" },
    },
    taufe: {
      caption:
        "The entry records the baptism and, in passing, the birth. Both dates belong in the family tree as events of their own.",
      text: "[[d. 14. Martii|on 14 March; the pastor wrote the month in Latin]] ist [[Meister|master craftsman]] Johann Gottfried Lindners, [[Schmidts allhier|the smith of this place]], und [[Christianen Sophien geb. Bergerin|Christiana Sophia, née Berger. Women's surnames often took the ending -in.]] [[Söhnlein|little son]] [[getaufft worden|was baptised]], [[so den 12. huj. gebohren|who was born on the 12th of this month, two days before the baptism. huj. stands for Latin huius.]]. [[Nahmens|by the name of]] Johann Gottlieb. [[Pathen|Godparents]]: Carl Friedrich Lindner, [[des Kindes Vaters Bruder|the brother of the child's father]]; Anna Dorothea Richterin.",
      title: "A baptism entry from 1758",
    },
    toterPunkt: {
      alt: "Fourteen of Sabine Wolf's ancestors whose parents nobody knows, by year of birth from 1702 to 1886.",
      caption:
        "One of Sabine's lines ends at each of these fourteen ancestors. For Martha Seidel there is a lead: according to Gerda she came from a village near Oels, and nobody has searched there yet.",
      labels: { open: "Lead: Oels" },
    },
    transkription: {
      caption:
        "The letter as it stands in the demo family, set in the typeface Wiegel Kurrent; the transcription keeps every word. In English: “Dear Mrs Lindner, with a heavy heart I must write to tell you that your Walter fell on the morning of 9 March before Vaux. He did not suffer. We buried him behind the line. I am sending you his watch and the picture of Elsa. Yours faithfully, Alfred Kunze”",
      items: [
        "Field post letter to Ida Lindner, sheet 1 | Liebe Frau Lindner, schweren Herzens muss ich Ihnen schreiben, dass Ihr Walter am Morgen des 9. März vor Vaux gefallen ist. Er hat nicht gelitten. Wir haben ihn hinter der Linie begraben. Seine Uhr und das Bild von Elsa schicke ich Ihnen mit. Ihr ergebener Alfred Kunze",
      ],
      title: "Alfred Kunze's letter, March 1916",
    },
    trauzeuge: {
      alt: "Johann Gottlieb Lindner and Maria Rosina Richter at the top, below them the three people at the wedding: Carl Friedrich Lindner, Georg Heinrich Richter and Johann Samuel Krause.",
      caption:
        "Only Johann Samuel Krause's name is in the church book. In Urahn he is still part of the marriage, without a person of his own in the tree.",
      labels: {
        bride: "Bride",
        cf: "Witness",
        gh: "Father of the bride",
        groom: "Groom",
        krause: "Neighbour, name only",
      },
      title: "The wedding of 17 May 1785",
    },
    volkszaehlung: {
      alt: "The US censuses every ten years from 1790 to 1960. Until 1840 they name only the head of household, the 1890 census is lost, the 1960 one still closed.",
      caption:
        "Since 1850 the US census names every person in the household, and in that first one is Emilie Auguste Lindner. A census is released after 72 years.",
      labels: {
        closed: "1960 closed",
        emilie: "Emilie, 1850",
        heads: "heads only",
        lost: "1890 burned",
      },
    },
  },
  kit: {
    hint: "Tap an underlined word to see what it means here.",
    kurrent: ["In Kurrent", "Transcribed"],
    years: {
      about: "c.",
      after: "after",
      before: "before",
      calculated: "calc.",
      estimated: "est.",
    },
  },
  widgets: {
    dates: {
      alt: "Timeline with a bar from {from} to {to}.",
      day: "Urahn sorts it on {from}.",
      form: {
        chips: [
          { label: "about 1702", values: { date: "about 1702" } },
          { label: "before 3 May 1768", values: { date: "before 3 May 1768" } },
          {
            label: "between 1740 and 1742",
            values: { date: "between 1740 and 1742" },
          },
          { label: "calculated 1706", values: { date: "calculated 1706" } },
          { label: "after 1788", values: { date: "after 1788" } },
        ],
        chipsLabel: "Dates from the demo family",
        fields: { date: "Date as the source gives it" },
        title: "Enter an approximate date",
      },
      gedcom: "In GEDCOM: {gedcom}",
      invalid:
        "This field can't read that. Try “about 1702”, “before 3 May 1768” or “between 1740 and 1742”.",
      kinds: {
        about: "An approximate year. Urahn sorts it into that year.",
        after:
          "After a date. How long after is open; Urahn allows for up to 25 years.",
        before:
          "Before a date. How long before is open; Urahn allows for up to 25 years.",
        between: "Some time between two dates.",
        calculated: "A calculated date, for example from an age.",
        estimated: "An estimated date that no source gives.",
        exact: "An exact date.",
        period: "A period, for example for a place of residence.",
      },
      range: "Urahn sorts it between {from} and {to}.",
    },
    doubling: {
      alt: "{count} dots, one for each ancestor in this generation.",
      form: {
        fields: { generations: "Generations back" },
        title: "How many ancestors?",
      },
      more: "That is more people than are alive today. So the same ancestors fill many places, which is pedigree collapse.",
      result:
        "{generations} generations back, around {year}, everyone has {count} ancestors on paper.",
      resultOne:
        "One generation back, around {year}, everyone has {count} ancestors on paper.",
      total: "All generations up to there together have {total} places.",
    },
    kekule: {
      demo: "In Sabine's ahnentafel this is {name}.",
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
        chipsLabel: "Numbers from Sabine's ahnentafel",
        fields: { number: "Ahnentafel number" },
        title: "Look up a number",
      },
      tree: {
        father: "Father",
        mother: "Mother",
        person: "Starting person",
        skipped: "… {count} generations …",
      },
      treeAlt:
        "A tree from number 1 up to number {n}, generation by generation, with the names from Sabine's ahnentafel where they are known.",
      twice: "The same person also has {numbers}.",
    },
    kinship: {
      alt: "Two lines lead down from the common ancestors. Generations to you: {up}, to the other person: {down}. To you they are: {term}.",
      collateral:
        "Related in the collateral line, of degree {degree} by the civil law count (as in § 1589 of the German Civil Code).",
      common: "common ancestors",
      direct:
        "Related in the direct line, of degree {degree} by the civil law count (as in § 1589 of the German Civil Code).",
      form: {
        chips: [
          { label: "First cousin", values: { down: "2", sex: "F", up: "2" } },
          { label: "Great-uncle", values: { down: "1", sex: "M", up: "3" } },
          {
            label: "First cousin once removed",
            values: { down: "3", sex: "M", up: "2" },
          },
          {
            label: "Great-grandmother",
            values: { down: "0", sex: "F", up: "3" },
          },
        ],
        chipsLabel: "Examples",
        fields: {
          down: "From there down",
          sex: "The other person is",
          up: "From you up",
        },
        intro:
          "Count the generations from you up to the ancestors you have in common, and from there down to the other person.",
        options: { F: "a woman", M: "a man" },
        title: "Work out a relationship",
      },
      result: "{term}",
      self: "With 0 and 0 it is you.",
      you: "You",
    },
    names: {
      different:
        "“{a}” and “{b}” have different codes. A search by sound won't find one through the other.",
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
        chipsLabel: "Examples",
        fields: { a: "One name", b: "Another" },
        title: "Do two names sound alike?",
      },
      how: "This is Cologne phonetics, made for German names. Each letter gets a digit, repeated digits count once, and the 0 of the vowels is dropped except at the start.",
      same: "“{a}” and “{b}” share the code {code}. Searching for one also finds the other.",
    },
    register: {
      archive:
        "The {kind} of {year} is older than {years} years, so it belongs in the archive.",
      early:
        "In {year} there was no civil registration yet, except west of the Rhine, where civil registers go back to French rule around 1798. Look in the church book.",
      form: {
        chips: [
          {
            label: "Birth 1907, Kurt Wolf",
            values: { kind: "birth", year: "1907" },
          },
          {
            label: "Marriage 1962, Dieter and Renate",
            values: { kind: "marriage", year: "1962" },
          },
          {
            label: "Death 1945, Friedrich Wilhelm Brandt",
            values: { kind: "death", year: "1945" },
          },
        ],
        chipsLabel: "Examples from the demo family",
        fields: { kind: "Entry", year: "Year" },
        options: { birth: "Birth", death: "Death", marriage: "Marriage" },
        title: "Where is the German register?",
      },
      invalid: "Enter a year from 1500 up to this year.",
      kinds: {
        birth: "birth register",
        death: "death register",
        marriage: "marriage register",
      },
      office:
        "The {kind} of {year} stays with the registry office for {years} years, until {until}.",
      prussia:
        "In 1874 and 1875 there were registry offices only in Prussia; in the rest of the Reich from 1876.",
      where:
        "Ask the city or district archive first; the registry office knows where it sent its registers. For the former eastern territories it is mostly the Polish state archives.",
      who: "Until then, certificates go to the person, their spouse, their ancestors and descendants, and to others only with a legal interest.",
    },
    school: {
      alt: "Timeline of the scripts taught in German schools from 1890 to 1960, with a mark at the school year {start}.",
      bands: ["Kurrent", "Sütterlin in Prussia", "Sütterlin", "Latin script"],
      form: {
        chips: [
          { label: "Kurt Wolf, 1907", values: { year: "1907" } },
          { label: "Gerda Pietsch, 1910", values: { year: "1910" } },
          { label: "Renate Brandt, 1938", values: { year: "1938" } },
        ],
        chipsLabel: "From the demo family",
        fields: { year: "Year of birth" },
        note: "Kurt Wolf and Gerda Pietsch both grew up in Breslau, which was part of Prussia. He still learnt Kurrent, she already learnt Sütterlin.",
        title: "Which script did someone learn at school?",
      },
      invalid: "Enter a year of birth between 1850 and 2020.",
      kurrent:
        "At school children learnt German Kurrent, and usually the Latin script a few years later as well.",
      latin:
        "At school children learnt the Latin script, which has been the rule everywhere since the school year 1941/42.",
      start: "Born {year}, started school around {start}.",
      suetterlin: "From 1935 all children in the Reich learnt Sütterlin.",
      suetterlinPrussia:
        "In Prussia children learnt Sütterlin from 1915; in other German states often still Kurrent.",
      switched:
        "From the school year 1941/42 everyone learnt the Latin script, this year group in year {grade} of school.",
    },
    sources: {
      abroad: {
        countries: [
          { from: 1792, name: "France" },
          { from: 1796, name: "Belgium" },
          { from: 1811, name: "the Netherlands" },
          { from: 1837, name: "England and Wales" },
          { from: 1855, name: "Scotland" },
          { from: 1864, name: "Ireland" },
          { from: 1866, name: "Italy" },
          { from: 1876, name: "Switzerland" },
        ],
        none: "Elsewhere in Europe, too, only the churches kept records.",
        some: "State registers already existed in {list}.",
      },
      ahnenpass:
        "The authorities demanded proof of “Aryan descent”. Those who couldn't provide it were excluded and persecuted. The Ahnenpass booklets many families still have date from these years.",
      census1939:
        "The census of 17 May 1939 asked about Jewish grandparents. The cards of Jewish people are at the German Federal Archives; for many they are one of the last traces.",
      calendar: {
        gregorian: "Gregorian, in all of Germany since 1700.",
        julian: "Julian, everywhere.",
        mixed: "Gregorian in Catholic areas, still Julian in Protestant ones.",
      },
      census: {
        closed: "The {census} census will only be released in {open}.",
        heads: "The {census} census names only the head of household.",
        lost: "The 1890 census almost entirely burned in 1921.",
        names: "The {census} census names everyone in the household.",
      },
      church: {
        before: "Before 1563 surviving only in a few parishes.",
        most: "In almost every parish, with baptisms, marriages and burials.",
        some: "In many parishes, though some books burned in the Thirty Years' War.",
      },
      civil: {
        all: "In the whole Reich since 1876, with births, marriages and deaths.",
        none: "Didn't exist yet.",
        prussia: "In Prussia since 1 October 1874.",
        rhine: "Only west of the Rhine, since French rule.",
      },
      form: {
        chips: [
          { label: "1730, Johann Gottfried is born", values: { year: "1730" } },
          { label: "1848, Emilie emigrates", values: { year: "1848" } },
          { label: "1907, Kurt Wolf is born", values: { year: "1907" } },
        ],
        chipsLabel: "Years from the demo family",
        fields: { year: "Year" },
        title: "Which German sources exist for a year?",
      },
      invalid: "Enter a year from 1500 up to this year.",
      names: {
        abroad: "Elsewhere",
        ahnenpass: "Nazi era",
        census1939: "Census 1939",
        calendar: "Calendar",
        census: "US census",
        church: "Church book",
        civil: "Civil register",
        script: "Script",
        ships: "Emigration",
      },
      script: {
        kurrent: "German mostly in Kurrent, Catholic entries often in Latin.",
        latin: "Latin handwriting, since the school year 1941/42.",
      },
      ships: {
        before:
          "Hamburg passenger lists survive only from 1850. Look in the US arrival lists.",
        hamburg: "The Hamburg passenger lists from 1850 to 1934 survive.",
      },
    },
    urahn: {
      and: "and",
      count:
        "In this generation everyone has {count} places in their ahnentafel.",
      demo: "For Sabine Wolf the demo family knows {names} there.",
      form: {
        fields: { generations: "Generations back" },
        title: "How many greats does an ancestor need?",
      },
      none: "For Sabine Wolf the demo family knows nobody there.",
      short: "Written shorter: {short}",
    },
  },
};
