import type { SiteText } from "./types";

export const en: SiteText = {
  byline: {
    about:
      "I'm Manuel Dugué. I've been building software for over twenty years, now as a product engineer in Dresden, often for research institutes. Urahn is my own project, and I build it with as few parts as I can. The data stays with the people it belongs to. If something here is missing or out of date, write to me.",
    by: "By",
    home: "manuel.fyi",
    mail: "Send an email",
    title: "About me",
    updated: "Updated",
  },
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
              "Urahn is in beta. Printing and reports aren't there yet, and Urahn doesn't search online archives.",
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
      text: "Urahn also runs in the browser without installing anything, on a computer or a phone. Your data then lives in this browser on this device.",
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
        button: "Download for Windows",
        requirement: "For Windows 10 and 11 (64-bit)",
        steps: [
          "Open the downloaded file.",
          "Windows says “Windows protected your PC”. Click “More info” and then “Run anyway”.",
          "Follow the installer. Afterwards you find Urahn in the Start menu.",
        ],
        stepsTitle: "Installing Urahn",
      },
    },
    intro:
      "Urahn is in beta. You can work with it, but things still change. So export your family tree as a backup from time to time.",
    title: "Download Urahn",
    unsigned:
      "The beta is not yet signed with Apple and Microsoft, so both systems ask before the first start. The steps are listed under each download.",
  },
  facts: {
    items: [
      {
        text: "Urahn reads and writes GEDCOM 5.5.1 and 7.0, with pictures as GEDZIP. You bring your tree over from another program and can export it again at any time.",
        title: "GEDCOM import and export",
      },
      {
        text: "Urahn records a date the way the source gives it, such as “about 1740”, “before 1788” or a day in the Julian calendar, and sorts it correctly.",
        title: "Dates as the sources state them",
      },
      {
        text: "For every event you record how you know it, from a parish register, say, or a certificate from the registry office. One click shows what has no citation yet.",
        title: "Sources and citations",
      },
      {
        text: "Pick two people. Urahn names their relationship and shows the path that connects them.",
        title: "How are these two related?",
      },
      {
        text: "The checks find contradictions, such as a child said to be born before its mother, and take you to the spot.",
        title: "Checks for contradictions",
      },
      {
        text: "Photos, certificates, sound and film belong to the project. Cut a person’s portrait out of a group picture, and see places on the map.",
        title: "Pictures, documents, places",
      },
    ],
    title: "What else is inside",
  },
  faq: {
    contact: {
      subject: "Feedback on Urahn",
      text: "Tell me what does not work, what is missing or what gets in your way. Describe briefly what you did and what happened then. There is no need to send real family data.",
      title: "Found a bug or have a wish?",
    },
    description:
      "Questions and answers about Urahn: where your family tree lives, how it gets in and out again, and what the beta means.",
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
            title: "Where does my family tree live?",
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
                text: "Urahn fetches only two things from the network: the pictures of the map, which you can switch off in the settings, and, when you click for it, the coordinates of a place. For that the place name goes to OpenStreetMap's search service, and nothing else.",
              },
              {
                browser:
                  "Your browser loads the web app once from the server, like any website. After that it runs offline.",
                desktop:
                  "It is installed on your computer and works entirely without the internet.",
                kind: "pair",
              },
            ],
            short: "No. Details about persons do not leave your device.",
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
                text: "Export your tree from your current program as a GEDCOM file and drop it on Urahn's start screen.",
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
                text: "Urahn writes GEDCOM 5.5.1 and 7.0 as well as GEDZIP with all pictures. There is also the project file (.urahn), which holds a project completely.",
              },
            ],
            short: "At any time.",
            title: "And can I get out again?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "That is how a tree moves from the browser to the desktop app, from a Mac to a Windows PC or to a phone.",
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
                text: "Both systems therefore ask on the first start. The steps are on the home page below each download.",
              },
            ],
            short:
              "The beta versions are not yet signed with Apple and Microsoft.",
            title: "Why do macOS and Windows warn during installation?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "What applies after that has not been decided yet.",
              },
            ],
            short: "The beta is free.",
            title: "What does Urahn cost?",
          },
        ],
        title: "Beta and price",
      },
    ],
    intro:
      "The essentials about Urahn, answered briefly. If your question is missing, write to me.",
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
    intro:
      "Comparisons and step-by-step guides for anyone starting a family tree or taking one to another program. The steps use the words you see on the screen.",
    items: {
      ancestry: {
        description:
          "How to export your family tree from Ancestry as a GEDCOM file: five steps through Tree Settings, with the click path. What the file leaves out.",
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
      myHeritage: {
        description:
          "How to export your family tree from MyHeritage as a GEDCOM file: four steps through “Manage Trees”, with the click path. What happens to the photos.",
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
          alt: "Urahn's start screen. Under “Start something new” is “Import a file” with the button “Choose file…”.",
          caption:
            "The web app's start screen. The import starts under “Import a file”.",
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
            text: "On the start screen, under “Import a file”, click “Choose file…” and pick the file. You can also drag it onto the window.",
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
    },
    next: {
      figure: {
        alt: "Urahn's start screen. Under “Start something new” is “Import a file” with the button “Choose file…”.",
        caption: "In Urahn, “Choose file…” on the start screen reads the file.",
        shot: "import",
      },
      link: "How do I open a GEDCOM file?",
      text: "With the file you can open your family tree in any family history program, for example in Urahn, right in the browser.",
      title: "And then?",
    },
    path: "Click path",
    shortWay: "All the clicks at a glance",
    title: "Guides",
  },
  hero: {
    browser: "Or try it in the browser right away.",
    lead: "Urahn is an app for your family tree: people, families, sources and pictures in one place. Everything is stored on your own device, with no account and no cloud.",
    note: "Urahn is in beta and runs on macOS and Windows.",
    shotAlt:
      "Urahn showing the family tree of the sample family: four generations as a tree, next to it the selected person with parents and pictures.",
    title: "Family history that stays with you.",
  },
  imprint: {
    description: "Legal notice for Urahn: provider, address and contact.",
    contact: "Contact",
    credits: {
      paragraphs: [
        "The screenshots show an invented sample family. The historical portraits in them are works in the public domain or released under CC0, from the Rijksmuseum Amsterdam, the Metropolitan Museum of Art and the State Library of New South Wales. They do not show the invented persons they are assigned to. All other pictures of the sample family are illustrations.",
        "The typefaces Inter and Bricolage Grotesque are licensed under the SIL Open Font License 1.1.",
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
      "Urahn is family tree software for macOS, Windows and the browser. People, sources and pictures stay on your device, with no account and no cloud. Reads GEDCOM from Ancestry, MyHeritage and other programs.",
    imageAlt:
      "Urahn showing the family tree of a family across four generations.",
    locale: "en_GB",
    title: "Urahn: family tree software for Mac and Windows, no cloud",
  },
  notFound: {
    home: "To the home page",
    text: "There is nothing at this address. Perhaps the page has moved.",
    title: "Page not found",
  },
  nav: {
    download: "Download",
    features: "Features",
    home: "Urahn, to the home page",
    main: "Main navigation",
    openApp: "Open in the browser",
    otherLanguage: "Deutsch",
    skip: "Skip to content",
  },
  ownership: {
    items: [
      {
        text: "You download Urahn and start. Nobody asks for your email address.",
        title: "No account",
      },
      {
        text: "A project is a folder on your disk: a SQLite database and your pictures as they are. You can back it up, copy it and pass it on like any other file.",
        title: "Files that belong to you",
      },
      {
        text: "Urahn works without the internet. It goes online only for the map, which can be switched off, and when you look up the coordinates of a place.",
        title: "Works offline",
      },
      {
        text: "Details about people are not sent to any AI model or to any other service.",
        title: "No AI, no profiling",
      },
    ],
    lead: "A family tree holds your family’s data, including that of the living. So it stays on your device.",
    title: "Your data stays with you",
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
        { file: "/favicon.svg", label: "Mark (SVG)" },
      ],
      text: "The pictures show an invented sample family and may be used for reports about Urahn.",
      title: "Pictures",
    },
    intro:
      "Everything you need to write about Urahn. You can try Urahn in the browser without signing up, with a sample family spanning nine generations.",
    summary: {
      paragraphs: [
        "Urahn is a program for family history research that keeps the family tree on your own device: no account and no cloud.",
        "Persons, families, places, sources and pictures live in one project, stored as a folder on disk or in the browser's storage. Urahn shows the tree as a graph, a fan chart and a pedigree, takes dates the way the sources give them, checks for contradictions and names how two persons are related. Through GEDCOM 5.5.1 and 7.0 a tree moves in from other programs and out again at any time.",
      ],
      title: "Urahn in brief",
    },
    title: "Press",
  },
  privacy: {
    description:
      "Privacy at Urahn: no cookies, no visit tracking, no accounts. Your family tree stays on your device.",
    controller: "Controller",
    intro:
      "This website sets no cookies, does not measure visits and has no accounts. Your family tree does not leave your device.",
    sections: [
      {
        paragraphs: [
          "This website is hosted by Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, USA. When you open a page, Vercel processes the connection data needed for it: your IP address, date and time, the address requested and what your browser says about itself.",
          "This is necessary to deliver the page and to protect it against attacks (Art. 6 (1) (f) GDPR). Vercel acts as a processor. For the transfer to the USA, Vercel is certified under the EU-U.S. Data Privacy Framework.",
          "Fonts and pictures are served by this website itself. No third-party content is embedded.",
        ],
        title: "Visiting the website",
      },
      {
        paragraphs: [
          "The installers are hosted by GitHub (GitHub Inc., 88 Colin P Kelly Jr Street, San Francisco, CA 94107, USA). When you click a download, your browser fetches the file there and GitHub learns your IP address. GitHub’s privacy statement applies.",
        ],
        title: "Downloads",
      },
      {
        paragraphs: [
          "The desktop app stores your projects on your device only. It transmits nothing about you or the people in your family tree, neither to me nor to anyone else.",
          "The web app at app.urahn.app is delivered by Vercel like this website. Your projects are kept in your browser’s storage on your device and are not uploaded.",
          "When Urahn shows a map, it loads the map tiles from OpenFreeMap (tiles.openfreemap.org). The service learns your IP address and the section of the map shown, but nothing about your family tree. You can switch maps off in Urahn’s settings.",
          "When you click “Look up coordinates” on a place, Urahn sends the name of the place to Nominatim, the search service of OpenStreetMap (nominatim.openstreetmap.org). The service learns your IP address and the name you searched for. This happens only on your click, never by itself.",
          "After it starts, the desktop app asks GitHub (github.com) whether there is a new version, and downloads it from there if you agree. GitHub learns your IP address, but nothing about your family tree.",
        ],
        title: "The app",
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
      text: "Switch between tree, fan chart and pedigree. One click puts another person in the centre, and in edit mode you add parents, partners and children right in the tree.",
      title: "One family tree, three views",
    },
    {
      alt: "Profile of a person with portrait, pictures, life story, parents and places.",
      shot: "person",
      text: "Birth, marriage, occupation, a move: events add up to a life story. Next to it are family, pictures and places, and for every detail the source it comes from.",
      title: "Every person with their story",
    },
    {
      alt: "List of people with life dates, parents and partners, with filters such as “No citations” and “No parents” above it.",
      shot: "persons",
      text: "Who has no parents yet, whose date of birth is missing, what is not backed by a source? The lists show where to continue, and the search also finds what is written in notes and events.",
      title: "See what is still missing",
    },
  ],
};
