export default {
  create: {
    action: "Neues Projekt",
    defaultName: "Meine Familie",
    nameLabel: "Projektname",
    title: "Neues Projekt",
  },
  delete: {
    confirm: "Projekt löschen",
    description:
      "„{{name}}“ wird mit allen Daten und Medien von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.",
    forgetDescription:
      "„{{name}}“ verschwindet nur aus dieser Liste. Der Ordner auf deinem Gerät bleibt erhalten.",
    title: "Projekt löschen?",
  },
  demo: {
    actionLarge: "Große Familie laden (3.000 Personen)",
    loading: "Beispielprojekt wird erstellt …",
    action: "Demo-Projekt laden",
    description:
      "Neun Generationen der Familie Lindner – mit mehreren Ehen, Taufpaten, Ahnenschwund und Belegen.",
    title: "Zum Ausprobieren",
  },
  folder: {
    create: "Neuer Projektordner …",
    open: "Projektordner öffnen …",
  },
  import: {
    action: "Datei importieren",
    description: ".tilia-Datei, GEDCOM (.ged) oder GEDZIP (.gdz)",
    drop: "Datei hier ablegen",
  },
  location: { folder: "Ordner", opfs: "Im Browser gespeichert" },
  opening: "Projekt wird geöffnet …",
  projects: {
    empty: "Noch keine Projekte auf diesem Gerät.",
    title: "Deine Projekte",
  },
  tagline: "Familienforschung, die bei dir bleibt.",
} as const;
