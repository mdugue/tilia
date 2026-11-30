export default {
  appearance: {
    dark: "Dunkel",
    label: "Erscheinungsbild",
    light: "Hell",
    system: "Automatisch",
  },
  maps: {
    hint: "Karten laden ihre Kacheln von OpenFreeMap. Ausgeschaltet stellt Tilia dafür keine Verbindung her.",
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
    folder: "Projektordner auf diesem Gerät",
    memory: "Nur im Arbeitsspeicher – geht beim Schließen verloren",
    opfs: "Im Browser gespeichert (OPFS)",
    section: "Speicherort",
  },
  title: "Einstellungen",
} as const;
