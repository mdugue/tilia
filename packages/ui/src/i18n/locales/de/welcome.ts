export default {
  backup: {
    account:
      "Speichere dein Projekt ab und zu als Datei, dann hast du auch ohne dein Konto eine Kopie.",
    browser:
      "Speichere dein Projekt als Datei auf deinem Computer. In Chrome und Edge hält Urahn diese Datei danach von selbst aktuell; in anderen Browsern speicherst du sie am Ende jeder Sitzung neu.",
    desktop:
      "Für eine Sicherung kopierst du den Projektordner oder speicherst das Projekt als Datei, etwa auf einer externen Festplatte.",
    memory:
      "Speichere dein Projekt als Datei, bevor du den Tab schließt oder neu lädst. Sonst geht es verloren.",
  },
  data: {
    account:
      "Neue Projekte liegen in deinem Konto. Fotos und Dokumente bleiben vorerst auf dem Gerät, auf dem du sie hinzufügst.",
    browser:
      "In diesem Browser auf diesem Gerät, nicht in einer Cloud und nicht auf deinen anderen Geräten. Löschst du die Website-Daten des Browsers, sind auch deine Projekte gelöscht.",
    desktop:
      "Auf deinem Computer. Jedes Projekt ist ein gewöhnlicher Ordner mit der Datenbank und deinen Medien. Er liegt unter Dokumente › Urahn oder dort, wo du ihn anlegst.",
    evictable:
      "Wird der Speicherplatz knapp, darf der Browser sie auch von sich aus entfernen.",
    fileTip:
      "In Chrome und Edge kann ein Projekt stattdessen als Datei auf deinem Computer liegen, die Urahn von selbst aktuell hält.",
    memory:
      "Dieser Browser gibt Urahn gerade keinen dauerhaften Speicher, etwa im privaten Modus. Alles bleibt nur, bis du den Tab schließt oder neu lädst.",
    persisted: "Der Browser hat zugesagt, sie nicht von sich aus zu entfernen.",
  },
  kept: {
    account: "Deine Projekte liegen in deinem Konto.",
    line: "Alles bleibt auf deinem Gerät, ohne Konto und ohne Cloud.",
    memory:
      "Dieser Browser behält gerade nichts: Speichere dein Projekt als Datei, bevor du den Tab schließt.",
    more: "Wo genau?",
  },
  language: "Sprache",
  lead: "Hier wächst dein Stammbaum, Generation für Generation. Womit möchtest du anfangen?",
  tasks: {
    demo: {
      description: "Elf Generationen der Familie Lindner.",
    },
    import: {
      description:
        "Eine Urahn-Datei oder eine GEDCOM-Datei, etwa aus Ancestry oder MyHeritage.",
      title: "Stammbaum mitbringen",
    },
    own: {
      description: "Erst du, dann deine Eltern und Großeltern.",
      title: "Mit meiner Familie beginnen",
    },
  },
  title: "Schön, dass du da bist",
  videos: {
    consent:
      "Die Videos kommen von YouTube, aber erst, wenn du eines anklickst.",
    items: {
      addRelatives: "Verwandte eintragen",
      backup: "Den Stammbaum sichern",
      kinship: "Wie sind wir verwandt?",
      openGedcom: "GEDCOM-Datei öffnen",
      views: "Baum, Fächer oder Ahnentafel",
    },
    language: "Auf Englisch, mit Untertiteln.",
    play: "Video abspielen:",
    title: "Lieber erst zuschauen?",
    watchOnYoutube: "Auf YouTube ansehen",
  },
} as const;
