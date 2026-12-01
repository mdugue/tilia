export default {
  appearance: {
    dark: "Dunkel",
    label: "Erscheinungsbild",
    light: "Hell",
    system: "Automatisch",
  },
  maps: {
    hint: "Karten laden ihre Kacheln von OpenFreeMap. Ausgeschaltet stellt Urahn dafür keine Verbindung her.",
    label: "Karten",
    off: "Aus",
    on: "An",
  },
  language: { de: "Deutsch", en: "English", label: "Sprache" },
  project: {
    homePerson: "Startperson",
    homePersonHint: "Mit ihr öffnen sich Stammbaum und Vorfahren.",
    name: "Projektname",
    rebuildSearch: "Suchindex neu aufbauen",
    rebuildSearchDone: "Suchindex erneuert",
    section: "Projekt",
  },
  section: "Darstellung",
  storage: {
    folder:
      "In einem Ordner auf deinem Gerät. Urahn schreibt Datenbank und Medien direkt dorthin.",
    section: "Speicherort und Sicherung",
  },
  title: "Einstellungen",
  welcome: {
    atStart: "Einführung bei jedem Start zeigen",
    section: "Einführung",
    show: "Jetzt zeigen",
  },
} as const;
