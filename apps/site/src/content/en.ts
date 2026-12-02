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
        text: "Urahn works without the internet. It goes online only for the map, which can be switched off, and when you look up the coordinates of a place.",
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
  privacy: {
    description:
      "Privacy at Urahn: no cookies, no visit tracking, no accounts. Your family tree stays on your device.",
    controller: "Controller",
    intro:
      "In short: this website sets no cookies, does not measure visits and has no accounts. Your family tree does not leave your device.",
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
};
