export default {
  plus: {
    section: "Urahn Plus",
    text: "Urahn stays free. Urahn Plus will probably be added later, for large posters for example. Everything is free during the beta.",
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
    feedback: "Tell us what you notice:",
    section: "Beta",
    text: "Urahn is still in beta. Some things will change, and mistakes can happen. Save your project as a file now and then.",
  },
  about: {
    credits:
      "The historical portraits of the sample families are works in the public domain or released under CC0, from the Rijksmuseum Amsterdam, the Metropolitan Museum of Art and the State Library of New South Wales. They do not show the invented persons they are assigned to. All other sample pictures are illustrations.",
    follow: "News, guides and videos",
    licenses: "Licences of the software used",
    licensesFailed: "The licence texts could not be loaded.",
    maps: "Map data: © OpenStreetMap contributors. Map tiles: OpenFreeMap. Place lookup: Nominatim. Place directory: GeoNames, shortened (CC BY 4.0).",
    support: "Enjoying Urahn? You can buy us a coffee on Ko-fi.",
    supportLink: "Buy us a coffee",
    section: "About Urahn",
    website: "Website",
    whatsNew: "What’s new",
    version: "Version",
    builtOn: "built {{day}}",
    copyVersion: "Copy version",
    versionCopied: "Copied",
  },
  appearance: {
    dark: "Dark",
    label: "Appearance",
    light: "Light",
    system: "Automatic",
  },
  errorReports: {
    hint: "Anonymous, when something goes wrong. They contain nothing from your family tree.",
    label: "Error reports",
  },
  maps: {
    hint: "The map images come from OpenFreeMap.",
    label: "Maps",
  },
  nameScript: {
    "as-entered": "As entered",
    hint: "For example Pinyin instead of Chinese characters.",
    label: "Names in other scripts",
    latin: "In Latin script",
  },
  keys: {
    label: "Single-key shortcuts",
    hint: "For example E to edit. Shortcuts with {{key}} always work.",
    overview: "All keyboard shortcuts",
  },
  language: { label: "Language" },
  project: {
    homePerson: "Home person",
    homePersonHint: "The family tree and kinship open with this person.",
    name: "Project name",
    section: "Project",
  },
  tint: {
    hint: "Applies to Tree, Map, Time, Fan and Pedigree.",
    label: "Colors in the family views",
    sex: "Sex",
    surname: "Surname",
  },
  scroll: {
    auto: "Automatic",
    hint: "Does your mouse move the picture instead of zooming? Then choose “Zoom”.",
    label: "Scrolling in trees",
    pan: "Move",
    zoom: "Zoom",
  },
  section: "Display",
  storage: { section: "Storage and backup" },
  title: "Settings",
  preview: {
    features: {},
    hint: "Try out what we are still working on. It may change or disappear again. What you switch on applies to this device only.",
    section: "Preview features",
  },
  switch: {
    off: "Off",
    on: "On",
  },
  welcome: {
    section: "Welcome",
    show: "Show now",
  },
} as const;
