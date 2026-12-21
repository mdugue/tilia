export default {
  plus: {
    section: "Urahn Plus",
    text: "Urahn bleibt kostenlos. Voraussichtlich kommt später Urahn Plus dazu, für das, was aus deinem Stammbaum ein größeres Ergebnis macht, etwa ein Poster für die Wand. Solange Urahn in der Beta ist, kannst du alles frei nutzen, auch was das Zeichen „Plus“ trägt.",
    free: {
      title: "Immer frei",
      records:
        "Personen, Familien, Orte, Quellen und Medien, so viele du willst",
      views: "Alle Ansichten deines Stammbaums",
      files:
        "GEDCOM-Dateien öffnen und weitergeben, dein Projekt als Datei sichern",
      posters: "Poster und Karten gestalten und bis A4 sichern oder drucken",
    },
    paid: {
      title: "Voraussichtlich später in Plus",
      large: "Poster ab A3, auf mehreren Blättern oder für die Druckerei",
      credit: "Poster und Karten ohne „urahn.app“",
      register: "Planquadrate und Namensregister",
    },
    promise:
      "Was du heute ohne das Zeichen „Plus“ nutzt, bleibt frei, auch wenn Urahn Plus kommt. Neues kann zu Plus gehören, aber nichts, was frei ist, wird nachträglich kostenpflichtig.",
  },
  beta: {
    feedback: "Alles, was dir auffällt, hilft weiter. Schreib an",
    section: "Beta",
    text: "Urahn ist noch in der Beta. Die Grundlagen stehen, aber manches ändert sich noch, und Fehler sind möglich. Deine Daten bleiben trotzdem auf deinem Gerät; speichere dein Projekt aber ab und zu als Datei.",
  },
  about: {
    credits:
      "Die historischen Porträts der Beispielfamilien sind gemeinfreie oder unter CC0 freigegebene Werke aus dem Rijksmuseum Amsterdam, dem Metropolitan Museum of Art und der State Library of New South Wales. Sie zeigen nicht die erfundenen Personen, denen sie zugeordnet sind. Alle anderen Beispielbilder sind Illustrationen.",
    follow: "Neuigkeiten, Anleitungen und Videos",
    licenses: "Lizenzen der verwendeten Software",
    licensesFailed: "Die Lizenztexte konnten nicht geladen werden.",
    maps: "Kartendaten: © OpenStreetMap-Mitwirkende. Kartenbilder: OpenFreeMap. Ortssuche: Nominatim.",
    support:
      "Gefällt dir Urahn? Dann kannst du uns auf Ko-fi einen Kaffee spendieren.",
    supportLink: "Kaffee spendieren",
    section: "Über Urahn",
    website: "Website",
    whatsNew: "Neu in Urahn",
    version: "Version",
    builtOn: "vom {{day}}",
    copyVersion: "Version kopieren",
    versionCopied: "Kopiert",
    versionWeb:
      "Die Web-App ist immer auf dem neuesten Stand und aktualisiert sich von selbst. Die Zeichen hinter der Nummer nennen den genauen Stand. Schreibst du uns wegen eines Fehlers, kopier die Version einfach mit in deine Nachricht.",
  },
  appearance: {
    dark: "Dunkel",
    label: "Erscheinungsbild",
    light: "Hell",
    system: "Automatisch",
  },
  errorReports: {
    hint: "Geht etwas schief, schickt Urahn einen anonymen Fehlerbericht, damit sich der Fehler beheben lässt. Er nennt die Stelle im Programm, die Version von Urahn, Browser und Betriebssystem, aber nichts aus deinem Stammbaum.",
    label: "Fehlerberichte",
  },
  maps: {
    hint: "Kartenbilder lädt Urahn von OpenFreeMap. Sind Karten ausgeschaltet, stellt Urahn dafür keine Verbindung her.",
    label: "Karten",
  },
  nameScript: {
    "as-entered": "Wie eingetragen",
    hint: "Ist ein Name etwa in chinesischen Zeichen und dazu in Pinyin eingetragen, zeigen Stammbaum, Listen und Diagramme auf Wunsch die lateinische Form. Auf der Seite der Person stehen immer beide.",
    label: "Namen in anderen Schriften",
    latin: "In lateinischer Schrift",
  },
  keys: {
    label: "Kürzel mit einzelnen Tasten",
    hint: "Tasten wie E oder N lösen allein etwas aus. Bei Sprachsteuerung oder unruhiger Hand schaltest du sie besser aus; Kürzel mit {{key}} gelten weiter.",
    overview: "Alle Tastenkürzel",
  },
  language: { label: "Sprache" },
  project: {
    homePerson: "Startperson",
    homePersonHint:
      "Von ihr aus öffnen sich Stammbaum und Vorfahren und rechnet die Verwandtschaft. An den Daten ändert sie nichts.",
    name: "Projektname",
    section: "Projekt",
  },
  scroll: {
    auto: "Automatisch",
    hint: "Automatisch zoomt das Mausrad, und zwei Finger auf dem Trackpad verschieben das Bild. Hält Urahn deine Maus für ein Trackpad, etwa eine Magic Mouse, wähle „Zoomen“. Scrollen mit gedrückter {{key}}-Taste und Aufziehen mit zwei Fingern zoomen immer.",
    label: "Scrollen in Stammbäumen",
    pan: "Verschieben",
    zoom: "Zoomen",
  },
  section: "Darstellung",
  storage: { section: "Speicherort und Sicherung" },
  title: "Einstellungen",
  preview: {
    features: {
      zusammenfuehren: {
        label: "Stammbäume zusammenführen",
        hint: "Eine GEDCOM-Datei mit dem offenen Stammbaum zusammenführen, statt ein neues Projekt daraus zu machen.",
      },
    },
    hint: "Woran wir gerade arbeiten, kannst du hier schon ausprobieren. Es kann sich noch ändern oder wieder verschwinden. Was du einschaltest, gilt nur auf diesem Gerät.",
    section: "Vorschau-Funktionen",
  },
  switch: {
    off: "Aus",
    on: "An",
  },
  welcome: {
    hint: "Die drei Wege zum Anfangen, kurze Videos und wo deine Daten liegen.",
    section: "Willkommen",
    show: "Jetzt zeigen",
  },
} as const;
