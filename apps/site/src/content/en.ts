import { glossaryEn } from "./glossary-en";
import type { SiteText } from "./types";

export const en: SiteText = {
  byline: {
    about:
      "I'm Manuel Dugué. I've been building software for over twenty years, now as a product engineer in Dresden, often for research institutes. Urahn is my own project, and I keep it as simple as I can. The data stays with the people it belongs to. Is something here missing or out of date? Write to me.",
    by: "By",
    home: "manuel.fyi",
    mail: "Send an email",
    published: "Published",
    title: "About me",
  },
  channels: {
    bluesky: "Urahn on Bluesky",
    instagram: "Urahn on Instagram",
    label: "Follow Urahn",
    x: "Urahn on X",
    youtube: "Urahn on YouTube",
  },
  support: "Buy us a coffee",
  comparisons: {
    items: {
      compareLocal: {
        choose: {
          items: [
            {
              text: "Urahn runs in the browser and needs no account.",
              title: "Start without installing anything",
            },
            {
              text: "Gramps on your own computer, webtrees on your own server.",
              title: "Free software",
            },
            {
              text: "Ahnenblatt.",
              title: "On Windows, with charts to print",
            },
            {
              text: "MacFamilyTree.",
              title: "Apple devices only, synced through iCloud",
            },
            {
              text: "RootsMagic.",
              title: "With hints from Ancestry and FamilySearch",
            },
            {
              text: "webtrees.",
              title: "Online, together with the family",
            },
          ],
          title: "Which program suits whom",
        },
        columns: ["Runs on", "Price", "Where the tree is kept"],
        description:
          "Six family tree programs that keep your data on your own computer: Urahn, Ahnenblatt, Gramps, MacFamilyTree, RootsMagic and webtrees, with prices and systems as of December 2026.",
        hero: {
          alt: "The overview of a project in Urahn with 34 people, 14 families, 11 places, 6 sources and 73 media items, and Sabine Wolf as the home person.",
          caption:
            "The overview of the sample family in Urahn. The bottom left corner says where the project is kept, here in this browser only.",
          shot: "overview",
        },
        intro:
          "These six family tree programs keep your tree on your own computer or server. Two of them are free software, one runs only on Windows and one only on the Mac.",
        method: {
          paragraphs: [
            "Prices and systems come from the makers' websites, as of December 2026.",
            "Urahn is my own program, so it comes first. The others follow in alphabetical order.",
            "All six read and write GEDCOM. So you can change programs later and take your data with you.",
          ],
          title: "How this comparison was made",
        },
        nav: "Software without the cloud",
        overview: "The six programs at a glance",
        programs: [
          {
            facts: [
              "macOS, Windows, browser",
              "Free during the beta",
              "As a folder on your disk or in the browser's storage",
            ],
            good: "Starting without an install or an account, moving between Mac, Windows and the browser, or working with GEDCOM 7.",
            limit:
              "Urahn is in beta. You can print the tree as a poster, printed reports aren't there yet, and Urahn doesn't search online archives.",
            name: "Urahn",
            summary:
              "Urahn is the program this website belongs to. It needs no account and runs on the Mac, on Windows and in the browser.",
            url: "https://urahn.app/en/",
          },
          {
            facts: [
              "Windows",
              "Version 2.99 free, full version €59",
              "As a file on your own computer",
            ],
            good: "Anyone on Windows who wants to print charts and lists. Maker and interface are German.",
            limit:
              "Ahnenblatt runs on Windows only. The free version 2.99 is an older release with fewer features.",
            name: "Ahnenblatt",
            summary:
              "Ahnenblatt is a Windows program from Germany that many German-speaking researchers use.",
            url: "https://www.ahnenblatt.de/",
          },
          {
            facts: [
              "Linux, Windows, macOS",
              "Free, open source",
              "In a database on your own computer",
            ],
            good: "Anyone who researches thoroughly and needs many reports and analyses.",
            limit: "Gramps does a great deal, so it takes a while to learn.",
            name: "Gramps",
            summary: "Gramps is free genealogy software made by volunteers.",
            url: "https://gramps-project.org/",
          },
          {
            facts: [
              "macOS",
              "US$69.99",
              "On the Mac, synced through iCloud if you like",
            ],
            good: "People who use only Apple devices, like working with charts and want their devices kept in step through iCloud.",
            limit:
              "MacFamilyTree exists for Apple devices only, and syncing needs an iCloud account.",
            name: "MacFamilyTree",
            summary:
              "MacFamilyTree is a Mac program with many charts and reports.",
            url: "https://www.syniumsoftware.com/macfamilytree",
          },
          {
            facts: [
              "Windows, macOS",
              "Essentials free, full version US$39.95 with no subscription",
              "As a file on your own computer",
            ],
            good: "Anyone who works on their own computer and wants hints from Ancestry and FamilySearch.",
            limit:
              "For those hints you need an account with Ancestry or FamilySearch.",
            name: "RootsMagic",
            summary:
              "RootsMagic is an American program for Windows and Mac that works with Ancestry and FamilySearch.",
            url: "https://rootsmagic.com/",
          },
          {
            facts: [
              "Your own web server",
              "Free, open source",
              "In a database on your own server",
            ],
            good: "Families and societies who work on one tree together and run their own server.",
            limit:
              "webtrees needs a web server with PHP and MySQL, and someone who keeps it up to date.",
            name: "webtrees",
            summary:
              "webtrees is free software that runs on your own web server and is used in the browser.",
            url: "https://webtrees.net/",
          },
        ],
        related: {
          link: "Ancestry, MyHeritage and other online family tree sites compared",
          text: "Wondering whether an online family tree site would suit you better?",
        },
        title: "Family tree software without the cloud, compared",
      },
      compareOnline: {
        choose: {
          items: [
            {
              text: "Ancestry.",
              title: "Lots of German records",
            },
            {
              text: "FamilySearch and WikiTree. Both keep one shared tree for everyone.",
              title: "Free, no subscription",
            },
            {
              text: "MyHeritage, free up to 250 people.",
              title: "A small tree to try things out",
            },
            {
              text: "Geneanet stores it for free, at any size.",
              title: "A large tree of your own at no cost",
            },
            {
              text: "Ancestry and MyHeritage both sell one.",
              title: "With a DNA test",
            },
          ],
          title: "Which site suits whom",
        },
        columns: ["Cost", "Who owns it", "Tree as GEDCOM"],
        description:
          "Ancestry, MyHeritage, FamilySearch, Geneanet and WikiTree compared: what they cost, who owns them and whether you can take your tree with you as a GEDCOM file. As of December 2026.",
        hero: {
          alt: "List of people with dates, parents and partners, with filters such as “No citations” and “No parents” above it.",
          caption:
            "The list of people of the sample family in Urahn. A tree from Ancestry or MyHeritage opens there as a GEDCOM file.",
          shot: "persons",
        },
        intro:
          "On an online family tree site your tree lives on the company's servers, and you search its records and other people's trees directly. The five sites here differ in what they cost, who owns them and whether you can get your tree out again.",
        method: {
          paragraphs: [
            "Prices and offers come from the sites themselves, the owners from Wikipedia, as of December 2026. The prices are those shown in Germany, in euros, and introductory offers change often.",
            "The sites are in alphabetical order. Urahn isn't an online site, so it's not on the list. I build Urahn, so I'm not neutral.",
            "If you keep your tree online, download it as a GEDCOM file now and then. Then you have a copy on your own computer.",
          ],
          title: "How this comparison was made",
        },
        nav: "Online family tree sites",
        overview: "The five sites at a glance",
        programs: [
          {
            facts: [
              "From €9.99 a month (Germany Premium), 14-day trial",
              "Ancestry, Lehi (USA), owned by the investment firm Blackstone",
              "Yes, without photos and documents",
            ],
            good: "Searching a lot of records, German ones included, and paying a subscription for it.",
            limit:
              "Searching the records needs a subscription. A GEDCOM export leaves photos and documents behind.",
            name: "Ancestry",
            summary:
              "Ancestry is an American site with over 30 billion records, more than 700 million of them in German by its own count.",
            url: "https://www.ancestry.com/",
          },
          {
            facts: [
              "Free, account required",
              "Non-profit, part of the Church of Jesus Christ of Latter-day Saints, Salt Lake City (USA)",
              "Not directly, only through other companies' programs",
            ],
            good: "Anyone who wants to search for free and is fine with a shared tree.",
            limit:
              "Everyone edits the shared tree, including what you entered. Living people are visible only to whoever added them.",
            name: "FamilySearch",
            summary:
              "FamilySearch is a free site run by the Church of Jesus Christ of Latter-day Saints, with a single tree for everyone.",
            url: "https://www.familysearch.org/",
          },
          {
            facts: [
              "Free, Premium from €4.13 a month",
              "Geneanet, Paris, owned by Ancestry since 2021",
              "Yes, also without Premium",
            ],
            good: "A large tree that should be online at no cost, especially with ancestors in France.",
            limit:
              "Private photos and documents are limited to 1 GB without Premium and 10 GB with it.",
            name: "Geneanet",
            summary:
              "Geneanet is a site from Paris where people publish their family trees. Ancestry has owned it since 2021.",
            url: "https://en.geneanet.org/",
          },
          {
            facts: [
              "Free up to 250 people, subscriptions from €99 a year, from €59 in the first year",
              "MyHeritage, Or Yehuda (Israel), owned by the investment firm Francisco Partners",
              "Yes, with links to the photos, sent by email",
            ],
            good: "A small tree to start with, perhaps together with a DNA test.",
            limit:
              "Beyond 250 people, and to search the records, you need a subscription. It costs noticeably more in the second year than in the first.",
            name: "MyHeritage",
            summary:
              "MyHeritage is a site from Israel with over 43 billion records and its own DNA test. It also owns Geni.",
            url: "https://www.myheritage.com/",
          },
          {
            facts: [
              "Free, no subscription",
              "WikiTree (USA), paid for by ads",
              "Yes",
            ],
            good: "Anyone who wants to research together with others for free.",
            limit:
              "What you enter becomes part of the shared tree that everyone works on. Public pages carry ads.",
            name: "WikiTree",
            summary:
              "WikiTree is one shared tree of the whole world, worked on by volunteers like a wiki.",
            url: "https://www.wikitree.com/",
          },
        ],
        related: {
          link: "Family tree software without the cloud, compared",
          text: "Would you rather keep your tree on your own computer?",
        },
        title:
          "Ancestry, MyHeritage and other online family tree sites compared",
      },
    },
    labels: {
      good: "Suits",
      limit: "Good to know",
      program: "Name",
      site: "Website",
    },
  },
  download: {
    allReleases: "All versions and changes",
    browser: {
      link: "Open Urahn in the browser",
      text: "Urahn also runs in the browser, on a computer or a phone. There’s nothing to install, and your data stays in this browser on your device.",
      title: "Rather try it first?",
    },
    guides: {
      mac: {
        button: "Download for macOS",
        requirement: "For Macs with Apple silicon and with Intel processors",
        steps: [
          "Open the downloaded file and drag Urahn into the Applications folder.",
          "Start Urahn. macOS says it could not verify the app. Close the message with “Done”.",
          "Open System Settings, go to “Privacy & Security” and click “Open Anyway” next to Urahn further down.",
          "Up to macOS 14 there is a shorter way: right-click Urahn, then choose “Open”.",
        ],
        stepsTitle: "Starting Urahn for the first time",
      },
      windows: {
        button: "Get it from the Microsoft Store",
        installer: "Or download the installer without the Store",
        requirement: "For Windows 10 and 11 (64-bit)",
        steps: [
          "The button opens Urahn in the Microsoft Store. Install Urahn there.",
          "Afterwards you find Urahn in the Start menu. Windows installs new versions through the Store.",
          "With the installer from outside the Store, Windows says “Windows protected your PC”. Click “More info” and then “Run anyway”.",
        ],
        stepsTitle: "Installing Urahn",
      },
    },
    intro:
      "Urahn is in beta. You can work with it, but things still change. So save your tree as a file from time to time.",
    title: "Download Urahn",
    unsigned:
      "The Mac beta is not yet signed with Apple, so macOS asks before the first start. The steps are listed under the download. In the Microsoft Store, Microsoft has checked and signed Urahn.",
  },
  explainers: {
    ahnentafel: {
      description:
        "An ahnentafel lists a person’s ancestors with fixed numbers, the Sosa–Stradonitz or Kekulé numbering. How the numbers work, where they come from and what pedigree collapse is.",
      hero: {
        alt: "Sabine Wolf’s pedigree in Urahn, from her back to her great-great-grandparents. Each box has a number: Sabine 1, her father Dieter Wolf 2, her mother Renate Brandt 3, Renate’s parents 6 and 7.",
        caption:
          "The pedigree of the sample family in Urahn. The small figure on the right of each box is the ahnentafel number.",
        shot: "pedigree",
      },
      lead: "An ahnentafel lists the ancestors of one person: parents, grandparents, great-grandparents and further back. Every ancestor has a fixed number that tells you where they stand in the list.",
      related: {
        link: "What is a second cousin?",
        page: "kinshipTerms",
        text: "What to call great-aunts, second cousins and cousins once removed is explained in",
      },
      sections: [
        {
          paragraphs: [
            "The person whose ancestors the list shows is number 1. If a person has number n, their father is 2n and their mother 2n + 1.",
            "So fathers have even numbers and mothers odd ones, except for number 1. The parents of number 6 are 12 and 13, and the parents of number 13 are 26 and 27.",
          ],
          table: {
            caption: "The numbers of the first six generations",
            head: ["Generation", "Who", "Numbers"],
            rows: [
              ["1", "The person", "1"],
              ["2", "Parents", "2 and 3"],
              ["3", "Grandparents", "4 to 7"],
              ["4", "Great-grandparents", "8 to 15"],
              ["5", "Great-great-grandparents", "16 to 31"],
              ["6", "3× great-grandparents", "32 to 63"],
            ],
          },
          title: "How does ahnentafel numbering work?",
        },
        {
          paragraphs: [
            "Each generation starts at a power of two: 1, 2, 4, 8, 16, 32. Number 27 lies between 16 and 31, so it belongs to the fifth generation, the great-great-grandparents.",
            "Halve a number and drop the remainder, and you have the child. In the pedigree above, number 27 is Ida Marie Hoffmann. Half of 27, rounded down, is 13, and number 13 is her daughter Elsa Marie Lindner.",
          ],
          title: "How do I find the generation and the child of a number?",
        },
        {
          paragraphs: [
            "Stephan Kekulé von Stradonitz used the numbering in his “Ahnentafel-Atlas” of 1898 and made it widely known. He built on earlier work by Michael Eytzinger and Jerónimo de Sosa, which is why it is also called the Sosa–Stradonitz system.",
          ],
          title: "Where does the numbering come from?",
        },
        {
          paragraphs: [
            "An ahnentafel goes from one person back to their ancestors. A descendant chart goes the other way, from a couple to all their children, grandchildren and great-grandchildren. In everyday English both are called a family tree.",
            "In Urahn, the “Tree” shows a person’s ancestors and descendants together. “Fan” and “Pedigree” show only the ancestors.",
          ],
          title: "Ahnentafel or family tree?",
        },
        {
          paragraphs: [
            "The number of places doubles with each generation. Ten generations back there are 1,024. There are fewer people than places, because relatives married each other. Then the same person stands in the list more than once, which is called pedigree collapse.",
            "In Urahn’s sample family, Johann Gottlieb Lindner and Maria Rosina Richter marry in 1785. Both are grandchildren of Johann Christoph and Anna Rosina Lindner, so these two appear twice in the pedigree of every descendant of the couple.",
          ],
          title: "What is pedigree collapse?",
        },
      ],
      title: "What is an ahnentafel?",
      tryIt: {
        link: "Open Urahn in your browser",
        text: "Urahn shows the pedigree with these numbers for every person in your tree.",
      },
    },
    kinshipTerms: {
      description:
        "Second cousins share great-grandparents. What once removed means, a chart from siblings to third cousins, and the degree of kinship.",
      hero: {
        alt: "Urahn’s kinship calculator with Sabine Wolf as person A and Gertrud Elsa Brandt as person B. It says “Gertrud Elsa Brandt is the great-aunt of Sabine Wolf”, with the path through their shared great-grandparents and degree of kinship 4.",
        caption:
          "Gertrud Elsa Brandt is the sister of Sabine’s grandfather, so she is her great-aunt, related in the fourth degree.",
        shot: "kinship",
      },
      lead: "Second cousins share great-grandparents; their parents are first cousins. “Once removed” means one generation apart, so your first cousin’s child is your first cousin once removed, and so is your parent’s first cousin.",
      related: {
        link: "What is an ahnentafel?",
        page: "ahnentafel",
        text: "How ancestors are numbered in a pedigree is explained in",
      },
      sections: [
        {
          paragraphs: [
            "Count the generations from each person up to the nearest shared ancestor. Take the smaller count and subtract one, and you have the cousin number. Two generations up to shared grandparents makes first cousins, three up to great-grandparents makes second cousins.",
            "The difference between the two counts is how many times removed. Your first cousin’s grandchild is four generations below your shared grandparents and you are two, so they are your first cousin twice removed.",
          ],
          title: "How do I work out the cousin number?",
        },
        {
          paragraphs: [
            "In a direct line, where one person descends from the other, the degree is the number of generations between them.",
          ],
          table: {
            caption: "Degrees of kinship in a direct line",
            head: ["Relative", "Degree"],
            rows: [
              ["Father, mother, son, daughter", "1"],
              ["Grandparents, grandchildren", "2"],
              ["Great-grandparents, great-grandchildren", "3"],
              ["Great-great-grandparents, great-great-grandchildren", "4"],
            ],
          },
          title: "Direct line",
        },
        {
          paragraphs: [
            "The degree of kinship is the number of births between two people, counted up to the shared ancestor and down again. This is how civil law counts, German law among it (§ 1589 BGB). First cousins are related in the fourth degree.",
          ],
          table: {
            caption: "Cousins and other relatives, with their shared ancestors",
            head: ["Relative", "Shared ancestors", "Degree"],
            rows: [
              ["Brother, sister", "Parents", "2"],
              ["Uncle, aunt", "Grandparents", "3"],
              ["Nephew, niece", "Parents", "3"],
              ["First cousin", "Grandparents", "4"],
              ["Great-uncle, great-aunt", "Great-grandparents", "4"],
              ["Great-nephew, great-niece", "Parents", "4"],
              [
                "First cousin once removed (your cousin’s child)",
                "Grandparents",
                "5",
              ],
              [
                "First cousin once removed (your parent’s cousin)",
                "Great-grandparents",
                "5",
              ],
              ["Second cousin", "Great-grandparents", "6"],
              [
                "Second cousin once removed (your second cousin’s child)",
                "Great-grandparents",
                "7",
              ],
              ["Third cousin", "Great-great-grandparents", "8"],
            ],
          },
          title: "Cousin chart",
        },
        {
          paragraphs: [
            "A second cousin is a Cousin 2. Grades, in some regions a Großcousin. A first cousin once removed is a Neffe 2. Grades or an Onkel 2. Grades, depending on the direction.",
            "The number in the German name is not the degree of kinship. Second cousins are related in the sixth degree.",
          ],
          title: "What are these called in German records?",
        },
        {
          paragraphs: [
            "Your first cousin’s child is your first cousin once removed. Your children and your cousin’s children are second cousins.",
          ],
          title: "What is my cousin’s child to me?",
        },
        {
          paragraphs: [
            "Not by blood. Your spouse’s relatives are your in-laws. German law calls this Schwägerschaft and gives it degrees of its own (§ 1590 BGB), so your spouse’s brother is your in-law in the second degree.",
          ],
          title: "Is my brother-in-law a relative?",
        },
        {
          paragraphs: [
            "Urahn’s kinship calculator finds the path between two people in your tree. It names the relationship in both directions, the shared ancestors and the degree of kinship. When two people are related in more than one way, it shows each path.",
          ],
          title: "Working it out in Urahn",
        },
      ],
      title: "What is a second cousin, and what does once removed mean?",
      tryIt: {
        link: "Open Urahn in your browser",
        text: "The kinship calculator is part of the web app and needs no account.",
      },
    },
    viewGedcom: {
      description:
        "A GEDCOM viewer online: Urahn shows a .ged file in your browser as a tree, fan chart and pedigree. No account, and the file is not uploaded.",
      hero: {
        alt: "Urahn showing the family tree of the sample family: four generations as a tree, next to it the selected person with parents and pictures.",
        caption:
          "A GEDCOM file of the sample Lindner family, shown as a tree in the web app.",
        shot: "tree",
      },
      lead: "With Urahn’s GEDCOM viewer you look at a GEDCOM file in your browser, and nothing is uploaded. Urahn reads the .ged file on your device and shows the family as a tree, a fan chart and a pedigree.",
      related: {
        link: "How to open a GEDCOM file",
        page: "openGedcom",
        text: "Every step of the import, with pictures, is in the guide",
      },
      sections: [
        {
          paragraphs: [
            "Go to app.urahn.app, click “Bring your family tree” when Urahn welcomes you and pick the file. After the import, Urahn lists what the file held, such as the number of people, families and sources.",
            "Urahn reads GEDCOM 5.5.1 and 7.0 and GEDZIP archives (.gdz), which carry the pictures as well.",
          ],
          title: "How do I open the file?",
        },
        {
          paragraphs: [
            "No. The web app reads the file in the browser and saves your tree on your device, in the browser’s storage. There is no account, and your family tree goes to no server.",
            "This storage belongs to one browser on one device. If you clear the browser’s site data, the project is deleted as well. Urahn does not change the .ged file itself.",
          ],
          title: "Is the file uploaded?",
        },
        {
          figure: {
            alt: "Fan chart with five generations of ancestors around one person.",
            caption:
              "The fan chart shows a person’s ancestors, one generation per ring.",
            shot: "fan",
          },
          paragraphs: [
            "The tree shows a person with parents, partners and children. One click puts another person in the centre. The fan chart shows at a glance where ancestors are still missing.",
          ],
          title: "Tree and fan chart",
        },
        {
          figure: {
            alt: "Sabine Wolf’s pedigree in Urahn, from her back to her great-great-grandparents, each person with their ahnentafel number.",
            caption: "The pedigree numbers the ancestors the ahnentafel way.",
            shot: "pedigree",
          },
          paragraphs: [
            "The pedigree lists a person’s ancestors generation by generation, each with their ahnentafel number. You choose above it how many generations it shows.",
          ],
          title: "Pedigree",
        },
        {
          figure: {
            alt: "Profile of a person with portrait, pictures, life story, parents and places.",
            caption:
              "The profile shows everything the file holds about a person.",
            shot: "person",
          },
          paragraphs: [
            "For each person the profile shows the events of their life, parents, partners and children, pictures, places and the sources the file names. The search also finds words in notes and events.",
          ],
          title: "People and sources",
        },
        {
          paragraphs: [
            "Yes. Urahn is family history software, not only a viewer. You can add people, attach sources and export the tree as a GEDCOM file again.",
          ],
          title: "Can I edit the tree too?",
        },
      ],
      title: "View a GEDCOM file online without uploading it",
      tryIt: {
        link: "Open Urahn in your browser",
        text: "The web app works without signing up.",
      },
    },
  },
  glossary: glossaryEn,
  facts: {
    items: [
      {
        text: "Bring your tree over from another program and export it again whenever you like. Urahn reads and writes GEDCOM 5.5.1 and 7.0, with pictures as GEDZIP.",
        title: "GEDCOM import and export",
      },
      {
        text: "Not every source gives the exact day. You write “about 1740” or “before 1788”, just as it says there, and Urahn sorts it correctly. It knows the Julian calendar, too.",
        title: "“About 1740” will do",
      },
      {
        text: "You add the source right at the detail it backs up, with the page and entry in the parish register, say. One click shows what has no citation yet. Urahn is built to the Genealogical Proof Standard, and none of it is required.",
        title: "How do you know that?",
      },
      {
        text: "Pick two people, and Urahn gives you the word for it, such as “great-great-aunt”. You also see the path that connects them.",
        title: "How are these two related?",
      },
      {
        text: "The checks find contradictions like this and take you straight to the spot.",
        title: "Older than their own mother?",
      },
      {
        text: "Photos, certificates, sound and film are kept right with your tree. Cut a portrait out of a group picture, and see on the map where your family lived.",
        title: "Photos, certificates, places",
      },
    ],
    title: "What else Urahn can do",
  },
  faq: {
    contact: {
      subject: "Feedback on Urahn",
      text: "Tell me what does not work, what is missing or what gets in your way. Describe briefly what you did and what happened then. There is no need to send real family data.",
      title: "Found a bug? Or have a wish?",
    },
    description:
      "Questions and answers about Urahn: where your family tree is stored, how you bring it in and take it out again, and what the beta means.",
    groups: [
      {
        icon: "data",
        id: "data",
        items: [
          {
            parts: [
              {
                browser: "In the storage of this browser on this device.",
                desktop:
                  "As a folder on your disk that you create yourself: a SQLite database and your pictures as originals. You back it up, copy it and move it like any other folder.",
                kind: "pair",
              },
            ],
            short: "On your device. It is not uploaded anywhere.",
            title: "Where is my family tree stored?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "On your next visit you carry on where you left off.",
              },
              {
                kind: "important",
                text: "The storage belongs to the browser. Clearing its site data removes the project too, and when space gets very tight a browser can, in rare cases, tidy up on its own. So save your project as a project file (.urahn) now and then.",
              },
              {
                kind: "text",
                text: "For research over many years, the desktop app is the better choice. There the project is a folder on your disk.",
              },
            ],
            short: "Yes, even when you close the tab or restart the device.",
            title: "Does my family tree stay saved in the browser?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn fetches only two things from the network: the pictures of the map, which you can switch off in the settings, and, when you click for it, the type, position and other names of a place. For that the place name, with the places it lies in, goes to OpenStreetMap's search service, and nothing else. The links under “Search elsewhere” open a page at genealogy.net, GEDBAS, FamilySearch, the GOV, Matricula or OpenStreetMap in your browser when you click them.",
              },
              {
                browser:
                  "Your browser loads the web app once from the server, like any website. After that it runs offline.",
                desktop:
                  "It is installed on your computer and works entirely without the internet.",
                kind: "pair",
              },
              {
                kind: "text",
                text: "If something goes wrong in Urahn, it sends an anonymous error report so that I can fix the fault. It names the place in the program, the version of Urahn, your browser and operating system, and nothing from your family tree. You can switch this off in the settings, too.",
              },
            ],
            short: "No. Your family tree never leaves your device.",
            title: "Does Urahn send my data to the internet?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn sends no details about persons to an AI model or to any other service.",
              },
            ],
            short: "No.",
            title: "Does an AI read my data?",
          },
        ],
        title: "Your data",
      },
      {
        icon: "exchange",
        id: "moving",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "Export your tree from your current program as a GEDCOM file and open it in Urahn with “Bring your family tree”.",
              },
            ],
            short:
              "Yes. Urahn reads GEDCOM 5.5.1 and 7.0, and GEDZIP with pictures.",
            title: "Can I bring my family tree from another program?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn writes GEDCOM 5.5.1 and 7.0 as well as GEDZIP with all pictures. Or you save the whole project as a project file (.urahn).",
              },
            ],
            short: "Yes, at any time.",
            title: "Can I take my tree out again?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "This is how you take a tree from the browser to the desktop app, from a Mac to a Windows PC or to a phone.",
              },
              {
                kind: "note",
                text: "There is no automatic sync between devices.",
              },
            ],
            short:
              "With a project file (.urahn) that you open on the other device.",
            title: "How do I get my project onto another device?",
          },
        ],
        title: "Import and export",
      },
      {
        icon: "basics",
        id: "gedcom",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "The format is maintained by FamilySearch. Versions 5.5.1 and 7.0 are the common ones; Urahn reads and writes both.",
              },
              {
                kind: "link",
                page: "openGedcom",
                text: "Guide to opening a GEDCOM file",
              },
            ],
            short:
              "A text file ending in .ged that stores a family tree in a way nearly every family history program can read.",
            title: "What is a GEDCOM file?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "A GEDZIP (.gdz) packs the GEDCOM file and the pictures into one archive. Urahn reads and writes GEDZIP, but not every program does.",
              },
            ],
            short:
              "No. It only holds references to the pictures, not the pictures themselves.",
            title: "Does a GEDCOM file include the pictures?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "With Ancestry, photos and documents are not in the file. MyHeritage includes references to the photos.",
              },
              {
                kind: "link",
                page: "ancestry",
                text: "Guide to exporting from Ancestry",
              },
              {
                kind: "link",
                page: "myHeritage",
                text: "Guide to exporting from MyHeritage",
              },
            ],
            short:
              "As a GEDCOM file, which you export in the settings of your tree.",
            title: "How do I get my family tree out of Ancestry or MyHeritage?",
          },
          {
            parts: [
              {
                kind: "link",
                page: "compareLocal",
                text: "Six programs compared",
              },
            ],
            short:
              "Any program that you install and that keeps your tree on your computer, for example Urahn, Ahnenblatt, Gramps, MacFamilyTree and RootsMagic.",
            title: "Which family tree software works without the cloud?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Websites like Ancestry and MyHeritage require an account, and usually a subscription to search their archives. To record, organise and pass on your own research you need neither.",
              },
              {
                kind: "link",
                page: "compareOnline",
                text: "Online family tree sites compared",
              },
            ],
            short:
              "No. A program on your own device keeps a family tree without an account and without running costs.",
            title: "Do I need an account or a subscription for a family tree?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn is built to the Genealogical Proof Standard, the yardstick the Board for Certification of Genealogists sets for careful research. Among other things it asks that every fact names its source, and that conflicting evidence is kept until someone resolves it with reasons.",
              },
              {
                kind: "text",
                text: "In Urahn you add the entry in the parish register or the certificate right at the fact you have from it. The filter “No citations” in the list of people shows what is still missing. When you export a GEDCOM file, the citations go with it.",
              },
              {
                kind: "note",
                text: "If you only want to enter names and dates, you need none of this. Urahn doesn't ask and doesn't warn.",
              },
            ],
            short: "Yes, if you want it to. None of it is required.",
            title: "Does Urahn help me cite my sources properly?",
          },
        ],
        title: "GEDCOM and other programs",
      },
      {
        icon: "apps",
        id: "apps",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "There is nothing to install. Urahn also comes as a desktop app for macOS (Apple silicon and Intel) and for Windows 10 and 11. The interface comes in German, English, Spanish, French and Portuguese.",
              },
            ],
            short:
              "On any device with a current browser: computer, tablet and phone.",
            title: "Which devices does Urahn run on?",
          },
          {
            parts: [
              {
                browser:
                  "The project lives in the browser's storage. That is the quickest way to get to know Urahn, and it works on a phone as well.",
                desktop:
                  "The project is a folder on your disk. The app feels like a program of your system and copes with large collections of pictures and videos. For lasting work it is the better choice.",
                kind: "pair",
              },
              {
                kind: "note",
                text: "You can switch at any time. Save your project as a project file (.urahn) and open it in the other app.",
              },
            ],
            short:
              "Both do the same. They differ in where your project is stored.",
            title:
              "What is the difference between the web app and the desktop app?",
          },
        ],
        title: "Web app and desktop app",
      },
      {
        icon: "beta",
        id: "beta",
        items: [
          {
            parts: [
              {
                kind: "important",
                text: "Back up your project regularly during the beta.",
              },
              {
                kind: "text",
                text: "Urahn tells you when there is a new version and installs it at your click. Your projects stay where they are. Only version 0.1.0 still has to be replaced by hand with the new one.",
              },
            ],
            short:
              "You can work with Urahn, but things are still changing, and there may be bugs.",
            title: "What does “beta” mean?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "macOS therefore asks on the first start. The steps are on the home page below the download. On Windows only the installer from outside the Store warns; Urahn from the Microsoft Store is signed by Microsoft.",
              },
            ],
            short: "The Mac beta is not yet signed with Apple.",
            title: "Why does macOS warn during installation?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "People, families, places, sources and media without a limit, every view of the tree, GEDCOM files and saving your project as a file stay free. You can also design posters and cards for free and save or print them up to A4.",
              },
              {
                kind: "text",
                text: "Urahn Plus will probably cover posters from A3 up, on several sheets or for a print shop, posters and cards without “urahn.app”, and the name index. In the app they carry the “Plus” mark. While Urahn is in beta, they’re free too. Whether and when Urahn Plus comes, and what it costs, hasn’t been decided yet.",
              },
              {
                kind: "note",
                text: "What you use today without the “Plus” mark stays free, also if Urahn Plus comes. New things may belong to Plus, but nothing that is free will later cost money.",
              },
            ],
            short:
              "Urahn stays free. Later, Urahn Plus will probably be added for large posters and a few extras.",
            title: "What does Urahn cost?",
          },
        ],
        title: "Beta and price",
      },
    ],
    intro: "Is your question missing? Write to me.",
    labels: {
      browser: "In the browser",
      desktop: "Desktop app",
      important: "Important:",
      note: "Good to know:",
      topics: "Topics",
    },
    title: "Questions and answers",
  },
  guides: {
    description:
      "Guides to family history: family tree software and online sites compared, how to open a GEDCOM file, and how to export a tree from Ancestry or MyHeritage.",
    elsewhere: {
      faq: {
        link: "questions and answers",
        text: "Where Urahn stores your family tree and how you get it out again is in the",
      },
      glossary: {
        link: "glossary",
        text: "Words like proband, pedigree collapse and godparent are explained in the",
      },
    },
    intro:
      "Just starting your family tree, or switching to another program? Here are step-by-step guides and comparisons. Buttons and menus have the same names here as on your screen.",
    items: {
      ahnenblattMac: {
        description:
          "Ahnenblatt only runs on Windows. How to take your family tree to a Mac as a GEDCOM file, with sources and pictures, in five steps.",
        hero: {
          alt: "Sabine Wolf’s pedigree in Urahn, from her back to her great-great-grandparents. Each box has a number: Sabine 1, her father Dieter Wolf 2, her mother Renate Brandt 3, Renate’s parents 6 and 7.",
          caption:
            "The pedigree in Urahn, here with the sample family. After the import you’ll see your own tree the same way.",
          shot: "pedigree",
        },
        lead: "No. According to its manual, Ahnenblatt only runs on Windows. You save your tree in Ahnenblatt as a GEDCOM file and open it on the Mac in another program, for example in Urahn.",
        sections: [
          {
            paragraphs: [
              "The manual says Ahnenblatt saves all data in a GEDCOM file. It rewrites dates in GEDCOM’s notation as it does so, which can turn “ca. 1900” into “um 1900” (about 1900).",
              "Things only Ahnenblatt knows about, such as the start person in the navigator, aren’t in the file.",
            ],
            title: "What the GEDCOM file holds",
          },
          {
            paragraphs: [
              "Urahn reads GEDCOM 5.5.1 and 7.0 in the UTF-8, ANSI and ANSEL character sets. It also knows the additions German programs write under the GEDCOM-L addendum, such as call names, godparents and places with a GOV id.",
              "Anything Urahn doesn’t know, it keeps unchanged and writes back to the file on the next export.",
            ],
            title: "What Urahn reads from the file",
          },
          {
            paragraphs: [
              "“Speichern unter …” (Save as) creates a new file. Your Ahnenblatt file (.ahn) stays unchanged, and you can go on using Ahnenblatt on the Windows computer.",
              "Urahn runs on Windows too, so you can try it next to Ahnenblatt before you move.",
            ],
            title: "Can I keep using Ahnenblatt?",
          },
          {
            paragraphs: [
              "The labels are the German ones from the Ahnenblatt 4 manual. If something has a different name for you, look under “Datei” (File) for saving in another format.",
              "Urahn has no connection with Ahnenblatt.",
            ],
            title: "Good to know",
          },
        ],
        steps: [
          {
            path: ["Datei", "Speichern unter …", "GEDCOM-Datei (*.ged)"],
            text: "Open your family file in Ahnenblatt and click “Datei” (File), then “Speichern unter …” (Save as). Choose “GEDCOM-Datei (*.ged)” as the file type and save.",
            title: "Save as a GEDCOM file",
          },
          {
            text: "Ahnenblatt can create a new media folder as it saves and copy all pictures and files into it. If you’ve added pictures to people, accept that. The GEDCOM file itself only refers to the pictures.",
            title: "Take the pictures along",
          },
          {
            text: "Copy the .ged file and the media folder to the Mac, for example on a USB stick.",
            title: "Copy to the Mac",
          },
          {
            text: "Open app.urahn.app in the browser or start the desktop app for the Mac. Click “Bring your family tree” on the welcome screen and choose the .ged file. The report that follows lists what Urahn read.",
            title: "Open in Urahn",
          },
          {
            text: "Pictures whose file is still missing are marked “File missing” under Media in Urahn. Drag the files from the media folder there. Urahn recognises them by their file name.",
            title: "Match the pictures",
          },
        ],
        stepsTitle: "In five steps",
        title: "Is there a Mac version of Ahnenblatt?",
      },
      ancestry: {
        description:
          "How to export your family tree from Ancestry as a GEDCOM file: five steps through Tree Settings, with the click path. What the file leaves out.",
        hero: {
          alt: "The sources in Urahn, sorted by archive: three parish registers from Lindenthal, a birth register from Dresden, a family Bible and Hamburg passenger lists.",
          caption:
            "The source citations from the file get a list of their own in Urahn, sorted by archive. These are the sources of the sample family.",
          shot: "sources",
        },
        lead: "Ancestry lets you download your family tree as a GEDCOM file. The export is in Tree Settings; photos and documents aren't in the file.",
        sections: [
          {
            paragraphs: [
              "The GEDCOM file holds people, families, events, places and source citations. According to Ancestry, photos, documents and other media aren't included.",
              "Download the pictures that matter to you one by one from each person's page.",
            ],
            title: "What's in the file and what's missing",
          },
          {
            paragraphs: [
              "Only the owner of a tree can export it. Someone who sees it as a guest, contributor or editor won't find the export.",
              "You don't need a paid membership for it, so you can still download the file after cancelling, as long as your account exists.",
            ],
            title: "Who can export",
          },
          {
            paragraphs: [
              "The labels are those of December 2026. If something has a different name for you, look for the export in your tree's settings.",
              "Urahn has no connection with Ancestry.",
            ],
            title: "Good to know",
          },
        ],
        steps: [
          {
            path: ["Trees", "Your tree"],
            text: "Sign in to Ancestry, click the “Trees” tab and select the tree you want to export.",
            title: "Open the tree",
          },
          {
            path: ["More", "Tree Settings"],
            text: "In the toolbar on the left, click “More” (the three dots) and select “Tree Settings”.",
            title: "Go to Tree Settings",
          },
          {
            path: ["Export tree", "Export"],
            text: "Under “Manage your tree”, click “Export tree” and then “Export”.",
            title: "Start the export",
          },
          {
            text: "Ancestry puts the file together. For a large tree this takes a few minutes. If nothing has happened after ten, reload the page and click again.",
            title: "Wait for the file",
          },
          {
            path: ["Download Your GEDCOM File"],
            text: "Click “Download Your GEDCOM File”. The file comes as a ZIP archive; unpack it and you have a file ending in .ged.",
            title: "Download the file",
          },
        ],
        stepsTitle: "In five steps",
        title: "How do I export my family tree from Ancestry?",
      },
      macFamilyTreeWindows: {
        description:
          "MacFamilyTree only runs on Apple devices. How to take your family tree to a Windows computer as a GEDCOM file, with sources and pictures, in five steps.",
        hero: {
          alt: "Fan chart with five generations of ancestors around one person.",
          caption:
            "The fan chart in Urahn, here with the sample family. Fan chart, tree and pedigree work on the Mac, on Windows and in the browser.",
          shot: "fan",
        },
        lead: "No. MacFamilyTree only exists for the Mac, with MobileFamilyTree for iPhone and iPad. To move to Windows, you export your tree as a GEDCOM file and open it there in another program, for example in Urahn.",
        sections: [
          {
            paragraphs: [
              "The GEDCOM file holds people, families, events, places, sources and notes. It holds no pictures, only references to them. If you take the pictures along, MacFamilyTree puts them in a folder of their own during the export.",
              "GEDCOM has no place for saved charts and books. They stay in MacFamilyTree.",
            ],
            title: "What comes along",
          },
          {
            paragraphs: [
              "Urahn reads GEDCOM 5.5.1 and 7.0 in the UTF-8, ANSI and ANSEL character sets. Anything Urahn doesn’t know, it keeps unchanged and writes back to the file on the next export.",
              "On Windows, Urahn runs as a desktop app for Windows 10 and 11 or in the browser.",
            ],
            title: "What Urahn reads from the file",
          },
          {
            paragraphs: [
              "Urahn runs on the Mac, on Windows and in the browser. You take a project from one computer to another as a project file (.urahn), for example from your parents’ Mac to your own Windows laptop.",
            ],
            title: "Mac and Windows in one family",
          },
          {
            paragraphs: [
              "The steps describe MacFamilyTree 11. If something has a different name for you, look for the export in the “File” menu.",
              "Urahn has no connection with Synium Software, the maker of MacFamilyTree.",
            ],
            title: "Good to know",
          },
        ],
        steps: [
          {
            text: "Open your tree in MacFamilyTree and choose “File”, “Export” and “GEDCOM”.",
            title: "Open the export",
          },
          {
            text: "In the export window, choose all persons and UTF-8 as the format. Under media, you choose which kinds of files come along. For a move, take all of them.",
            title: "Choose the settings",
          },
          {
            text: "Click “Start GEDCOM Export”, choose a folder and save the file. Copy the .ged file and the pictures to the Windows computer, for example on a USB stick.",
            title: "Save and copy",
          },
          {
            text: "Open app.urahn.app in the browser or start the desktop app for Windows. Click “Bring your family tree” on the welcome screen and choose the .ged file. The report that follows lists what Urahn read.",
            title: "Open in Urahn",
          },
          {
            text: "Pictures whose file is still missing are marked “File missing” under Media in Urahn. Drag the files from the export folder there. Urahn recognises them by their file name.",
            title: "Match the pictures",
          },
        ],
        stepsTitle: "In five steps",
        title: "Is MacFamilyTree available for Windows?",
      },
      myHeritage: {
        description:
          "How to export your family tree from MyHeritage as a GEDCOM file: four steps through “Manage Trees”, with the click path. What happens to the photos.",
        hero: {
          alt: "The media in Urahn: drawings of a church and of towns, and painted portraits from the 18th century.",
          caption:
            "Photos you saved from your family site can be added back in Urahn and linked to the people in them. These are the media of the sample family.",
          shot: "media",
        },
        lead: "MyHeritage lets you export your family tree as a GEDCOM file. You start the export under “Manage Trees”, and the link to the file comes by email.",
        sections: [
          {
            paragraphs: [
              "A GEDCOM file is a text file and holds no photos. If you like, the file from MyHeritage refers to the photos on your family site.",
              "Save the pictures themselves separately while you still have access to your family site.",
            ],
            title: "What happens to the photos",
          },
          {
            paragraphs: [
              "Download the file before you delete your account. When the account goes, the tree goes with it.",
            ],
            title: "Before you delete your account",
          },
          {
            paragraphs: [
              "If you work with MyHeritage's program Family Tree Builder, export from the program's own menu, not from the website.",
            ],
            title: "Family Tree Builder",
          },
          {
            paragraphs: [
              "The labels are those of December 2026. If something has a different name for you, look for the export where your trees are managed.",
              "Urahn has no connection with MyHeritage.",
            ],
            title: "Good to know",
          },
        ],
        steps: [
          {
            text: "Log in to your family site at MyHeritage.",
            title: "Log in",
          },
          {
            path: ["Family tree", "Manage Trees"],
            text: "Move the mouse over “Family tree” and click “Manage Trees”.",
            title: "Manage Trees",
          },
          {
            path: ["Export to GEDCOM", "Begin the export"],
            text: "Click “Export to GEDCOM” next to the name of the tree. On the next page, choose whether the file should refer to your photos, and click “Begin the export”.",
            title: "Start the export",
          },
          {
            text: "MyHeritage sends you an email with a link to download the file ending in .ged.",
            title: "Download the file",
          },
        ],
        stepsTitle: "In four steps",
        title: "How do I export my family tree from MyHeritage?",
      },
      openGedcom: {
        description:
          "How to open a GEDCOM file (.ged): with a family history program, for example Urahn, right in the browser, with no account and no upload.",
        hero: {
          alt: "Urahn's welcome. One of three ways to start is “Bring your family tree”, for a GEDCOM file from Ancestry, MyHeritage or another program.",
          caption:
            "The welcome in the web app. The import starts with “Bring your family tree”.",
          shot: "import",
        },
        lead: "You open a GEDCOM file (.ged) with a family history program. In Urahn that works right in the browser, with nothing to install and no account, and the file doesn't leave your device.",
        sections: [
          {
            paragraphs: [
              "A GEDCOM file is a text file that stores a family tree in a way nearly every family history program can read. Its name ends in .ged.",
              "Versions 5.5.1 and 7.0 are the common ones. Urahn reads both.",
            ],
            title: "What is a GEDCOM file?",
          },
          {
            paragraphs: [
              "A GEDCOM file holds no pictures, only references to them. A GEDZIP (.gdz) packs the GEDCOM file and the pictures into one archive; Urahn opens it the same way.",
            ],
            title: "And the pictures?",
          },
          {
            paragraphs: [
              "Yes, because it's a text file. You'll see lines with codes such as INDI for a person or BIRT for a birth, but no family tree.",
              "To read and edit it, you need a family history program.",
            ],
            title: "Can I open the file in a text editor?",
          },
          {
            paragraphs: [
              "Urahn reads the file on your device and uploads it nowhere. That's true of the web app and of the desktop app.",
            ],
            title: "Does the file stay private?",
          },
        ],
        steps: [
          {
            text: "Open app.urahn.app in your browser or start the desktop app. You don't need an account.",
            title: "Open Urahn",
          },
          {
            text: "When Urahn welcomes you, click “Bring your family tree” and pick the file. In a new, empty project the overview has the same under “Already have a tree in another program?”. Click “Choose a file…” there or drop the file on it. Once you have projects, click your project’s name at the top left, then “Open a file…”.",
            title: "Choose the file",
          },
          {
            figure: {
              alt: "The “Import complete” report: 34 people, 14 families, 107 events, 11 places, 6 sources, 11 citations, 2 archives, 3 notes, 0 media.",
              caption:
                "The report after importing a GEDCOM file of the Lindner sample family.",
              shot: "import-report",
            },
            text: "Urahn reads the file and lists what it found: people, families, events, places, sources. Details only another program knows about are kept unchanged.",
            title: "Read the report",
          },
          {
            text: "Close the report. You'll then see your family tree as a tree, a fan chart or a pedigree. Urahn doesn't change the file itself.",
            title: "Look at the tree",
          },
        ],
        stepsTitle: "In four steps",
        title: "How do I open a GEDCOM file?",
      },
      startResearch: {
        description:
          "How to research German ancestors: what to write down first, which certificates a German Standesamt issues, and where church books before 1874 are.",
        hero: {
          alt: "A baptism entry from 1758 in the Lindenthal parish register, as a source in Urahn with page and entry number.",
          caption:
            "Every source has a page of its own in Urahn. This is a baptism entry from the sample family.",
          shot: "source",
        },
        lead: "Researching German ancestors starts with what you know. Write down your parents and grandparents, collect the family’s documents, then ask German register offices, archives and church book portals.",
        sections: [
          {
            paragraphs: [
              "Civil records take you back to the 1870s, church books often to the 17th century. Many church books only begin after the Thirty Years’ War (1618 to 1648), because older ones were lost.",
              "Church book entries are mostly written in the old German Kurrent script, Catholic ones often in Latin.",
            ],
            title: "How far back can I get?",
          },
          {
            paragraphs: [
              "No. Sites such as Ancestry and MyHeritage have large collections and DNA tests, but they cost money, and your tree then lives on their servers. To begin with, the family’s papers, the register offices, the archives and the church book portals are enough.",
            ],
            title: "Do I need an account with a genealogy site?",
          },
        ],
        steps: [
          {
            text: "Write down your name, date and place of birth, then the same for your parents and grandparents. Note where each fact comes from. A memory is a clue; only a record is evidence.",
            title: "Start with yourself",
          },
          {
            text: "Older relatives know names, places and occupations that no record holds. Ask about birthplaces, moves, your grandparents’ brothers and sisters, and photos. Write down the answers with the date you asked.",
            title: "Ask the family",
          },
          {
            text: "Many German families kept a Familienstammbuch, a family book with certificates or copies from the register office. From the Nazi period there is often an Ahnenpass listing ancestors with dates and places. Its entries were copied, so check them against the records. Letters, funeral cards and photos with names on the back help too.",
            title: "Look for papers at home",
          },
          {
            text: "Register offices (Standesämter) have recorded births, marriages and deaths in Prussia since 1 October 1874 and in the whole German Empire since 1 January 1876. You ask the office of the district where the event took place. The person concerned, their spouse, ancestors and descendants may apply; anyone else must show a legal interest (§ 62 PStG).",
            title: "Order certificates from the Standesamt",
          },
          {
            text: "A register office keeps its registers only for a set time: births 110 years, marriages 80 years and deaths 30 years (§ 5 PStG). After that it offers them to the public archive in charge, usually the town or district archive (§ 7 PStG). So for a birth in 1910, look in the archive first.",
            title: "Find older registers in the archives",
          },
          {
            figure: {
              alt: "The citations of a source in Urahn: page and entry number, date, the transcribed entry and the events it proves.",
              caption:
                "A transcribed entry becomes a citation in Urahn, together with the events it proves.",
              shot: "citations",
            },
            text: "Before register offices, parish priests entered baptisms, marriages and burials in church books. Catholic church books of many dioceses in Germany and Austria are free to view on Matricula. Protestant ones are mostly on Archion, which needs a pass. 30 days cost €19.90 (December 2026).",
            title: "Read church books before 1874",
          },
          {
            figure: {
              alt: "List of people with life dates, parents and partners, with filters such as “No citations” and “No parents” above it.",
              caption:
                "The filters of the list of people show who still lacks parents or citations.",
              shot: "persons",
            },
            text: "Enter every person with their dates in family history software, and attach to each fact the source it comes from. In Urahn the list of people shows who still lacks parents or citations.",
            title: "Keep everything in one place",
          },
        ],
        stepsTitle: "The first steps",
        title: "How to start researching your German ancestors",
      },
    },
    next: {
      figure: {
        alt: "Urahn's welcome. One of three ways to start is “Bring your family tree”, for a GEDCOM file from Ancestry, MyHeritage or another program.",
        caption: "In Urahn, “Bring your family tree” reads the file.",
        shot: "import",
      },
      link: "How do I open a GEDCOM file?",
      text: "You can open the file in any family history program, for example in Urahn, right in the browser.",
      title: "And then?",
    },
    path: "Click path",
    shortWay: "All the clicks at a glance",
    title: "Guides",
  },
  hero: {
    browser: "Or try Urahn in your browser right away.",
    lead: "Urahn turns names, photos and family stories into a family tree. You simply start, no manual needed. No account, no cloud.",
    note: "The beta is free and runs on macOS and Windows.",
    shotAlt:
      "Urahn showing the family tree of the sample family: four generations as a tree, next to it the selected person with parents and pictures.",
    title: "Your family tree. And it stays with you.",
  },
  imprint: {
    description: "Legal notice for Urahn: provider, address and contact.",
    contact: "Contact",
    credits: {
      paragraphs: [
        "The screenshots show an invented sample family. The historical portraits in them are works in the public domain or released under CC0, from the Rijksmuseum Amsterdam, the Metropolitan Museum of Art and the State Library of New South Wales. They do not show the invented persons they are assigned to. All other pictures of the sample family are illustrations.",
        "The typefaces Inter and Bricolage Grotesque are licensed under the SIL Open Font License 1.1. The Kurrent in the glossary is set in Wiegel Kurrent by Peter Wiegel (peter-wiegel.de), free also for commercial use.",
      ],
      title: "Picture credits",
    },
    liability: {
      paragraphs: [
        "The content of these pages was written with care. I cannot guarantee that it is correct, complete and up to date.",
        "This website links to pages of other providers. Their operators alone are responsible for the content there. When the links were set, no violations of law were apparent.",
      ],
      title: "Liability for content and links",
    },
    provider: "Information according to § 5 DDG (German Digital Services Act)",
    responsible:
      "Responsible for the content according to § 18 (2) MStV (German Interstate Media Treaty)",
    title: "Legal notice",
    vatId:
      "VAT identification number according to § 27 a of the German VAT Act",
  },
  meta: {
    description:
      "Urahn is family tree software for macOS, Windows and the browser. You simply start, and your tree stays with you: no account, no cloud. Opens GEDCOM files from Ancestry, MyHeritage and other programs.",
    imageAlt:
      "The Urahn app icon, rings cut from paper, next to the line “Your family tree. And it stays with you.”",
    locale: "en_GB",
    title: "Genealogy software without the cloud",
  },
  notFound: {
    home: "To the home page",
    text: "There is nothing at this address. Perhaps the page has moved.",
    title: "Page not found",
  },
  footer: { legal: "Legal", product: "Urahn", read: "Learn" },
  more: {
    faq: {
      link: "All questions",
      text: "Where your family tree is stored, how you bring it along and what the beta means.",
      title: "Questions and answers",
    },
    glossary: {
      link: "Open the glossary",
      text: "{count} genealogy terms from A to Z, each explained in two or three sentences.",
      title: "Glossary",
    },
    guides: {
      link: "All guides",
      text: "How-tos and comparisons for starting your research or switching programs.",
      title: "Guides",
    },
    news: {
      link: "All versions",
      text: "What the latest versions added.",
      title: "What's new in Urahn",
    },
    title: "Further reading",
  },
  nav: {
    crumbs: "Breadcrumb",
    download: "Download",
    faq: "FAQ",
    features: "Features",
    glossary: "Glossary",
    guides: "Guides",
    home: "Urahn, to the home page",
    homeCrumb: "Home",
    main: "Main navigation",
    menu: "Menu",
    menuClose: "Close menu",
    news: "What's new",
    openApp: "Open in the browser",
    language: "Language",
    skip: "Skip to content",
  },
  news: {
    all: {
      one: "The change in version {version}",
      other: "All {count} changes in version {version}",
    },
    description:
      "What has changed in Urahn: new features and fixes in the web app and the desktop app, newest version first.",
    detailDescription:
      "{headline}: Urahn version {version} of {date}, with every new feature and fix.",
    detailTitle: "Urahn {version}: {headline}",
    detailUpcomingDescription:
      "{headline}: what Urahn version {version} brings and the web app already has, with every change.",
    feed: {
      link: "Subscribe to the RSS feed",
      title: "What's new in Urahn",
    },
    neighbours: {
      label: "More versions",
      newer: "Newer version",
      older: "Older version",
    },
    others: "More",
    showAll: "The {count} changes since version {version}",
    since: "Since version {version}",
    upcoming: "Coming with version {version}",
    download: {
      link: "Go to the download",
      text: "You can download the newest desktop app for macOS and Windows from the home page.",
    },
    intro:
      "The web app gets every change as soon as it's ready. The desktop app gets it with the next version and asks at start-up whether to update. If you got it from the Microsoft Store, Windows updates it through the Store.",
    kinds: {
      feat: "New",
      fix: "Fixed",
      perf: "Faster",
      revert: "Taken back",
    },
    lead: "What has changed in Urahn, newest version first.",
    more: "Also new",
    title: "What's new in Urahn",
    unreleased: {
      text: "This came after version {version}. You can use it in the web app now; the desktop app gets it with the next version.",
      title: "Already in the web app",
    },
    version: "Version {version}",
  },
  ownership: {
    items: [
      {
        text: "You download Urahn and start. Nobody asks for your email address.",
        title: "No account",
      },
      {
        text: "You save your tree as a file and pass it on to whoever you like. The project file (.urahn) has all your pictures in it. A GEDCOM file can be read by other programs, too.",
        title: "A file that belongs to you",
      },
      {
        text: "Urahn goes online for the map, for new versions and with an anonymous error report if something goes wrong. Anything else happens when you ask for it, such as looking up a place. You can switch off the map and the error reports.",
        title: "Works without the internet",
      },
      {
        text: "Urahn sends no details about people to an AI model or to any other service.",
        title: "No AI reads along",
      },
    ],
    lead: "A family tree also holds people who are still alive. Their details are nobody else’s business. That’s why Urahn has no account and no cloud.",
    title: "Your tree stays with you",
  },
  press: {
    contact: {
      subject: "Press enquiry about Urahn",
      text: "For questions, a conversation or a demonstration, reach me by email. I usually answer within two working days.",
      title: "Contact",
    },
    description:
      "Urahn for press, blogs and societies: summary, facts, screenshots and contact.",
    facts: {
      items: [
        { text: "Program for family history research", title: "What" },
        {
          text: "macOS, Windows and in the browser, also on a phone",
          title: "Where it runs",
        },
        {
          text: "German, English, Spanish, French, Portuguese",
          title: "Languages",
        },
        {
          text: "GEDCOM 5.5.1 and 7.0, GEDZIP, its own project file (.urahn)",
          title: "Formats",
        },
        {
          text: "On your own device. No account, no cloud, no transfer of personal data.",
          title: "Where the data lives",
        },
        { text: "Public beta since December 2026, free", title: "Status" },
        { text: "Manuel Dugué, Dresden, Germany", title: "Developer" },
      ],
      title: "Facts",
    },
    images: {
      items: [
        { file: "/shots/tree-en-light.webp", label: "Family tree, light" },
        { file: "/shots/tree-en-dark.webp", label: "Family tree, dark" },
        { file: "/shots/fan-en-light.webp", label: "Fan chart, light" },
        { file: "/shots/fan-en-dark.webp", label: "Fan chart, dark" },
        {
          file: "/shots/person-en-light.webp",
          label: "A person's profile, light",
        },
        {
          file: "/shots/person-en-dark.webp",
          label: "A person's profile, dark",
        },
        {
          file: "/shots/persons-en-light.webp",
          label: "List of persons, light",
        },
        { file: "/shots/persons-en-dark.webp", label: "List of persons, dark" },
        { file: "/og-en.png", label: "Picture for shared links" },
        { file: "/logo.svg", label: "Mark (SVG)" },
        { file: "/app-icon.png", label: "App icon (PNG)" },
      ],
      text: "The pictures show an invented sample family and may be used for reports about Urahn.",
      title: "Pictures",
    },
    intro:
      "Everything you need to write about Urahn. You can try Urahn in the browser without signing up, with a sample family spanning eleven generations.",
    summary: {
      paragraphs: [
        "Urahn is family tree software that people can start using without a manual. The tree stays on their own device, with no account and no cloud.",
        "Persons, families, places, sources and pictures are kept in one project, stored as a folder on disk or in the browser's storage. Urahn shows the tree as a graph, a fan chart and a pedigree, takes dates the way the sources give them, checks for contradictions and names how two persons are related. It opens trees from other programs as GEDCOM files (5.5.1 and 7.0) and exports them the same way.",
      ],
      title: "Urahn in brief",
    },
    title: "Press",
  },
  privacy: {
    description:
      "Privacy at Urahn: no cookies, no accounts, no advertising. Your family tree never leaves your device.",
    controller: "Controller",
    intro:
      "Your family tree does not leave your device. Website and app set no cookies and have no accounts. Only anonymous page views are counted. If something goes wrong in the app, it sends an error report that holds nothing from your family tree.",
    sections: [
      {
        paragraphs: [
          "This website is hosted by Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, USA. When you open a page, Vercel processes the connection data needed for it: your IP address, date and time, the address requested and what your browser says about itself.",
          "This is necessary to deliver the page and to protect it against attacks (Art. 6 (1) (f) GDPR). Vercel acts as a processor. For the transfer to the USA, Vercel is certified under the EU-U.S. Data Privacy Framework.",
          "Fonts and pictures are served by this website itself. The only third-party content is the YouTube videos on the home page and in some guides, and each loads only once you click it (see “Videos”).",
        ],
        title: "Visiting the website",
      },
      {
        paragraphs: [
          "To see how many people visit this website and the web app, I use Vercel Web Analytics. The service sets no cookies and stores nothing on your device. It records the page requested, the page you came from, the country, and the kind of device, browser and operating system.",
          "To count visits, Vercel computes a short code from IP address and browser identification and discards it after 24 hours. The IP address itself is not stored, and the service does not recognise you across several days or websites. The basis is my legitimate interest in knowing the reach of the site without following its visitors (Art. 6 (1) (f) GDPR).",
          "In the web app only the fact that it was opened is counted, not what you look at in it. The desktop app counts nothing.",
        ],
        title: "Counting visits",
      },
      {
        paragraphs: [
          "The installers are hosted by GitHub (GitHub Inc., 88 Colin P Kelly Jr Street, San Francisco, CA 94107, USA). When you click a download, your browser fetches the file there and GitHub learns your IP address. GitHub’s privacy statement applies.",
        ],
        title: "Downloads",
      },
      {
        paragraphs: [
          "The home page and some guides show videos hosted by YouTube (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland). Until you start one, the page only shows a preview picture it serves itself and makes no connection to YouTube.",
          "Only when you click “Play video” does your browser load the player from youtube-nocookie.com, YouTube’s privacy-enhanced mode. Google then learns your IP address and details of your browser. YouTube may also store data on your device, and Google may transfer the data to the USA. By clicking you consent to this (Art. 6(1)(a) GDPR, § 25(1) TDDDG). Google’s privacy policy applies.",
          "The app shows the same videos at the first start and in a new project, there too only as a preview picture until you click one. In the desktop app the player loads through the page urahn.app/play, which loads nothing else and counts nothing. Nothing from your family tree goes to YouTube.",
        ],
        title: "Videos",
      },
      {
        paragraphs: [
          "The desktop app stores your projects on your device only. It transmits nothing about the people in your family tree, neither to me nor to anyone else.",
          "The web app at app.urahn.app is delivered by Vercel like this website. Your projects are kept in your browser’s storage on your device and are not uploaded.",
          "When Urahn shows a map, it loads the map tiles from OpenFreeMap (tiles.openfreemap.org). The service learns your IP address and the section of the map shown, but nothing about your family tree. You can switch maps off in Urahn’s settings.",
          "When you click “Look up place” on a place, Urahn sends its name, with the places it lies in, to Nominatim, the search service of OpenStreetMap (nominatim.openstreetmap.org). The service learns your IP address and the name you searched for. Before that, Urahn asks urahn.app whether this is still the right service. No place name goes along. If the service has changed, Urahn names the new one before it sends anything there. This happens only on your click, never by itself.",
          "On a person's profile and on the page of a place, “Search elsewhere” has links to other websites: the search of genealogy.net, GEDBAS, FamilySearch, the GOV and Matricula. Such a link carries the surname, given name, year of birth or place of birth, so that the search there is already filled in. It opens in your browser only when you click it, and the website learns what is in the address, as if you had typed it yourself. Point at the small globe next to a link to see what it carries. People marked as private get no such links.",
          "After it starts, the desktop app asks GitHub (github.com) whether there is a new version, and downloads it from there if you agree. GitHub learns your IP address, but nothing about your family tree.",
        ],
        title: "The app",
      },
      {
        paragraphs: [
          "If something goes wrong in Urahn that points to a fault in the program, the app sends an error report to Sentry (Functional Software, Inc., 45 Fremont Street, San Francisco, CA 94105, USA). The reports are stored in the EU, in Frankfurt am Main. This is how I learn of faults and can fix them (Art. 6 (1) (f) GDPR). Sentry acts as a processor.",
          "A report holds the kind of error, how Urahn noticed it, the place in the program code, the version of Urahn, the language of the interface, and browser and operating system. It holds no names, dates, places, notes or pictures from your family tree, no file names, and not the address of the page that was open. Urahn also leaves out the text of the error message, because it might quote content. Only a few fixed phrases of the browser such as “Load failed” are kept, taken from a list of Urahn’s own, not from the message.",
          "When a report is sent, Sentry learns your IP address but does not store it. No identifier links several reports to each other or to you. Your session is not recorded.",
          "You can switch error reports off in Urahn’s settings under “Error reports”. Urahn then makes no connection for them.",
        ],
        title: "Error reports",
      },
      {
        paragraphs: [
          "If you send me an email, I use your details to answer you (Art. 6 (1) (f) GDPR) and delete them once the matter is settled.",
        ],
        title: "Contact by email",
      },
      {
        paragraphs: [
          "You have the right to access the data processed about you, to have it corrected, erased or its processing restricted, to data portability and to object to the processing. Write to me at the address above.",
          "You can also lodge a complaint with a data protection supervisory authority, for example the one where you live.",
        ],
        title: "Your rights",
      },
    ],
    title: "Privacy",
    updated: "Last updated: December 2026",
  },
  showcases: [
    {
      alt: "Fan chart with five generations of ancestors around one person.",
      shot: "fan",
      text: "See your family as a tree, a fan chart or a pedigree. Click on someone, and everything arranges itself around them. You add parents, partners and children right in the tree.",
      title: "One click, and Grandma is in the centre",
    },
    {
      alt: "Profile of a person with portrait, pictures, life story, parents and places.",
      shot: "person",
      text: "You enter births, weddings, jobs and moves, and Urahn puts them in order as the story of a life. Family, photos and places are right beside it. And for every detail you can note where you got it from.",
      title: "A whole life on one page",
    },
    {
      alt: "List of people with life dates, parents and partners, with filters such as “No citations” and “No parents” above it.",
      shot: "persons",
      text: "Who has no parents yet, who has no date of birth, what has no source? The lists show you where to look next. And the search also finds what you once wrote in a note.",
      title: "Who is still missing?",
    },
  ],
  videos: {
    items: {
      addRelatives: {
        alt: "Video title card: “Add relatives, right in the tree” next to a family tree with Sabine Wolf.",
        caption:
          "Switch the tree to editing, click an empty place and add a parent, partner or child.",
        title: "Add relatives",
      },
      backup: {
        alt: "Video title card: “Back up your tree” next to the backup card of the app.",
        caption:
          "Save your whole project in one file. For other programs, export a GEDCOM file with the photos.",
        title: "Back up your tree",
      },
      kinship: {
        alt: "Video title card: “How are we related?” next to the kinship page, with Sabine Wolf and the word “uncle”.",
        caption:
          "Pick two people, and Urahn tells you how they are related. You see the path from one to the other, too.",
        title: "How are we related?",
      },
      openGedcom: {
        alt: "Video title card: “Open a GEDCOM file” next to a family tree.",
        caption:
          "How to open a GEDCOM file from Ancestry, MyHeritage or another program in Urahn, without an account and right in your browser.",
        title: "Open a GEDCOM file",
      },
      views: {
        alt: "Video title card: “Tree, fan & pedigree” next to a family tree.",
        caption:
          "The same family, once as a tree, once as a fan chart and once as a pedigree.",
        title: "Tree, fan chart or pedigree",
      },
    },
    lead: "In under a minute, the video shows how to open a GEDCOM file from Ancestry, MyHeritage or another program in Urahn, right in your browser and without an account.",
    more: "More short videos",
    note: "In English, with captions. Nothing loads from YouTube until you click “Play video”.",
    play: "Play video",
    title: "Already have a family tree? Bring it along.",
  },
};
