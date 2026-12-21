export default {
  plus: {
    section: "Urahn Plus",
    text: "Urahn stays free. Later, Urahn Plus will probably be added for what turns your family tree into something bigger, such as a poster for the wall. While Urahn is in beta, you can use everything for free, including what is marked “Plus”.",
    free: {
      title: "Always free",
      records:
        "People, families, places, sources and media, as many as you like",
      views: "Every view of your family tree",
      files: "Opening and sharing GEDCOM files, saving your project as a file",
      posters:
        "Designing posters and cards and saving or printing them up to A4",
    },
    paid: {
      title: "Probably part of Plus later",
      large: "Posters from A3 up, on several sheets or for a print shop",
      credit: "Posters and cards without “urahn.app”",
      register: "Grid squares and the name index",
    },
    promise:
      "What you use today without the “Plus” mark stays free, also if Urahn Plus comes. New things may belong to Plus, but nothing that is free will later cost money.",
  },
  beta: {
    feedback: "Anything you notice helps. Write to",
    section: "Beta",
    text: "Urahn is still in beta. The foundations are in place, but some things will change and mistakes can happen. Your data stays on your device all the same; still, save your project as a file now and then.",
  },
  about: {
    credits:
      "The historical portraits of the sample families are works in the public domain or released under CC0, from the Rijksmuseum Amsterdam, the Metropolitan Museum of Art and the State Library of New South Wales. They do not show the invented persons they are assigned to. All other sample pictures are illustrations.",
    follow: "News, guides and videos",
    licenses: "Licences of the software used",
    licensesFailed: "The licence texts could not be loaded.",
    maps: "Map data: © OpenStreetMap contributors. Map tiles: OpenFreeMap. Place lookup: Nominatim.",
    support: "Enjoying Urahn? You can buy us a coffee on Ko-fi.",
    supportLink: "Buy us a coffee",
    section: "About Urahn",
    website: "Website",
    whatsNew: "What’s new",
    version: "Version",
    builtOn: "built {{day}}",
    copyVersion: "Copy version",
    versionCopied: "Copied",
    versionWeb:
      "The web app is always up to date and updates itself. The characters after the number name the exact build. If you write to us about a problem, just copy the version into your message.",
  },
  appearance: {
    dark: "Dark",
    label: "Appearance",
    light: "Light",
    system: "Automatic",
  },
  errorReports: {
    hint: "If something goes wrong, Urahn sends an anonymous error report so the fault can be fixed. It names the place in the program, the version of Urahn, your browser and operating system, and nothing from your family tree.",
    label: "Error reports",
  },
  maps: {
    hint: "Urahn loads map images from OpenFreeMap. With maps switched off, it makes no connection for them.",
    label: "Maps",
  },
  nameScript: {
    "as-entered": "As entered",
    hint: "If a name is entered in, say, Chinese characters and also in Pinyin, trees, lists and charts can show the Latin form. The person’s page always shows both.",
    label: "Names in other scripts",
    latin: "In Latin script",
  },
  keys: {
    label: "Single-key shortcuts",
    hint: "Keys like E or N do something on their own. With voice control or an unsteady hand, it is better to switch them off; shortcuts with {{key}} keep working.",
    overview: "All keyboard shortcuts",
  },
  language: { label: "Language" },
  project: {
    homePerson: "Home person",
    homePersonHint:
      "The tree and the ancestors open with this person, and relationships are worked out from them. It changes nothing in the data.",
    name: "Project name",
    section: "Project",
  },
  scroll: {
    auto: "Automatic",
    hint: "Automatic zooms with a mouse wheel and moves the view with two fingers on a trackpad. If Urahn takes your mouse for a trackpad, a Magic Mouse for example, choose “Zoom”. Scrolling with {{key}} held or pinching always zooms.",
    label: "Scrolling in trees",
    pan: "Move",
    zoom: "Zoom",
  },
  section: "Display",
  storage: { section: "Storage and backup" },
  title: "Settings",
  preview: {
    features: {
      zusammenfuehren: {
        label: "Merge family trees",
        hint: "Merge a GEDCOM file into the open tree instead of making a new project from it.",
      },
    },
    hint: "Try out what we are still working on. It may change or disappear again. What you switch on applies to this device only.",
    section: "Preview features",
  },
  switch: {
    off: "Off",
    on: "On",
  },
  welcome: {
    hint: "The three ways to begin, short videos and where your data is kept.",
    section: "Welcome",
    show: "Show now",
  },
} as const;
