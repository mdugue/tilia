export default {
  backup: {
    browser:
      "Speichere regelmäßig eine Sicherungskopie, am besten am Ende jeder Sitzung. Sie enthält alle Daten und Medien, und aus ihr legst du das Projekt jederzeit wieder an.",
    desktop:
      "Für eine Sicherung kopierst du den Projektordner oder speicherst eine Sicherungskopie, etwa auf einer externen Festplatte.",
    memory:
      "Speichere eine Sicherungskopie, bevor du den Tab schließt oder neu lädst. Sonst geht dein Projekt verloren.",
  },
  data: {
    browser:
      "In diesem Browser auf diesem Gerät, nicht in einer Cloud und nicht auf deinen anderen Geräten. Löschst du die Website-Daten des Browsers, sind auch deine Projekte gelöscht.",
    desktop:
      "Auf deinem Computer. Jedes Projekt ist ein gewöhnlicher Ordner mit der Datenbank und deinen Medien. Er liegt unter Dokumente › Urahn oder dort, wo du ihn anlegst.",
    evictable:
      "Wird der Speicherplatz knapp, darf der Browser sie auch von sich aus entfernen.",
    folderTip:
      "Mit einem Projektordner arbeitest du stattdessen direkt in einem Ordner auf deiner Festplatte.",
    memory:
      "Dieser Browser gibt Urahn gerade keinen dauerhaften Speicher, etwa im privaten Modus. Alles bleibt nur, bis du den Tab schließt oder neu lädst.",
    persisted: "Der Browser hat zugesagt, sie nicht von sich aus zu entfernen.",
  },
  kept: {
    line: "Alles bleibt auf deinem Gerät, ohne Konto und ohne Cloud.",
    memory:
      "Dieser Browser behält gerade nichts: Speichere eine Sicherungskopie, bevor du den Tab schließt.",
    more: "Wo genau?",
  },
  language: "Sprache",
  lead: "Womit möchtest du anfangen?",
  reopen: "Einführung zeigen",
  tasks: {
    demo: {
      description: "Neun Generationen der Familie Lindner zum Ausprobieren.",
      title: "Beispielfamilie ansehen",
    },
    import: {
      description:
        "Eine GEDCOM-Datei aus Ancestry, MyHeritage, Gramps oder einem anderen Programm, oder eine Projektdatei von Urahn.",
      title: "Stammbaum aus einem anderen Programm holen",
    },
    own: {
      description: "Du trägst dich ein, dann deine Eltern und Großeltern.",
      title: "Mit meiner Familie beginnen",
    },
  },
  title: "Willkommen bei Urahn",
  videos: {
    consent: "Ein Klick lädt das Video von YouTube.",
    items: {
      addRelatives: "Verwandte eintragen",
      backup: "Den Stammbaum sichern",
      kinship: "Wie sind wir verwandt?",
      openGedcom: "GEDCOM-Datei öffnen",
      views: "Baum, Fächer oder Ahnentafel",
    },
    language: "Auf Englisch, mit Untertiteln.",
    play: "Video abspielen:",
    title: "In einer Minute erklärt",
    watchOnYoutube: "Auf YouTube ansehen",
  },
} as const;
