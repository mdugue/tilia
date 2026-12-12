import { companionsEn } from "./companions-en";
import { termPagesEn } from "./term-pages-en";
import type { Glossary } from "./types";

export const glossaryEn: Glossary = {
  ...companionsEn,
  calculators: {
    calendar: {
      before:
        "Before 15 October 1582 every country still used the Julian calendar.",
      day: "Day",
      fromGregorian:
        "{date} in the Gregorian calendar is {other} in the Julian one.",
      fromJulian:
        "{date} in the Julian calendar is {other} in the Gregorian one.",
      gap: "The two dates are {days} days apart, and the weekday is a {weekday} in both.",
      given: "The date is",
      gregorian: "Gregorian",
      invalid:
        "This day doesn't exist in that calendar. The year has to be between 1000 and 2500.",
      julian: "Julian",
      month: "Month",
      title: "Convert a date",
      year: "Year",
    },
    kekule: {
      facts:
        "Generation {generation}. The child has number {child}, the parents have {father} and {mother}.",
      invalid: "Enter a whole number from 1 up.",
      label: "Ahnentafel number",
      one: "Number 1 is the person the ahnentafel starts from.",
      order: "outward",
      result: "Number {n} is number 1's {path}.",
      title: "Look up a number",
      words: {
        father: "father",
        fatherOf: "father's",
        mother: "mother",
        motherOf: "mother's",
      },
    },
    kurrent: {
      alphabet: "The Kurrent alphabet",
      credit: "The typeface {font} is by Peter Wiegel.",
      label: "Name or word",
      longS: "long s",
      note: "A round s ends a syllable, a long s stands everywhere else. In compound words like “Haustür” it may come out wrong here.",
      roundS: "round s",
      title: "Your name in Kurrent",
    },
  },
  description:
    "What's a proband, an ahnentafel number or pedigree collapse? Genealogy terms from A to Z, each explained in two or three sentences, with the German words you'll meet in old records.",
  figures: {
    ahnenschwund: {
      alt: "An ahnentafel over four generations. Places 8 and 12, and 9 and 13, are highlighted.",
      caption:
        "If the parents are first cousins, the same great-grandparents appear twice, as 8 and 12 and as 9 and 13.",
      labels: [],
    },
    centimorgan: {
      alt: "Bars with the average amount of shared DNA: parent and child 3,485 cM, siblings 2,613, grandparents 1,754, first cousins 866, second cousins 229, third cousins 73.",
      caption:
        "Averages from the Shared cM Project. The more distant the relationship, the wider the spread.",
      labels: [
        "Parent, child",
        "Sibling",
        "Grandparent",
        "First cousin",
        "Second cousin",
        "Third cousin",
      ],
    },
    cousin2: {
      alt: "Two lines lead down from the great-grandparents, through grandparents and parents to you, and through a great-uncle or great-aunt and a parent's cousin to a second cousin.",
      caption: "Second cousins share great-grandparents.",
      labels: [
        "Great-grandparents",
        "Grandparent",
        "Parent",
        "You",
        "Great-uncle or aunt",
        "Parent's cousin",
        "Second cousin",
      ],
    },
    faecher: {
      alt: "A fan chart with the person in the middle and three rings for parents, grandparents and great-grandparents. Three places in the outer ring are empty.",
      caption: "Empty places show at once where ancestors are missing.",
      labels: [],
    },
    forms: {
      alt: "Three diagrams side by side. The ahnentafel branches upwards from one person, the descendant chart downwards from a couple to all grandchildren, the Stammtafel through the sons only.",
      caption:
        "The ahnentafel goes up, descendant chart and Stammtafel go down.",
      labels: ["Ahnentafel", "Descendants", "Stammtafel"],
    },
    kekule: {
      alt: "An ahnentafel over three generations, with 1 at the bottom, the parents 2 and 3 above, the grandparents 4 to 7 at the top.",
      caption:
        "A father has twice his child's number, a mother one more than that.",
      labels: [],
    },
  },
  labels: {
    also: "Also:",
    explained: "Explained in the glossary:",
    example: "Example:",
    fact: "Good to know:",
    featured: "Six terms in pictures",
    inUrahn: "In Urahn:",
    letters: "Terms by first letter",
    more: "In depth:",
    see: "See also:",
    pages: "Explained at length",
    entry: "In brief in the glossary:",
  },
  lead: "Genealogy has its own words, taken from church books, civil registers and family law, and some of them are Latin or German. Each term is explained in two or three sentences, many with an example from the Lindner family, the made-up family that comes with Urahn.",
  nav: "Glossary",
  pages: termPagesEn,
  terms: {
    adoption: {
      also: "Annahme an Kindes statt",
      definition:
        "Nobody needs to learn here what adoption is. It's in the glossary because it's easy to miss in old records. German documents call it „Annahme an Kindes statt“, and the child usually carries the new name afterwards, so later records say nothing of where it came from. For the family story the adoptive parents count, for descent and any DNA test the birth parents. A family tree should keep both.",
      example:
        "Anna Martha Krause, born about 1860 in Dresden, was adopted in 1861 by Carl August and Clara Lindner. The adoption file names her birth mother, the maid Wilhelmine Krause.",
      inUrahn:
        "A child can belong to two families in Urahn, and each says whether the child is biological, adopted, in care or a stepchild.",
      term: "Adoption",
    },
    adressbuch: {
      also: "Adressbuch",
      definition:
        "Church books and civil records note birth, marriage and death. What happened in the decades between is often only in the city directory. It lists the heads of household in a town with their occupation and address, in many towns once a year, widows usually as \"widow of\" under their husband's name. Laid side by side, several years show moves, changes of trade and the year someone is missing. That's often the first hint of a death or a move, and so of where to look next.",
      fact: "Paris had a directory as early as 1691; New York got its first in 1786. Many historical directories are now digitised and searchable.",
      term: "City directory",
    },
    ahnenforschung: {
      also: "family history, Ahnenforschung, Genealogie",
      definition:
        "Genealogy is the search for your ancestors and the facts of their lives. Family history often means the same, but takes in siblings, descendants and how people lived.",
      term: "Genealogy",
    },
    ahnenliste: {
      also: "Ahnenliste",
      definition:
        "An ancestor list holds the same people as an ahnentafel, as a list instead of a chart. It's ordered by ahnentafel number, generation by generation. Over many generations it's easier to read than a chart that doubles in width with each one.",
      term: "Ancestor list",
    },
    ahnenpass: {
      also: "ancestral passport",
      definition:
        "The Ahnenpass is a booklet from the Nazi era and belongs to its darkest pages. People used it to prove „Aryan descent“. Those who couldn't lost their work and their rights and were persecuted; many were murdered. Many German families still keep one in a drawer, and for research it's valuable, because registry offices and parishes certified the ancestors in it with dates and places. Its entries were copied, though, and should be checked against the records.",
      term: "Ahnenpass",
    },
    ahnenschwund: {
      also: "implex, Ahnenschwund",
      definition:
        "Pedigree collapse means the same person appears more than once among your ancestors, because relatives married each other. On paper you'd have 1,024 ancestors ten generations back; in fact you have fewer.",
      example:
        "In 1785 Johann Gottlieb Lindner married Maria Rosina Richter, both grandchildren of Johann Christoph Lindner. He therefore appears twice in their descendants' ahnentafel.",
      inUrahn:
        "Fan and pedigree show how often a person appears and under which numbers, and the pedigree collapse as a percentage.",
      fact: "Thirty generations back, around the year 1100, you'd on paper have over a billion ancestors, more people than lived at the time.",
      term: "Pedigree collapse",
    },
    ahnentafel: {
      also: "ancestor table",
      definition:
        "An ahnentafel shows the ancestors of a single person: parents, grandparents, great-grandparents and further back. Every place has a fixed number. Siblings, aunts and uncles aren't in it.",
      example:
        "In Sabine Wolf's ahnentafel she is number 1, her father Dieter Wolf number 2 and her mother Renate Brandt number 3.",
      inUrahn: "“Pedigree” is one of the views of the family tree, for anyone.",
      term: "Ahnentafel",
    },
    aufgebot: {
      also: "marriage banns, Aufgebot",
      definition:
        "Banns are the public announcement of a coming marriage, so that any obstacle is known beforehand. Churches read them on three Sundays before the wedding, often in the parishes of both bride and groom. German registry offices posted them until 1998.",
      term: "Banns",
    },
    beleg: {
      also: "citation, Beleg",
      definition:
        "A source citation says exactly where a fact comes from: which source, which page, which entry. Without one nobody can check the fact, and that includes you a few years later.",
      example:
        "Johann Gottlieb Lindner's baptism is cited with page and entry number in the church book of Lindenthal.",
      inUrahn:
        "You cite a fact right where it stands: at the name, the parents, the marriage or the event. Every citation belongs to a source, with a transcription of the entry if you like.",
      term: "Source citation",
    },
    centimorgan: {
      also: "cM",
      definition:
        "The centimorgan (cM) is the unit DNA tests use for how much DNA two people share. The more centimorgans, the closer the relationship. A parent and child share about 3,500 cM, first cousins about 870 cM on average, with a wide spread.",
      fact: "The unit is named after the American geneticist Thomas Hunt Morgan, who won the Nobel Prize in 1933.",
      term: "Centimorgan",
    },
    cousin2: {
      also: "Cousin 2. Grades",
      definition:
        "Second cousins share great-grandparents; their parents are first cousins. Under German law they're related in the sixth degree.",
      fact: "If every family has two children, you have on paper 4 first cousins and 16 second cousins.",
      term: "Second cousin",
    },
    cousinOnceRemoved: {
      also: "Neffe 2. Grades, Onkel 2. Grades",
      definition:
        "Your first cousin's child is your first cousin once removed, and so are your parents' first cousins. “Removed” counts the generations between two cousins. German calls the child a nephew or niece of the second degree.",
      term: "First cousin once removed",
    },
    dnaTest: {
      also: "autosomal DNA, Y-DNA, mtDNA",
      definition:
        "A DNA test compares your DNA with that of other testers and suggests relatives. Autosomal DNA comes from both parents and finds relatives over about five generations. Y-DNA passes from father to son along the male line; mitochondrial DNA (mtDNA) passes from a mother to all her children.",
      term: "DNA test",
    },
    faecher: {
      also: "fan",
      definition:
        "A fan chart shows a person's ancestors as a half circle, the person in the middle and older generations further out. At a glance you see which lines go far back and where the gaps are.",
      inUrahn: "“Fan” is one of the views of the family tree.",
      term: "Fan chart",
    },
    familienstammbuch: {
      also: "Stammbuch, family register book",
      definition:
        "The Familienstammbuch is a folder in which a German couple keeps the certificates of their family: marriage, births and baptisms of the children, deaths. Many couples got one from the registry office at their wedding. It's often the first thing to look for at home.",
      term: "Familienstammbuch",
    },
    fanClub: {
      also: "FAN principle, cluster research",
      definition:
        "FAN stands for friends, associates and neighbours. The method goes back to the American genealogist Elizabeth Shown Mills. When an ancestor leads nowhere, research the people around them, who often moved with them, stood as godparents or witnessed their records.",
      example:
        "At Johann Gottlieb Lindner's baptism in 1758 the miller Georg Heinrich Richter was a witness; his mill stood across from the smithy. In 1785 Johann Gottlieb married his daughter. And where Walter Lindner fell at Verdun in 1916, the family knows only from a letter by his friend Alfred Kunze.",
      inUrahn:
        "A person's “Associates” shows friends, neighbours, colleagues, godparents and witnesses.",
      term: "FAN club",
    },
    gedcom: {
      also: ".ged file, GEDCOM file",
      definition:
        "GEDCOM is the file format family tree programs use to exchange trees. The files end in .ged and are plain text. The versions in use are 5.5.1 from 1999 and 7.0 from 2021.",
      inUrahn: "Urahn reads GEDCOM 5.5.1 and 7.0 and writes both versions.",
      fact: "The first version came out in 1984 from The Church of Jesus Christ of Latter-day Saints, which runs FamilySearch to this day.",
      term: "GEDCOM",
    },
    gedzip: {
      also: ".gdz",
      definition:
        "GEDZIP is a ZIP archive holding a GEDCOM 7 file with the pictures and documents it refers to. The extension is .gdz. A tree and its photos stay together in one file.",
      inUrahn: "Urahn reads and writes GEDZIP files.",
      term: "GEDZIP",
    },
    geburtsname: {
      also: "birth name, née, geb.",
      definition:
        "A maiden name is the surname a woman was born with. German records write it after „geb.“, short for „geboren“. Look for women in older records under their maiden name, because church books often list them that way.",
      example:
        "After her marriage, Sabine's mother is Renate Wolf, née Brandt.",
      inUrahn:
        "A person can have several names, each with its kind, such as birth name or married name.",
      term: "Maiden name",
    },
    genanntName: {
      also: "genannt name, Hofname, Vulgoname",
      definition:
        "A farm name is a second name, usually that of a farm. In Westphalia and Lower Saxony a man who married onto a farm often took its name, as in „Schulte genannt Brinkmann“. In Bavaria and Austria it's called a Vulgoname or house name.",
      term: "Farm name",
    },
    grossonkel: {
      also: "great-aunt, grand-uncle, Großonkel",
      definition:
        "Your great-uncle is a brother of one of your grandparents, your great-aunt a sister. You share great-grandparents and are related in the fourth degree. For research they're often a stroke of luck: great-aunts and great-uncles kept photos, letters and memories of the great-grandparents that were lost long ago in your own line. And their descendants are the relatives who turn up as second cousins in a DNA test.",
      example:
        "Gertrud Elsa Brandt is the sister of Sabine's grandfather, so her great-aunt, and also her godmother.",
      term: "Great-uncle",
    },
    halbgeschwister: {
      also: "half-brother, half-sister",
      definition:
        "Half-siblings share one parent. They used to turn up in almost every family, because many mothers died in childbirth and the widower soon married again, often within months. For research that means checking for every child which wife was its mother. Merge two marriages into one and you hang children on the wrong mother, and her whole ancestry along with them. A DNA test can help: half-siblings share about a quarter of their DNA, full siblings about half.",
      example:
        "Carl August Lindner's first wife Louise Bertha died of childbed fever in 1851. Her son Hermann Otto and Paul Richard, from the second marriage with Clara Therese Neumann, are half-brothers. A more recent case: Sabine Wolf and Stefan Peschel have the same mother and different fathers.",
      inUrahn:
        "Kinship calls half-siblings by that name and tells them apart from step-siblings.",
      term: "Half-sibling",
    },
    kalender: {
      also: "Julian calendar, Old Style, New Style",
      definition:
        "The Gregorian calendar replaced the Julian one in Catholic countries in 1582, in the Protestant parts of Germany in 1700 and in Britain and its colonies in 1752. The two calendars are 10 to 11 days apart in that time. Some clerks wrote both dates, as in “3/13 February”.",
      inUrahn:
        "Urahn takes Julian dates from GEDCOM files and puts them in the right place in time.",
      fact: "In Rome, Thursday 4 October 1582 was followed by Friday 15 October. Ten days simply didn't happen.",
      term: "Gregorian calendar",
    },
    kekule: {
      also: "Kekulé number, Sosa-Stradonitz number",
      definition:
        "An ahnentafel number gives every ancestor a fixed place. The starting person is 1; if a person has number n, their father has 2n and their mother 2n + 1. Fathers therefore have even numbers and mothers odd ones.",
      example:
        "Ida Marie Hoffmann is number 27 in Sabine's ahnentafel. 27 divided by 2 is 13, and number 13 is her daughter Elsa Marie Lindner.",
      inUrahn:
        "Pedigree and fan show each person's number. Someone who appears more than once is shown with all their numbers.",
      fact: "Stephan Kekulé von Stradonitz was the son of the chemist August Kekulé, who described the benzene ring.",
      term: "Ahnentafel number",
    },
    kirchenbuch: {
      also: "parish register, Kirchenbuch, Matrikel",
      definition:
        "In the church book a pastor recorded the baptisms, marriages and burials of the parish. Before civil registration, which began in Germany between 1874 and 1876, church books are the main source for German genealogy. Many start only after the Thirty Years' War, because older ones burned or were lost.",
      fact: "The Council of Trent made baptism and marriage registers compulsory for Catholic parishes in 1563. In England, Thomas Cromwell had already required a register in every parish in 1538.",
      term: "Church book",
    },
    kurrent: {
      also: "German script, Kurrentschrift",
      definition:
        "Kurrent is the German handwriting in which most church books, certificates and letters were written from the 16th century until 1941. Many letters look unlike today's; the e, for one, looks like an n. It's easiest to learn with an alphabet chart and names you already know.",
      fact: "The name comes from the Latin “currere”, to run, because the pen hardly leaves the paper.",
      term: "Kurrent",
    },
    latein: {
      also: "natus, baptizatus, copulati, obiit",
      definition:
        "Catholic church books are often kept in Latin, with the same words again and again. natus or nata means born, baptizatus baptised, copulati married, obiit or denatus died, sepultus buried. patrini are the godparents, testes the witnesses.",
      fact: "Months are often written as a number with an ending: 7bris is September, 8bris October, 9bris November and Xbris December, after the Latin numbers.",
      term: "Latin in church records",
    },
    mannesstamm: {
      also: "paternal line, agnatic line, Mannesstamm",
      definition:
        "The male line runs from son to father to his father, through the men who passed on the surname. Agnates are the relatives along this line. Y-DNA follows the same path. In many family trees it's the longest line, because the name hangs on it. That doesn't make it more important than the mothers' line, only easier to find.",
      term: "Male line",
    },
    mutterlinie: {
      also: "distaff side, matrilineal line, Mutterlinie",
      definition:
        "The maternal line runs from daughter to mother to her mother and so on. It's as old as the male line, but in most family trees it's much shorter: women changed their surname at marriage, and records often name them only as \"wife of …\". So for a long time genealogy mostly followed the fathers. The mothers passed on just as much, and mitochondrial DNA they pass on entirely alone.",
      example:
        "Sabine Wolf's maternal line runs through Renate Brandt and Ilse Winkler to Hedwig Lorenz, born 1886. Who Hedwig's mother was is still open. The Lindner male line in the same demo family goes back seven generations, to 1702.",
      fact: "Old German law named both sides: Schwertmagen were kin through the men, Spindelmagen or Spillmagen kin through the women. English still calls them the spear side and the distaff side.",
      inUrahn:
        "In the ahnentafel every mother has her own place next to the father, and every woman can carry her birth name. She stays findable under whatever name she was listed later.",
      term: "Maternal line",
    },
    nachfahrentafel: {
      also: "descendancy chart, Nachfahrentafel",
      definition:
        "A descendant chart starts with a couple and shows all their children, grandchildren and great-grandchildren, the daughters' children included. It's the opposite direction of an ahnentafel.",
      term: "Descendant chart",
    },
    nachkommen: {
      also: "descendancy",
      definition:
        "Your descendants are everyone who descends from you: children, grandchildren, great-grandchildren and further.",
      inUrahn:
        "The “Tree” shows a person's ancestors and descendants together.",
      term: "Descendant",
    },
    namensvariante: {
      also: "spelling variant",
      definition:
        "Until the 19th century every clerk wrote a name the way he heard it. The same man is Meyer, Meier, Mayr or Mair in different records. Always search for every spelling that sounds alike.",
      example:
        "Johann Christoph Lindner appears in one entry as „Hans Christoff Lindtner“.",
      inUrahn: "Search finds names by how they sound, so “Meier” finds “Mayr”.",
      term: "Name variant",
    },
    ortsfamilienbuch: {
      also: "village family book, Ortssippenbuch",
      definition:
        "An Ortsfamilienbuch arranges the church books of one parish by family: each couple with their children, dates and references to parents and children. Older ones are called Ortssippenbuch, a name from the 1930s, when such books were also meant to serve Nazi racial research. Today they're called Ortsfamilienbuch. Many are in print, and many are free online at the German genealogy society CompGen.",
      term: "Ortsfamilienbuch",
    },
    passagierliste: {
      also: "ship manifest, emigration list",
      definition:
        "Passenger lists name the people on a ship, often with age, occupation and home town. The Hamburg lists from 1850 to 1934 survive; most of the Bremen lists are lost. Emigrants who left from Bremen can often be found in the arrival lists of the United States.",
      term: "Passenger list",
    },
    pate: {
      also: "sponsor, godmother, godfather",
      definition:
        "Godparents stand for the child at baptism, and the church book names them. They were often relatives, neighbours or friends of the parents, and the child was often given a godparent's first name. That's why it pays to follow godparents like relatives.",
      example:
        "At Johann Gottlieb Lindner's baptism in 1758, Carl Friedrich and Anna Dorothea Lindner were the godparents.",
      inUrahn:
        "Godparents are listed under the baptism and in the person's “Associates”.",
      fact: "The old German word „Gevatter“ means co-father, after the Latin “compater”.",
      term: "Godparent",
    },
    patronym: {
      also: "patronym",
      definition:
        "A patronymic is a name formed from the father's first name, such as Jansen for the son of Jan. In Scandinavia, East Frisia and Schleswig the surname changed this way with every generation until well into the 19th century, when fixed surnames became law.",
      fact: "In Iceland the custom lives on, and Jón's daughter is Jónsdóttir, his son Jónsson.",
      term: "Patronymic",
    },
    personenstandsregister: {
      also: "civil register, vital records, Standesamt",
      definition:
        "German registry offices have recorded births, marriages and deaths since 1874 in Prussia and since 1876 in the whole German Empire. After 110 years (births), 80 years (marriages) and 30 years (deaths) the registers go to an archive. Certificates are issued to the person, their ancestors and their descendants.",
      example:
        "Kurt Wolf's birth certificate from the registry office Breslau III, 1907, came as a copy from the State Archive in Wrocław in 2009.",
      fact: "France introduced civil registration as early as 1792, England and Wales in 1837. West of the Rhine, under French rule, German registers therefore start in 1798.",
      term: "Civil registration",
    },
    primaerquelle: {
      also: "original source, secondary source",
      definition:
        "A primary source was made at the time of an event, by someone who was there or recorded it officially, such as a baptism entry. A secondary source repeats another source, such as a village family book or a tree online. Strictly, these are two questions: do you have the original or a copy? And did whoever gave the fact know it first-hand? A burial entry is an original, but the age in it is often hearsay.",
      inUrahn:
        "Urahn asks both questions separately, and you may leave either open: “What do you have?” and “Who knew it?”.",
      term: "Primary source",
    },
    proband: {
      also: "home person, root person",
      definition:
        "The proband is the person an ahnentafel starts from, number 1. Usually it's the researcher or a child of the family.",
      example: "Sabine Wolf is the home person of the example family.",
      inUrahn:
        "The family tree opens with the home person, and kinship is calculated from them. Anyone can be made the home person.",
      fact: "“Proband” comes from the Latin “probandus”, the one to be examined.",
      term: "Proband",
    },
    proofStandard: {
      also: "GPS",
      definition:
        "The Genealogical Proof Standard is the yardstick the Board for Certification of Genealogists sets for careful family history. It has five parts: a reasonably exhaustive search, complete and accurate citations, analysis and correlation of the evidence, resolution of conflicting evidence, and a soundly reasoned, written conclusion. A conclusion that meets all five counts as proved.",
      example:
        "Johann Gottlieb Lindner's baptism entry names his birth, his baptism and his parents. By the standard it is cited for all three.",
      fact: "The Board for Certification of Genealogists certifies people who work to the standard. It doesn't certify software.",
      inUrahn:
        "Urahn is built to the standard and never asks for it. The filter “No citations” in the list of people shows what has no source yet, and two different birth dates from a GEDCOM file are both kept.",
      term: "Genealogical Proof Standard",
    },
    quelle: {
      also: "Quelle",
      definition:
        "A source is anything a fact comes from: a church book, a certificate, a letter, a gravestone, a talk with your grandmother. Note where each source is kept, so that you or others can find it again.",
      inUrahn:
        "Sources have a list of their own. Each names its archive and its citations.",
      term: "Source",
    },
    rufname: {
      also: "Rufname",
      definition:
        "The call name is the first name a person was actually called by. With several first names it often wasn't the first; Johann Gottlob was called Gottlob. German certificates of the 20th century often underline it.",
      inUrahn:
        "When a call name is entered, the family tree uses it as the short name.",
      term: "Call name",
    },
    schwaegerschaft: {
      also: "affinity, related by marriage",
      definition:
        "You're related by marriage to your spouse's relatives and to your relatives' spouses. Brothers- and sisters-in-law, parents-in-law and stepchildren are in-laws, not blood relatives. Under German law the tie remains after a divorce.",
      term: "In-law",
    },
    seitenlinie: {
      also: "direct line, lineal",
      definition:
        "Lineal relatives descend from one another, such as grandfather and grandchild. Collateral relatives descend from the same ancestors without descending from each other: siblings, uncles, cousins.",
      example:
        "Gertrud Elsa Brandt, the sister of Sabine's grandfather, belongs to Sabine's collateral line.",
      term: "Collateral line",
    },
    stammbaum: {
      also: "Stammbaum",
      definition:
        "Any drawing of a family is called a family tree. Strictly, a family tree shows descendants and grows downwards, with the oldest couple as the trunk. The chart of ancestors is an ahnentafel or pedigree.",
      inUrahn:
        "The “Tree” shows a person with ancestors, partners and descendants; “Fan” and “Pedigree” show ancestors only.",
      fact: "The picture goes back to the medieval Tree of Jesse, which shows the ancestors of Jesus as a tree.",
      term: "Family tree",
    },
    stammtafel: {
      also: "male-line chart",
      definition:
        "A Stammtafel shows the descendants of a man who bear his surname, through the sons only. The daughters' children are left out; they're in the descendant chart. The daughters drop out because of the name, not because they're less related. They're as close to their children as the sons are to theirs.",
      term: "Stammtafel",
    },
    stiefeltern: {
      also: "stepfather, stepmother, step-sibling",
      definition:
        "Step-parents are your parents' spouses who aren't your parents themselves. Step-siblings share no parent; their parents are married to each other. They turn up all the time in research, because people remarried so often. A child then grew up with the stepfather, sometimes took his name and appears in his household in censuses and directories. Take the household for the family and you look for the birth father in the wrong place.",
      example:
        "Jürgen Peschel married Sabine's mother Renate in 1975 and is Sabine's stepfather.",
      inUrahn:
        "Kinship knows step-parents, stepchildren and step-siblings without them being entered separately.",
      term: "Step-parent",
    },
    suetterlin: {
      also: "Sütterlinschrift",
      definition:
        "Sütterlin is a school handwriting that Ludwig Sütterlin designed for Prussia in 1911, a simpler form of Kurrent. Prussian schools taught it from 1915, and the Nazi regime abolished it by decree in 1941. In everyday speech any old German handwriting is often called Sütterlin.",
      fact: "Ludwig Sütterlin was a graphic artist in Berlin. He also drew the poster of the Berlin Trade Exhibition of 1896.",
      term: "Sütterlin",
    },
    taufe: {
      also: "christening",
      definition:
        "Until the 19th century children were usually baptised a few days after birth, and the church book often gives only the baptism date. Birth and baptism are two events with dates of their own. If only the baptism is known, the birth was shortly before.",
      example:
        "Johann Gottlieb Lindner was born on 12 March 1758 and baptised two days later.",
      term: "Baptism",
    },
    toterPunkt: {
      also: "dead end",
      definition:
        "A brick wall is an ancestor you can't get past, because no source names their parents. Name variants, the neighbouring parishes, the godparents and witnesses or a DNA test often help.",
      example:
        "The Lindner line ends with Johann Christoph Lindner, born about 1702. His parents are unknown.",
      term: "Brick wall",
    },
    transkription: {
      also: "Abschrift",
      definition:
        "A transcription is a letter-by-letter copy of an old text in modern script. It keeps the spellings and abbreviations; a translation or summary comes separately.",
      example:
        "The transcription of Alfred Kunze's letter begins „Liebe Frau Lindner, schweren Herzens muss ich Ihnen schreiben …“.",
      inUrahn: "A citation can hold the transcription of its entry.",
      term: "Transcription",
    },
    trauzeuge: {
      also: "Trauzeuge",
      definition:
        "Marriage witnesses confirm a wedding and are named in the church book or the marriage certificate. They were often relatives or neighbours, sometimes with occupation and residence.",
      example:
        "At Johann Gottlieb Lindner's wedding in 1785, Carl Friedrich Lindner witnessed for the groom, together with the neighbour Johann Samuel Krause, of whom only the name is known.",
      inUrahn:
        "Witnesses are listed under the marriage, even when only their name is known.",
      term: "Marriage witness",
    },
    unehelich: {
      also: "born out of wedlock, legitimation, unehelich",
      definition:
        "An illegitimate child was born to parents who weren't married. German church books mark it „unehelich“, „illeg.“ or „spurius“, often without naming the father. If the parents married later, the child was legitimised and often took the father's name.",
      term: "Illegitimate birth",
    },
    unsicheresDatum: {
      also: "abt., bef., aft., circa",
      definition:
        "Often a date is known only roughly: about 1702, before 1768, between 1740 and 1742. A rough date is better than none, as long as it's recognisable as rough. GEDCOM writes ABT, BEF, AFT and BET … AND.",
      example:
        "Johann Christoph Lindner was born about 1702 and died before 3 May 1768.",
      inUrahn:
        "Any date can be about, before, after, between or estimated, and is still sorted in the right place.",
      term: "Approximate date",
    },
    urahn: {
      also: "Urahne",
      definition:
        "Urahn is German for an ancestor from long ago, in some regions a great-grandfather. The prefix Ur- means origin, as in Urgroßvater, great-grandfather.",
      fact: "The program Urahn is named after this word.",
      term: "Urahn",
    },
    verwandtschaftsgrad: {
      also: "degree of relationship, consanguinity",
      definition:
        "Under German law the degree of kinship is the number of births that connect two people. Parents and children are related in the first degree, siblings in the second, first cousins in the fourth.",
      inUrahn:
        "“Kinship” gives the term, the path and the degree for any two people.",
      fact: "Under German law, lineal relatives and siblings may not marry each other; first cousins may.",
      term: "Degree of kinship",
    },
    volkszaehlung: {
      also: "Volkszählung",
      definition:
        "A census recorded everyone in a household with age, occupation and birthplace. In Germany most name lists were destroyed; those of Mecklenburg-Schwerin from 1819, 1867, 1890 and 1900 survive. The United States censuses since 1790 survive almost completely and are a key source for emigrants.",
      example:
        "Emilie Auguste Lindner emigrated to New York by way of Hamburg in 1848 and appears in the 1850 United States census.",
      fact: "The 1890 United States census was almost entirely lost in a fire in 1921.",
      term: "Census",
    },
    vorfahren: {
      also: "forebear, Ahnen",
      definition:
        "Your ancestors are the people you descend from: parents, grandparents, great-grandparents and further back. Their number doubles with each generation until pedigree collapse slows it down. Ten generations back there are already up to 1,024 people, women and men in equal numbers. No family tree finds them all, so much of genealogy is choosing which trail to follow.",
      inUrahn: "“Fan” and “Pedigree” show a person's ancestors.",
      term: "Ancestor",
    },
  },
  title: "Genealogy terms from A to Z",
  tryIt: {
    link: "Open Urahn in your browser",
    text: "The Lindner family, with every example on this page, loads into Urahn in one click.",
  },
};
