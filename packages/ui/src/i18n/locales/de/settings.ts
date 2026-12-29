export default {
  plus: {
    section: "Urahn Plus",
    text: "Urahn bleibt kostenlos. Voraussichtlich kommt später Urahn Plus dazu, etwa für große Poster. In der Beta ist alles frei.",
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
    feedback: "Schreib uns, was dir auffällt:",
    section: "Beta",
    text: "Urahn ist noch in der Beta. Manches ändert sich, und Fehler sind möglich. Speichere dein Projekt ab und zu als Datei.",
  },
  about: {
    credits:
      "Die historischen Porträts der Beispielfamilien sind gemeinfreie oder unter CC0 freigegebene Werke aus dem Rijksmuseum Amsterdam, dem Metropolitan Museum of Art und der State Library of New South Wales. Sie zeigen nicht die erfundenen Personen, denen sie zugeordnet sind. Alle anderen Beispielbilder sind Illustrationen.",
    follow: "Neuigkeiten, Anleitungen und Videos",
    licenses: "Lizenzen der verwendeten Software",
    licensesFailed: "Die Lizenztexte konnten nicht geladen werden.",
    maps: "Kartendaten: © OpenStreetMap-Mitwirkende. Kartenbilder: OpenFreeMap. Ortssuche: Nominatim. Ortsverzeichnis: GeoNames, gekürzt (CC BY 4.0).",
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
  },
  appearance: {
    dark: "Dunkel",
    label: "Erscheinungsbild",
    light: "Hell",
    system: "Automatisch",
  },
  errorReports: {
    hint: "Anonym, wenn etwas schiefgeht. Aus deinem Stammbaum steht nichts darin.",
    label: "Fehlerberichte",
  },
  maps: {
    hint: "Die Kartenbilder kommen von OpenFreeMap.",
    label: "Karten",
  },
  nameScript: {
    "as-entered": "Wie eingetragen",
    hint: "Zum Beispiel Pinyin statt chinesischer Zeichen.",
    label: "Namen in anderen Schriften",
    latin: "In lateinischer Schrift",
  },
  keys: {
    label: "Kürzel mit einzelnen Tasten",
    hint: "Zum Beispiel E zum Bearbeiten. Kürzel mit {{key}} gelten immer.",
    overview: "Alle Tastenkürzel",
  },
  language: { label: "Sprache" },
  project: {
    homePerson: "Startperson",
    homePersonHint: "Mit ihr öffnen sich Stammbaum und Verwandtschaft.",
    name: "Projektname",
    section: "Projekt",
  },
  tint: {
    hint: "Gilt für Baum, Karte, Zeit, Fächer und Ahnentafel.",
    label: "Farben in den Ansichten der Familie",
    sex: "Geschlecht",
    surname: "Nachname",
  },
  scroll: {
    auto: "Automatisch",
    hint: "Verschiebt deine Maus das Bild, statt zu zoomen? Dann wähle „Zoomen“.",
    label: "Scrollen in Stammbäumen",
    pan: "Verschieben",
    zoom: "Zoomen",
  },
  section: "Darstellung",
  storage: { section: "Speicherort und Sicherung" },
  title: "Einstellungen",
  preview: {
    features: {},
    hint: "Woran wir gerade arbeiten, kannst du hier schon ausprobieren. Es kann sich noch ändern oder wieder verschwinden. Was du einschaltest, gilt nur auf diesem Gerät.",
    section: "Vorschau-Funktionen",
  },
  switch: {
    off: "Aus",
    on: "An",
  },
  welcome: {
    section: "Willkommen",
    show: "Jetzt zeigen",
  },
} as const;
