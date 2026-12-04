import type { SiteText } from "./types";

export const en: SiteText = {
  download: {
    allReleases: "All versions and changes",
    browser: {
      link: "Open Urahn in the browser",
      text: "Urahn also runs without installing anything, on a computer and on a phone. Your data then lives in this browser on this device.",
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
      "Urahn is in beta: you can work with it, but things still change. So export your family tree as a backup from time to time.",
    title: "Download Urahn",
    unsigned:
      "The beta is not yet signed with Apple and Microsoft, so both systems ask before the first start. The steps are listed under each download.",
  },
  facts: {
    items: [
      {
        text: "Urahn reads and writes GEDCOM 5.5.1 and 7.0, with pictures as GEDZIP. Your tree moves in from another program and can move out again whenever you like.",
        title: "GEDCOM in and out",
      },
      {
        text: "“About 1740”, “before 1788” or a day in the Julian calendar: Urahn records a date the way the source gives it and still sorts it correctly.",
        title: "Dates as the sources state them",
      },
      {
        text: "Parish register, civil registry, family bible: for every event you record how you know it. One click shows what has no citation yet.",
        title: "Sources and citations",
      },
      {
        text: "Pick two people. Urahn names their relationship and shows the path that connects them.",
        title: "How are these two related?",
      },
      {
        text: "A child born before its mother? The checks find contradictions and oddities and take you to the spot.",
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
                text: "The storage belongs to the browser: clearing its site data removes the project too, and when space gets very tight a browser can, in rare cases, tidy up on its own. So save your project as a project file (.urahn) now and then.",
              },
              {
                kind: "text",
                text: "For research over many years, the desktop app is the best choice: there the project is a folder on your disk.",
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
        title: "In and out",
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
                text: "You do not have to commit: with a project file (.urahn) a family tree moves from one to the other at any time.",
              },
            ],
            short:
              "Both do the same. The difference is where your project lives.",
            title: "Web app or desktop app: what is the difference?",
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
      "Urahn is an app for family history: family tree, sources and pictures on your own device. No account, no cloud. For macOS, Windows and the browser.",
    imageAlt:
      "Urahn showing the family tree of a family across four generations.",
    locale: "en_GB",
    title: "Urahn: family history that stays with you",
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
        text: "Urahn works without the internet. It goes online only for the map, when you look up the coordinates of a place, and for an anonymous error report if something goes wrong. Map and error reports can be switched off.",
        title: "Works offline",
      },
      {
        text: "Details about people are not sent to any AI model or to any other service.",
        title: "No AI, no profiling",
      },
    ],
    lead: "A family tree holds your family’s data, including that of the living. So it stays where you put it.",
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
      "Privacy at Urahn: no cookies, no accounts, no advertising. Your family tree never leaves your device.",
    controller: "Controller",
    intro:
      "In short: your family tree never leaves your device. Website and app work without cookies and without accounts. Only anonymous page views are counted, and if something goes wrong in the app, it sends an error report that holds nothing from your family tree.",
    sections: [
      {
        paragraphs: [
          "This website is hosted by Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, USA. When you open a page, Vercel processes the connection data needed for it: your IP address, date and time, the address requested and what your browser says about itself.",
          "This is necessary to deliver the page and to protect it against attacks (Art. 6 (1) (f) GDPR). Vercel acts as a processor. For the transfer to the USA, Vercel is certified under the EU-U.S. Data Privacy Framework.",
          "Fonts and pictures are served by this website itself. Third-party content is embedded in one place only: the video on the home page, and only once you click it (see “Video”).",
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
          "The home page shows a video hosted by YouTube (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland). Until you start it, the page only shows a preview picture it serves itself and makes no connection to YouTube.",
          "Only when you click “Play video” does your browser load the player from youtube-nocookie.com, YouTube’s privacy-enhanced mode. Google then learns your IP address and details of your browser. YouTube may also store data on your device, and Google may transfer the data to the USA. By clicking you consent to this (Art. 6(1)(a) GDPR, § 25(1) TDDDG). Google’s privacy policy applies.",
        ],
        title: "Video",
      },
      {
        paragraphs: [
          "The desktop app stores your projects on your device only. It transmits nothing about the people in your family tree, neither to me nor to anyone else.",
          "The web app at app.urahn.app is delivered by Vercel like this website. Your projects are kept in your browser’s storage on your device and are not uploaded.",
          "When Urahn shows a map, it loads the map tiles from OpenFreeMap (tiles.openfreemap.org). The service learns your IP address and the section of the map shown, but nothing about your family tree. You can switch maps off in Urahn’s settings.",
          "When you click “Look up coordinates” on a place, Urahn sends the name of the place to Nominatim, the search service of OpenStreetMap (nominatim.openstreetmap.org). The service learns your IP address and the name you searched for. This happens only on your click, never by itself.",
          "After it starts, the desktop app asks GitHub (github.com) whether there is a new version, and downloads it from there if you agree. GitHub learns your IP address, but nothing about your family tree.",
        ],
        title: "The app",
      },
      {
        paragraphs: [
          "If something goes wrong in Urahn that points to a fault in the program, the app sends an error report to Sentry (Functional Software, Inc., 45 Fremont Street, San Francisco, CA 94105, USA). The reports are stored in the EU, in Frankfurt am Main. This is how I learn of faults and can fix them (Art. 6 (1) (f) GDPR). Sentry acts as a processor.",
          "A report holds the kind of error, the place in the program code, the version of Urahn, the language of the interface, and browser and operating system. It holds no names, dates, places, notes or pictures from your family tree, no file names, and not the address of the page that was open. Urahn also leaves out the text of the error message, because it might quote content.",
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
      text: "Switch between tree, fan chart and pedigree. One click puts another person in the centre, and in edit mode you add parents, partners and children where they belong: right in the tree.",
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
  video: {
    alt: "Video title card: “Open a GEDCOM file” next to a family tree.",
    lead: "In under a minute: open a GEDCOM file from Ancestry, MyHeritage or another program in Urahn, without an account and right in your browser.",
    note: "Captions are available. YouTube loads the video only when you click “Play video”.",
    play: "Play video",
    title: "Bring your family tree along",
  },
};
