import type { TermPage, TermPageId } from "./types";

/**
 * The terms with a page of their own, in English, for people researching
 * German ancestors. Same facts and the same shape as `term-pages-de.ts`.
 */
export const termPagesEn: Readonly<Record<TermPageId, TermPage>> = {
  ahnenpass: {
    description:
      "What an Ahnenpass is, who needed one in Nazi Germany, and how to use the entries in your family’s Ahnenpass for genealogy research today.",
    lead: "An Ahnenpass is a booklet from the Nazi era. People used it to prove “Aryan descent”, and those who couldn’t were excluded and persecuted; many were murdered. If you find one in your family today, you’re holding more than a list of ancestors. For research it’s still a good start, because registry offices and parishes certified its entries and it names where the records are.",
    sections: [
      {
        paragraphs: [
          "Under the civil service law of 7 April 1933, civil servants had to prove “Aryan descent”. Doctors, lawyers and many other professions soon followed, and after the Nuremberg Laws of 1935 almost everyone in the German Reich.",
          "The proof usually went back to the grandparents, for members of the Nazi party back to 1800. It could be made with the individual certificates, a certified pedigree chart or an Ahnenpass, which several publishers printed as a form booklet.",
          "Anyone who couldn’t prove “Aryan” descent lost their job and was excluded and persecuted; many were murdered. Every Ahnenpass is a reminder of them too.",
        ],
        title: "What was an Ahnenpass for?",
      },
      {
        paragraphs: [
          "An Ahnenpass gives each ancestor’s birth or baptism, marriage and death with the place, often with the parish or registry office and the number of the entry. That tells you where to order the certificate and which church book to look in.",
          "The entries were copied by hand, and copying caused mistakes. Check every entry against the original record before you take it over, and cite the Ahnenpass as a source in your tree.",
          "If a church book has since been lost, the certified entry in the Ahnenpass remains evidence of what it said.",
        ],
        title: "How do you use an Ahnenpass for genealogy?",
      },
      {
        paragraphs: [
          "An Ahnenpass in your own family raises questions, and it’s right to ask them. At first it shows only that someone had to provide the proof, like millions of others. It says little about what a person thought. What they did in those years is told by other sources, such as letters, personnel files, the Nazi party membership files at the German Federal Archives or the denazification files in the state archives.",
          "Sometimes research leads to ancestors who couldn’t provide the proof. Their traces are in the Arolsen Archives, the Federal Archives’ memorial book and Yad Vashem’s names database, all three searchable online for free. A family tree is a good place to remember them.",
        ],
        title: "What if the Ahnenpass raises questions?",
      },
      {
        paragraphs: [
          "Scan every page, including the stamped ones and blank backs with notes. Paper from the 1930s is often brittle; an acid-free paper sleeve protects it better than a plastic pocket.",
        ],
        title: "How should you store an Ahnenpass?",
      },
    ],
    title: "Ahnenpass",
  },
  dnaTest: {
    description:
      "Which DNA test suits genealogy: autosomal DNA, Y-DNA and mtDNA explained, how many centimorgans relatives share and what to think about before you test.",
    lead: "For genealogy an autosomal DNA test is usually the right one, because it finds relatives on both sides over about five generations. Y-DNA and mtDNA follow only the direct paternal or maternal line, but much further back.",
    sections: [
      {
        paragraphs: [
          "Only men carry Y-DNA. A woman who wants to test her paternal line asks her father, a brother or a male cousin from the same line to take the test.",
        ],
        table: {
          caption: "The three kinds of DNA test",
          head: ["Test", "Inherited", "Reaches about", "Helps with"],
          rows: [
            [
              "Autosomal DNA",
              "from both parents, mixed anew each time",
              "five to six generations",
              "finding cousins, confirming parents and grandparents",
            ],
            [
              "Y-DNA",
              "from father to son",
              "many centuries",
              "the direct male line, families with the same surname",
            ],
            [
              "mtDNA",
              "from the mother to all her children",
              "many centuries",
              "the direct maternal line",
            ],
          ],
        },
        title: "What kinds of DNA test are there?",
      },
      {
        paragraphs: [
          "A test measures how much DNA you share with a match, in centimorgans (cM). The figures come from Blaine Bettinger’s Shared cM Project, where thousands of people pooled their results with known relatives (2020 edition).",
          "The ranges show why one number rarely proves a relationship. 250 cM fits a second cousin, and just as well a half first cousin or a first cousin twice removed. Only the match’s tree shows which path is right.",
        ],
        table: {
          caption: "Shared DNA according to the Shared cM Project",
          head: ["Relationship", "Average", "Range"],
          rows: [
            ["Parent and child", "3,485 cM", "2,376 to 3,720 cM"],
            ["Full siblings", "2,613 cM", "1,613 to 3,488 cM"],
            ["First cousins", "866 cM", "396 to 1,397 cM"],
            ["Second cousins", "229 cM", "41 to 592 cM"],
            ["Third cousins", "73 cM", "0 to 234 cM"],
            ["Fourth cousins", "35 cM", "0 to 139 cM"],
          ],
        },
        title: "How much DNA do relatives share?",
      },
      {
        paragraphs: [
          "The big companies are AncestryDNA, MyHeritage DNA and FamilyTreeDNA. The database matters more than the test, because you only find relatives who tested with the same company.",
          "Most companies let you download your raw data. Some accept raw data from others, so you appear in several databases without a second test.",
        ],
        title: "Which company should you test with?",
      },
      {
        paragraphs: [
          "A DNA test can show that someone isn’t the father everyone thought, or turn up half-siblings nobody knew about. Decide beforehand whether you want to know.",
          "Your DNA also says something about relatives who weren’t asked. Before you test, read what the company does with the data and how you delete it.",
          "Urahn stores no DNA. What a test tells you about a relationship goes into a source on the people concerned.",
        ],
        title: "What should you think about before testing?",
      },
    ],
    title: "DNA tests for genealogy",
  },
  familienstammbuch: {
    description:
      "What a German Familienstammbuch (family register book) is, what’s inside, how to get or replace one, and how it differs from the registry office’s Familienbuch.",
    lead: "A Familienstammbuch is a folder in which a German family keeps its certificates: the marriage, the children’s births, deaths. It’s voluntary and private; the registry office offers one at the wedding.",
    sections: [
      {
        paragraphs: [
          "It holds the family’s certificates: the marriage certificate, the children’s birth certificates and later death certificates. Many folders also have pages for baptism, confirmation or communion and a small pedigree chart.",
          "Older books, such as those from the 1930s, often contain notes from the parish and details of the couple’s parents. For research they’re usually the first find in your own home, with dates, places and the names of registry offices.",
        ],
        title: "What’s in a Familienstammbuch?",
      },
      {
        paragraphs: [
          "Most couples get one from the registry office when they give notice of marriage or marry. Depending on the binding they cost about 20 to 50 euros, and shops sell them too.",
          "A Familienstammbuch isn’t compulsory. Authorities want to see the certificates, not the folder.",
        ],
        title: "How do you get a Familienstammbuch?",
      },
      {
        paragraphs: [
          "Buy a new folder and order the certificates from the registry offices that issued them: the marriage certificate from the office where the wedding took place, a birth certificate from the office of the place of birth. In Berlin a certificate costs 12 euros, each further one ordered at the same time 6 euros (December 2026).",
        ],
        title: "What if the Familienstammbuch is lost?",
      },
      {
        paragraphs: [
          "The Familienbuch was a register kept by the registry office for each marriage until the end of 2008. Since 1 January 2009 registry offices have opened no new ones, and the registers are kept electronically.",
          "The Familienstammbuch is the folder the family keeps itself. It existed alongside the register and still does.",
        ],
        title:
          "What’s the difference between Familienstammbuch and Familienbuch?",
      },
    ],
    title: "Familienstammbuch",
  },
  kalender: {
    description:
      "Convert a Julian date to Gregorian: when the German states changed calendars, how many days apart the two are, and what “3/13 February” means in a church book.",
    lead: "The Gregorian calendar replaced the Julian in Catholic countries in 1582 and in the Protestant parts of Germany in 1700. To convert a date from that time, add 10 to 13 days, depending on the century.",
    sections: [
      {
        paragraphs: [
          "Pope Gregory XIII introduced the new calendar in 1582. In Rome, Thursday 4 October was followed by Friday 15 October. The Catholic territories of the Holy Roman Empire followed by 1585.",
          "The Protestant states kept the Julian calendar until 1700. There, 18 February 1700 was followed by 1 March. Great Britain changed in 1752, Russia not until 1918.",
        ],
        title: "When did Germany change calendars?",
      },
      {
        paragraphs: [
          "The gap grows because the Julian calendar has a leap day every fourth year, while the Gregorian skips it in full centuries not divisible by 400. So 1700, 1800 and 1900 weren’t leap years in the Gregorian calendar, but 2000 was.",
        ],
        table: {
          caption: "Gap between Julian and Gregorian dates",
          head: ["Julian date", "Gregorian date is later by"],
          rows: [
            ["5 October 1582 to 28 February 1700", "10 days"],
            ["29 February 1700 to 28 February 1800", "11 days"],
            ["29 February 1800 to 28 February 1900", "12 days"],
            ["29 February 1900 to 28 February 2100", "13 days"],
          ],
        },
        title: "How many days apart are the calendars?",
      },
      {
        paragraphs: [
          "Where both calendars were in use side by side, some priests wrote both dates, Julian first, then Gregorian. “3/13 February 1690” is one single day, the 3rd in the old style and the 13th in the new.",
          "English and American records before 1752 often show double years such as “1731/32”. There the year began on 25 March until 1752, so a day in January still belonged to the old year.",
        ],
        title: "What does “3/13 February” mean in a church book?",
      },
      {
        paragraphs: [
          "Copy the date as the source gives it and note the calendar. Nobody can spot a silent conversion later.",
          "GEDCOM puts @#DJULIAN@ (version 5.5.1) or JULIAN (version 7) in front of such a date. Urahn reads these dates and places them correctly in time.",
        ],
        title: "Which date goes into your tree?",
      },
    ],
    title: "Julian and Gregorian calendar",
  },
  kirchenbuch: {
    description:
      "German church records online: Matricula for Catholic and Archion for Protestant parishes, FamilySearch, prices (December 2026) and the Latin words you’ll read there.",
    lead: "Many Catholic church books from Germany are free on Matricula, Protestant ones on Archion, which costs from 19.90 euros for 30 days. What’s missing there is held by the diocesan or regional church archive.",
    sections: [
      {
        paragraphs: [
          "Matricula (data.matricula-online.eu) shows church books of Catholic dioceses in Germany, Austria, Poland and other countries. Browsing is free.",
          "Archion (archion.de) is the portal of the Protestant church archives in Germany. You view the pages with a pass: 19.90 euros for 30 days, 52.20 euros for 90 days or 178.80 euros for a year (December 2026).",
          "FamilySearch has filmed many church books since the 1950s. Some can be viewed online for free, others only at a FamilySearch centre; you need a free account for both.",
        ],
        title: "Where can you find German church records online?",
      },
      {
        paragraphs: [
          "Then ask the archive of the diocese (Catholic) or the regional church (Protestant). Older books are usually kept there, more recent ones often still at the parish office.",
          "From 1874 in Prussia and 1876 elsewhere in the Reich, the civil registers are often the easier route. They’re written in German and, once their closure periods end, kept in town and district archives.",
        ],
        title: "What if the church book isn’t online?",
      },
      {
        paragraphs: [
          "Catholic books are often kept in Latin, with the same words again and again. Knowing these gets you through most entries.",
        ],
        table: {
          caption: "Common Latin words in church books",
          head: ["Latin", "English"],
          rows: [
            ["natus, nata", "born"],
            ["baptizatus, baptizata", "baptised"],
            ["copulati", "married"],
            ["obiit, denatus", "died"],
            ["sepultus, sepulta", "buried"],
            ["filius, filia", "son, daughter"],
            ["legitimus, illegitimus", "legitimate, illegitimate"],
            ["viduus, vidua", "widower, widow"],
            ["patrini", "godparents"],
            ["testes", "witnesses"],
            [
              "7bris, 8bris, 9bris, Xbris",
              "September, October, November, December",
            ],
          ],
        },
        title: "Which Latin words appear in church books?",
      },
      {
        paragraphs: [
          "For Catholic parishes, the Council of Trent required baptism and marriage books in 1563. Protestant church ordinances also demanded them from the 16th century.",
          "Many books still begin only after the Thirty Years’ War (1618 to 1648), because older ones burned or were lost.",
        ],
        title: "How far back do church books go?",
      },
    ],
    title: "German church records online",
  },
  kurrent: {
    description:
      "Learn to read old German handwriting: the Kurrent alphabet, the letters that are easy to confuse, how it differs from Sütterlin, and your name written in Kurrent.",
    lead: "Kurrent is the German handwriting in which church books, certificates and letters were written until 1941. You learn to read it fastest with the alphabet and with names you already know.",
    sections: [
      {
        paragraphs: [
          "Start with a name you know. Write it in Kurrent above, then look for its letters in an entry whose content you can guess, such as a grandparent’s baptism.",
          "Copy letters you’re unsure of instead of guessing, and compare them with other places on the same page. Every priest had his own hand, and after a page or two it reads much more easily.",
          "Entries follow fixed formulas. If you know that the date is usually followed by the father, then the mother and then the godparents, you can read a badly written word from its context.",
        ],
        title: "How do you learn to read Kurrent?",
      },
      {
        paragraphs: [
          "Most misreadings come from a few letters. The e is two short strokes and looks like a modern n. The n in turn looks like the u, which is why the u carries a curved mark.",
          "The h and the long s reach far below the line. The long s stands at the start and in the middle of a syllable, the round s at its end.",
        ],
        title: "Which letters are easy to confuse?",
      },
      {
        paragraphs: [
          "Sütterlin is a school script that the Berlin graphic artist Ludwig Sütterlin designed in 1911 for the Prussian ministry of education. It’s a simplified Kurrent, upright instead of slanted and with round curves instead of sharp angles. Prussian schools introduced it in 1915, and from 1935 it was the German script taught in schools.",
          "In everyday speech any old German handwriting is often called Sütterlin. But church books before 1915 are in Kurrent, and even later most adults kept writing the way they had learned.",
        ],
        title: "What’s the difference between Kurrent and Sütterlin?",
      },
      {
        paragraphs: [
          "In 1941 the Nazis banned the German scripts. From the 1941/42 school year children learned only the Latin “Normalschrift”.",
          "Many older people kept writing Kurrent or Sütterlin for decades. That’s why letters from the 1950s are often written in it too.",
        ],
        title: "When was the German script abolished?",
      },
    ],
    title: "How to read old German handwriting",
  },
  ortsfamilienbuch: {
    description:
      "What a German Ortsfamilienbuch (village family book) is, how to read one, where to find it online and in print, and why to check it against the church book.",
    lead: "An Ortsfamilienbuch arranges the church books of one German village or town by family, often with the civil registers too. Many are free online at the German genealogy society CompGen, many more exist in print.",
    sections: [
      {
        paragraphs: [
          "Every family has a number. Under it stand husband and wife with birth, marriage and death, and below them the children. When a child marries in the same place, a number points to the family it founds, and from there back to the parents.",
          "That lets you follow a line over generations without leafing through the church book year by year. The symbols are the usual genealogical ones: * born, ~ baptised, ⚭ married, † died.",
        ],
        title: "How is an Ortsfamilienbuch organised?",
      },
      {
        paragraphs: [
          "The Verein für Computergenealogie (CompGen) publishes many village family books for free at online-ofb.de, with one search across all of them.",
          "Printed ones are held by genealogical societies, the German National Library and often district libraries. The GenWiki says for many places whether an Ortsfamilienbuch exists.",
        ],
        title: "Where can you find an Ortsfamilienbuch?",
      },
      {
        paragraphs: [
          "An Ortsfamilienbuch is a derivative source. Someone read the church books, copied them and assigned the entries to families, and that can bring misreadings and wrong assignments, for example when two men of the same name lived in the village.",
          "Use it as a signpost, check every entry against the church book and cite both. Older books are called Ortssippenbuch, a name from the 1930s.",
        ],
        title: "Is an Ortsfamilienbuch a reliable source?",
      },
    ],
    title: "Ortsfamilienbuch",
  },
  passagierliste: {
    description:
      "Where to find passenger lists of German emigrants: the Hamburg lists from 1850 to 1934, what survives of the Bremen lists, and the New York arrival lists.",
    lead: "The Hamburg passenger lists from 1850 to 1934 survive, while most of the Bremen lists are lost. Emigrants who left from Bremen often appear in the US arrival lists, which FamilySearch shows for free.",
    sections: [
      {
        paragraphs: [
          "The Hamburg State Archives hold the lists of emigrant ships from 1850 to 1934. They give name, age, occupation, place of origin and destination. You can search them on Ancestry (paid) and FamilySearch.",
        ],
        title: "Where are the Hamburg passenger lists?",
      },
      {
        paragraphs: [
          "Bremen required passenger lists from 1832. Lists before 1907 were destroyed after a few years for lack of space, and those from 1898 to 1919 burned in a bombing raid in the Second World War. Only 1907/08, 1913/14 and 1920 to 1939 survive in full.",
          "All surviving lists can be searched at passagierlisten.de. The originals from 1920 to 1939 are held by the archive of the Bremen Chamber of Commerce.",
        ],
        title: "What survives of the Bremen lists?",
      },
      {
        paragraphs: [
          "Ships arriving in New York had to hand in a list of their passengers. FamilySearch shows them for free, from 1820 to 1891 (Castle Garden), 1892 to 1924 (Ellis Island) and 1925 to 1957.",
          "The arrival list often stands in for a lost Bremen list. From 1907 it also names a close relative back home, often with their town.",
        ],
        title: "Where do emigrants appear in US arrival lists?",
      },
      {
        paragraphs: [
          "Emilie Auguste Lindner from Urahn’s example family emigrated via Hamburg in 1848, two years before the Hamburg lists begin. She appears in the 1850 US census.",
          "If a list is missing, try the emigration files in the archive of the home town, newspaper notices and the censuses of the new country.",
        ],
        title: "What if the passenger list is missing?",
      },
    ],
    title: "German emigrant passenger lists",
  },
  personenstandsregister: {
    description:
      "How to get German birth, marriage and death certificates of your ancestors: the closure periods, who may order certificates, what they cost and where older registers are.",
    lead: "German birth, marriage and death registers stay with the registry office for 110, 80 and 30 years and then go to an archive. Certificates from the registry office go to the person, their spouse, their ancestors and their descendants.",
    sections: [
      {
        paragraphs: [
          "In Prussia registry offices have recorded births, marriages and deaths since 1 October 1874, in the rest of the German Reich since 1 January 1876. West of the Rhine there were civil registers from the French period around 1800.",
        ],
        title: "When did civil registration start in Germany?",
      },
      {
        paragraphs: [
          "While an entry is with the registry office, section 62 of the Civil Status Act applies. Certificates go to the person concerned, their spouse or civil partner, their ancestors and their descendants. Anyone else must show a legal interest.",
          "Apply to the registry office that recorded the event, at the place of birth, marriage or death. In Berlin a certificate costs 12 euros, each further one ordered at the same time 6 euros (December 2026); other states set their own fees.",
        ],
        title: "Who can get a certificate from a German registry office?",
      },
      {
        paragraphs: [
          "Under section 5 of the Civil Status Act the registry office keeps the registers for a fixed time and then offers them to the responsible archive, usually the town or district archive. There archive law applies, and as a rule anyone may consult them for research.",
        ],
        table: {
          caption: "How long registers stay with the registry office",
          head: ["Register", "Period", "In the archive (2026)"],
          rows: [
            ["Births", "110 years", "births up to 1916"],
            ["Marriages", "80 years", "marriages up to 1946"],
            ["Deaths", "30 years", "deaths up to 1996"],
          ],
        },
        title: "When do the registers go to an archive?",
      },
      {
        paragraphs: [
          "Registers from Silesia, Pomerania, East and West Prussia are now mostly in Polish or Russian archives. What came west in 1945 is kept by Standesamt I in Berlin.",
          "The birth certificate of Kurt Wolf from the example family, issued in 1907 by the registry office Breslau III, came as a copy from the State Archive in Wrocław in 2009.",
        ],
        title: "Where are the registers of the former eastern territories?",
      },
    ],
    title: "German civil registration records",
  },
  stammbaum: {
    description:
      "What a family tree is and how it differs from a pedigree chart, a descendant chart and a male-line chart, with a drawing of the forms and first steps to your own tree.",
    lead: "Strictly speaking, a family tree shows the descendants of a couple and a pedigree chart the ancestors of one person. In everyday speech any picture of a family is called a family tree.",
    sections: [
      {
        paragraphs: [
          "To be exact, the forms differ in direction. A pedigree chart goes up from one person to their parents, grandparents and beyond, descendant and male-line charts go down from a couple.",
        ],
        table: {
          caption: "Ways to draw a family",
          head: ["Form", "Starts from", "Shows"],
          rows: [
            [
              "Family tree (everyday sense)",
              "a person or a couple",
              "ancestors and descendants together",
            ],
            ["Pedigree chart (Ahnentafel)", "one person", "all ancestors"],
            [
              "Descendant chart",
              "a couple",
              "all descendants, through daughters too",
            ],
            [
              "Male-line chart (Stammtafel)",
              "a couple",
              "the descendants through sons, one surname line",
            ],
          ],
        },
        title:
          "What’s the difference between a family tree and a pedigree chart?",
      },
      {
        paragraphs: [
          "The image goes back to the Tree of Jesse, a medieval picture. A tree grows from the sleeping Jesse and carries the ancestors of Jesus.",
          "Noble families took the image over for their trees, with the oldest couple at the trunk and the descendants in the branches.",
        ],
        title: "Where does the picture of a tree come from?",
      },
      {
        paragraphs: [
          "Start with yourself and go back one generation at a time, to parents, grandparents and great-grandparents. Note where each fact comes from, whether a certificate, the family register book or a story.",
          "After four generations paper gets crowded. A program draws the same family as a tree, a pedigree or a fan chart and keeps the sources with the people. In Urahn the “Tree” shows a person with ancestors, partners and descendants, while “Fan” and “Pedigree” show only ancestors.",
        ],
        title: "How do you start a family tree?",
      },
      {
        paragraphs: [
          "Each generation doubles the number: 2 parents, 4 grandparents, 8 great-grandparents, 1,024 ancestors in the tenth generation. Because relatives married each other, some ancestors appear more than once, which is called pedigree collapse.",
        ],
        title: "How many ancestors do you have?",
      },
    ],
    title: "Family tree, pedigree chart and descendant chart",
  },
  toterPunkt: {
    description:
      "What to do when your family history research hits a brick wall: name variants, neighbouring parishes, godparents and witnesses, village family books, emigration and DNA.",
    lead: "A brick wall is an ancestor whose parents no source names. It often helps to search more widely around them, in other spellings, in neighbouring villages, among godparents and witnesses or with a DNA test.",
    sections: [
      {
        paragraphs: [
          "Often the church book burned, the name was spelled differently, or the family moved in and had its children baptised elsewhere. Women often lack a maiden name, children born outside marriage a father.",
        ],
        title: "Why does a line end?",
      },
      {
        paragraphs: [
          "In the US, searching through friends, associates and neighbours is called the “FAN club”, after the genealogist Elizabeth Shown Mills. Whoever stood godparent with an ancestor, moved with them or lived next door often came from the same place.",
        ],
        table: {
          caption: "Ways past a brick wall",
          head: ["Route", "What you look for"],
          rows: [
            [
              "Name variants",
              "spellings by ear, Latin forms, Lindner and Lintner",
            ],
            [
              "Marriage and death",
              "the marriage entry often names parents and home town, the burial entry the age",
            ],
            [
              "Neighbouring villages",
              "church books of the surrounding parishes",
            ],
            [
              "Godparents and witnesses",
              "relatives who lead to the family’s origin",
            ],
            [
              "Ortsfamilienbuch",
              "families of the same name across the whole village",
            ],
            ["Emigration", "passenger lists and censuses in the new country"],
            ["DNA test", "descendants of the unknown parents"],
          ],
        },
        title: "What helps with a brick wall?",
      },
      {
        paragraphs: [
          "The Lindner line in Urahn’s example family ends with Johann Christoph Lindner, born about 1702. His parents are unknown. The next steps would be the church books of neighbouring villages and the godparents of his children.",
        ],
        title: "What does a brick wall look like?",
      },
      {
        paragraphs: [
          "Write down where you have already searched and what you found, even when it was nothing. A note like “baptisms 1695 to 1710 checked, no Johann Christoph” saves you and others the same search years later.",
        ],
        title: "How do you record a brick wall?",
      },
    ],
    title: "Brick walls in genealogy",
  },
  volkszaehlung: {
    description:
      "What the German census of 17 May 1939 recorded, what survives, where the supplementary cards are kept and how to search them for Jewish ancestors.",
    lead: "In the census of 17 May 1939 every household filled in a supplementary card on descent. The Nazi regime used it to register Jewish people, and for many of them the card is now one of the last traces before deportation and murder. The cards of Jewish people survive, at the German Federal Archives in collection R 1509.",
    sections: [
      {
        paragraphs: [
          "Each person stated whether any of their four grandparents was Jewish, along with their schooling and training. Hence the card’s name, “supplementary card for details of descent and education”.",
        ],
        title: "What did the supplementary card ask?",
      },
      {
        paragraphs: [
          "The Federal Archives hold cards of about 130,000 households with 277,531 Jewish people, around 87 per cent of the 318,320 recorded at the time. Thuringia, the Rhine Province, the districts of Erfurt and Minden and some Bavarian districts are missing.",
        ],
        title: "What survives of the 1939 census?",
      },
      {
        paragraphs: [
          "Since 2001 the data can be consulted on application in the reading room of the Federal Archives in Berlin-Lichterfelde; the original cards are no longer produced.",
          "Online, the database Mapping the Lives (mappingthelives.org) shows more than 406,000 people from this census and other sources, with their addresses in 1939. Those who were murdered often also appear in the Federal Archives’ memorial book, which can be searched online for free.",
          "Behind every card is a person with an address, a trade and a family. If you find an ancestor here, you can give them back their place in the family tree, with name, dates and the card as a source.",
        ],
        title: "How do you search the 1939 census?",
      },
      {
        paragraphs: [
          "In Germany the name lists of censuses were mostly destroyed. Some survive, such as those of Mecklenburg-Schwerin from 1819, 1867, 1890 and 1900.",
          "US censuses since 1790 survive almost completely, except that of 1890, which burned almost entirely in 1921. They are released after 72 years, the latest being that of 1950.",
        ],
        title: "Are there name lists from other censuses?",
      },
    ],
    title: "German census of 1939",
  },
};
