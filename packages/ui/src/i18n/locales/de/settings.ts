export default {
  appearance: {
    dark: "Dunkel",
    label: "Erscheinungsbild",
    light: "Hell",
    system: "Automatisch",
  },
  maps: {
    hint: "Kartenbilder lädt Urahn von OpenFreeMap. Sind Karten ausgeschaltet, stellt Urahn dafür keine Verbindung her.",
    label: "Karten",
    off: "Aus",
    on: "An",
  },
  language: { label: "Sprache" },
  project: {
    homePerson: "Startperson",
    homePersonHint: "Mit ihr öffnen sich Stammbaum und Vorfahren.",
    name: "Projektname",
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
