export default {
  create: {
    action: "Neues Projekt",
    defaultName: "Meine Familie",
    nameLabel: "Projektname",
    title: "Neues Projekt anlegen",
  },
  delete: {
    confirm: "Projekt löschen",
    description:
      "„{{name}}“ wird mit allen Daten und Medien von diesem Gerät entfernt. Das lässt sich nicht rückgängig machen.",
    forgetDescription:
      "„{{name}}“ wird aus der Liste entfernt. Der Ordner auf der Festplatte bleibt erhalten.",
    title: "Projekt löschen?",
  },
  demo: {
    action: "Demo-Projekt laden",
    description:
      "Neun Generationen der Familie Lindner – mit Mehrfachehen, Taufpaten, Ahnenschwund und Quellenbelegen.",
  },
  folder: {
    create: "Projektordner anlegen …",
    open: "Projektordner öffnen …",
  },
  import: {
    action: "Datei importieren",
    description: ".tilia-Archiv, GEDCOM (.ged) oder GEDZIP (.gdz)",
    drop: "Datei hier ablegen",
  },
  location: { folder: "Ordner", opfs: "Im Browser gespeichert" },
  opening: "Projekt wird geöffnet …",
  projects: {
    empty: "Noch keine Projekte auf diesem Gerät.",
    title: "Deine Projekte",
  },
  tagline: "Ahnenforschung, lokal und präzise.",
} as const;
