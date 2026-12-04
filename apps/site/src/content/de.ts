import type { SiteText } from "./types";

export const de: SiteText = {
  download: {
    allReleases: "Alle Versionen und Änderungen",
    browser: {
      link: "Urahn im Browser öffnen",
      text: "Urahn läuft auch ohne Installation, auf dem Rechner wie auf dem Handy. Deine Daten liegen dann in diesem Browser auf diesem Gerät.",
      title: "Lieber erst ausprobieren?",
    },
    guides: {
      mac: {
        button: "Für macOS laden",
        requirement: "Für Macs mit Apple-Chip und mit Intel-Prozessor",
        steps: [
          "Öffne die geladene Datei und zieh Urahn in den Ordner „Programme“.",
          "Starte Urahn. macOS meldet, dass es die App nicht überprüfen konnte. Schließ den Hinweis mit „Fertig“.",
          "Öffne die Systemeinstellungen, geh zu „Datenschutz & Sicherheit“ und klick weiter unten neben Urahn auf „Dennoch öffnen“.",
          "Bis macOS 14 geht es kürzer: Rechtsklick auf Urahn, dann „Öffnen“.",
        ],
        stepsTitle: "So startest du Urahn zum ersten Mal",
      },
      windows: {
        button: "Für Windows laden",
        requirement: "Für Windows 10 und 11 (64 Bit)",
        steps: [
          "Öffne die geladene Datei.",
          "Windows meldet „Der Computer wurde durch Windows geschützt“. Klick auf „Weitere Informationen“ und dann auf „Trotzdem ausführen“.",
          "Folge der Installation. Danach findest du Urahn im Startmenü.",
        ],
        stepsTitle: "So installierst du Urahn",
      },
    },
    intro:
      "Urahn ist in der Beta: Du kannst damit arbeiten, aber es ändert sich noch einiges. Exportiere deinen Stammbaum deshalb ab und zu als Sicherung.",
    title: "Urahn laden",
    unsigned:
      "Die Beta ist noch nicht bei Apple und Microsoft signiert. Beide Systeme fragen deshalb beim ersten Start nach. Die Schritte stehen unter dem jeweiligen Download.",
  },
  facts: {
    items: [
      {
        text: "Urahn liest und schreibt GEDCOM 5.5.1 und 7.0, mit Bildern als GEDZIP. Dein Stammbaum zieht aus einem anderen Programm ein und kann jederzeit wieder ausziehen.",
        title: "GEDCOM rein und raus",
      },
      {
        text: "„Um 1740“, „vor 1788“ oder ein Tag im julianischen Kalender: Urahn nimmt ein Datum so auf, wie es in der Quelle steht, und sortiert trotzdem richtig.",
        title: "Daten, wie die Quellen sie nennen",
      },
      {
        text: "Kirchenbuch, Standesamt, Familienbibel: Zu jedem Ereignis hältst du fest, woher du es weißt. Was noch keinen Beleg hat, findest du mit einem Klick.",
        title: "Quellen und Belege",
      },
      {
        text: "Wähl zwei Personen aus. Urahn nennt die Verwandtschaft beim Namen und zeigt den Weg, der die beiden verbindet.",
        title: "Wie sind die beiden verwandt?",
      },
      {
        text: "Ein Kind, das vor seiner Mutter geboren wurde? Die Prüfung findet Widersprüche und Auffälligkeiten und führt dich zur Stelle.",
        title: "Prüfung auf Widersprüche",
      },
      {
        text: "Fotos, Urkunden, Ton und Film gehören zum Projekt. Aus einem Gruppenbild schneidest du das Porträt einer Person aus, und Orte erscheinen auf der Karte.",
        title: "Bilder, Dokumente, Orte",
      },
    ],
    title: "Was sonst noch drin ist",
  },
  faq: {
    contact: {
      subject: "Rückmeldung zu Urahn",
      text: "Schreib mir, was nicht funktioniert, was fehlt oder was dich stört. Beschreib kurz, was du getan hast und was dann passiert ist. Echte Familiendaten brauchst du dafür nicht mitzuschicken.",
      title: "Fehler gefunden oder einen Wunsch?",
    },
    description:
      "Fragen und Antworten zu Urahn: wo dein Stammbaum liegt, wie er hinein- und wieder herauskommt und was die Beta bedeutet.",
    groups: [
      {
        icon: "data",
        id: "daten",
        items: [
          {
            parts: [
              {
                browser: "Im Speicher dieses Browsers auf diesem Gerät.",
                desktop:
                  "Als Ordner auf deiner Festplatte, den du selbst anlegst: eine SQLite-Datenbank und deine Bilder im Original. Du sicherst, kopierst und verschiebst ihn wie jeden anderen Ordner.",
                kind: "pair",
              },
            ],
            short: "Auf deinem Gerät. Er wird nirgendwohin hochgeladen.",
            title: "Wo liegt mein Stammbaum?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Beim nächsten Besuch machst du dort weiter, wo du aufgehört hast.",
              },
              {
                kind: "important",
                text: "Der Speicher gehört zum Browser: Wer dessen Websitedaten löscht, entfernt damit auch das Projekt, und bei sehr knappem Speicherplatz kann ein Browser in seltenen Fällen selbst aufräumen. Speichere dein Projekt deshalb ab und zu als Projektdatei (.urahn).",
              },
              {
                kind: "text",
                text: "Wer auf Dauer mit Urahn forscht, nimmt am besten die Desktop-App: Dort ist das Projekt ein Ordner auf deiner Festplatte.",
              },
            ],
            short:
              "Ja, auch wenn du den Tab schließt oder das Gerät neu startest.",
            title: "Bleibt mein Stammbaum im Browser gespeichert?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Aus dem Netz holt Urahn nur zweierlei: die Bilder der Landkarte, was sich in den Einstellungen abschalten lässt, und auf deinen Klick die Koordinaten eines Ortes. Dabei geht der Ortsname an den Suchdienst von OpenStreetMap, sonst nichts.",
              },
              {
                browser:
                  "Dein Browser lädt die Web-App einmal vom Server, wie jede Website. Danach läuft sie offline.",
                desktop:
                  "Sie ist auf deinem Rechner installiert und arbeitet ganz ohne Internet.",
                kind: "pair",
              },
              {
                kind: "text",
                text: "Geht in Urahn etwas schief, schickt es einen anonymen Fehlerbericht, damit ich den Fehler beheben kann. Er nennt die Stelle im Programm, die Version von Urahn, Browser und Betriebssystem, aber nichts aus deinem Stammbaum. Auch das lässt sich in den Einstellungen abschalten.",
              },
            ],
            short: "Nein. Dein Stammbaum verlässt nie dein Gerät.",
            title: "Schickt Urahn meine Daten ins Internet?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn schickt keine Angaben über Personen an ein KI-Modell und auch an keinen anderen Dienst.",
              },
            ],
            short: "Nein.",
            title: "Liest eine KI meine Daten?",
          },
        ],
        title: "Deine Daten",
      },
      {
        icon: "exchange",
        id: "umzug",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "Exportiere deinen Stammbaum im bisherigen Programm als GEDCOM-Datei und zieh sie auf den Startbildschirm von Urahn.",
              },
            ],
            short:
              "Ja. Urahn liest GEDCOM 5.5.1 und 7.0, mit Bildern auch als GEDZIP.",
            title:
              "Kann ich meinen Stammbaum aus einem anderen Programm mitbringen?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn schreibt GEDCOM 5.5.1 und 7.0 sowie GEDZIP mit allen Bildern. Dazu kommt die Projektdatei (.urahn), die ein Projekt vollständig enthält.",
              },
            ],
            short: "Jederzeit.",
            title: "Und komme ich auch wieder heraus?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "So zieht ein Stammbaum vom Browser in die Desktop-App um, vom Mac auf einen Windows-Rechner oder aufs Handy.",
              },
              {
                kind: "note",
                text: "Einen automatischen Abgleich zwischen Geräten gibt es nicht.",
              },
            ],
            short:
              "Mit einer Projektdatei (.urahn), die du auf dem anderen Gerät öffnest.",
            title: "Wie kommt mein Projekt auf ein anderes Gerät?",
          },
        ],
        title: "Hinein und hinaus",
      },
      {
        icon: "apps",
        id: "apps",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "Du musst nichts installieren. Dazu gibt es Urahn als Desktop-App für macOS (Apple-Chip und Intel) und für Windows 10 und 11. Die Oberfläche gibt es auf Deutsch, Englisch, Spanisch, Französisch und Portugiesisch.",
              },
            ],
            short:
              "Auf jedem Gerät mit einem aktuellen Browser: Rechner, Tablet und Handy.",
            title: "Auf welchen Geräten läuft Urahn?",
          },
          {
            parts: [
              {
                browser:
                  "Das Projekt liegt im Speicher des Browsers. Das ist der schnellste Weg, Urahn kennenzulernen, und es funktioniert auch auf dem Handy.",
                desktop:
                  "Das Projekt ist ein Ordner auf deiner Festplatte. Die App fühlt sich an wie ein Programm deines Systems und kommt auch mit großen Sammlungen von Bildern und Videos zurecht. Für die dauerhafte Arbeit ist sie die bessere Wahl.",
                kind: "pair",
              },
              {
                kind: "note",
                text: "Du musst dich nicht festlegen: Mit einer Projektdatei (.urahn) zieht ein Stammbaum jederzeit von der einen in die andere um.",
              },
            ],
            short:
              "Beide können dasselbe. Der Unterschied liegt darin, wo dein Projekt liegt.",
            title: "Web-App oder Desktop-App: Was ist der Unterschied?",
          },
        ],
        title: "Web-App und Desktop-App",
      },
      {
        icon: "beta",
        id: "beta",
        items: [
          {
            parts: [
              {
                kind: "important",
                text: "Sichere dein Projekt in der Beta regelmäßig.",
              },
              {
                kind: "text",
                text: "Urahn meldet sich, wenn es eine neue Version gibt, und installiert sie auf deinen Klick. Deine Projekte bleiben dabei, wo sie sind. Nur Version 0.1.0 ersetzt du noch von Hand durch die neue.",
              },
            ],
            short:
              "Du kannst mit Urahn arbeiten, aber es ändert sich noch einiges, und es können Fehler auftreten.",
            title: "Was bedeutet „Beta“?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Beide Systeme fragen deshalb beim ersten Start nach. Die Schritte stehen auf der Startseite unter dem jeweiligen Download.",
              },
            ],
            short:
              "Die Beta-Versionen sind noch nicht bei Apple und Microsoft signiert.",
            title: "Warum warnen macOS und Windows bei der Installation?",
          },
          {
            parts: [
              { kind: "text", text: "Was danach gilt, steht noch nicht fest." },
            ],
            short: "Die Beta kostet nichts.",
            title: "Was kostet Urahn?",
          },
        ],
        title: "Beta und Preis",
      },
    ],
    intro:
      "Das Wichtigste zu Urahn, kurz beantwortet. Fehlt deine Frage, schreib mir.",
    labels: {
      browser: "Im Browser",
      desktop: "Desktop-App",
      important: "Wichtig:",
      note: "Gut zu wissen:",
      topics: "Themen",
    },
    title: "Fragen und Antworten",
  },
  hero: {
    browser: "Oder probier es gleich im Browser aus.",
    lead: "Urahn ist ein Programm für deinen Stammbaum: Personen, Familien, Quellen und Bilder an einem Ort. Alles liegt auf deinem Gerät, ohne Konto und ohne Cloud.",
    note: "Urahn ist in der Beta und läuft auf macOS und Windows.",
    shotAlt:
      "Urahn mit dem Stammbaum der Beispielfamilie: vier Generationen als Baum, daneben die ausgewählte Person mit Eltern und Bildern.",
    title: "Familienforschung, die bei dir bleibt.",
  },
  imprint: {
    description: "Impressum von Urahn: Anbieter, Anschrift und Kontakt.",
    contact: "Kontakt",
    credits: {
      paragraphs: [
        "Die Bildschirmfotos zeigen eine erfundene Beispielfamilie. Die historischen Porträts darin sind gemeinfreie oder unter CC0 freigegebene Werke aus dem Rijksmuseum Amsterdam, dem Metropolitan Museum of Art und der State Library of New South Wales. Sie zeigen nicht die erfundenen Personen, denen sie zugeordnet sind. Alle anderen Bilder der Beispielfamilie sind Illustrationen.",
        "Die Schriften Inter und Bricolage Grotesque stehen unter der SIL Open Font License 1.1.",
      ],
      title: "Bildnachweis",
    },
    liability: {
      paragraphs: [
        "Die Inhalte dieser Seiten sind mit Sorgfalt erstellt. Für ihre Richtigkeit, Vollständigkeit und Aktualität kann ich keine Gewähr übernehmen.",
        "Diese Website verweist auf Seiten anderer Anbieter. Für deren Inhalte sind allein die jeweiligen Betreiber verantwortlich. Als die Links gesetzt wurden, waren keine Rechtsverstöße erkennbar.",
      ],
      title: "Haftung für Inhalte und Links",
    },
    provider: "Angaben gemäß § 5 DDG",
    responsible: "Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV",
    title: "Impressum",
    vatId: "Umsatzsteuer-Identifikationsnummer nach § 27 a UStG",
  },
  meta: {
    description:
      "Urahn ist ein Programm für die Familienforschung: Stammbaum, Quellen und Bilder auf deinem eigenen Gerät. Ohne Konto, ohne Cloud. Für macOS, Windows und den Browser.",
    imageAlt: "Urahn mit dem Stammbaum einer Familie über vier Generationen.",
    locale: "de_DE",
    title: "Urahn: Familienforschung, die bei dir bleibt",
  },
  notFound: {
    home: "Zur Startseite",
    text: "Unter dieser Adresse gibt es nichts. Vielleicht ist die Seite umgezogen.",
    title: "Seite nicht gefunden",
  },
  nav: {
    download: "Download",
    features: "Funktionen",
    home: "Urahn, zur Startseite",
    main: "Hauptnavigation",
    openApp: "Im Browser öffnen",
    otherLanguage: "English",
    skip: "Zum Inhalt springen",
  },
  ownership: {
    items: [
      {
        text: "Du lädst Urahn und fängst an. Niemand fragt nach deiner E‑Mail-Adresse.",
        title: "Kein Konto",
      },
      {
        text: "Ein Projekt ist ein Ordner auf deiner Festplatte: eine SQLite-Datenbank und deine Bilder im Original. Du kannst ihn sichern, kopieren und weitergeben wie jede andere Datei.",
        title: "Dateien, die dir gehören",
      },
      {
        text: "Urahn arbeitet ohne Internet. Ins Netz geht es nur für die Landkarte, wenn du die Koordinaten eines Ortes nachschlägst, und für einen anonymen Fehlerbericht, falls etwas schiefgeht. Karte und Fehlerberichte lassen sich abschalten.",
        title: "Funktioniert offline",
      },
      {
        text: "Angaben über Personen gehen an kein KI-Modell und an keinen anderen Dienst.",
        title: "Keine KI, keine Auswertung",
      },
    ],
    lead: "Ein Stammbaum enthält die Daten deiner Familie, auch die der Lebenden. Deshalb bleibt er dort, wo du ihn hinlegst.",
    title: "Deine Daten bleiben bei dir",
  },
  press: {
    contact: {
      subject: "Presseanfrage zu Urahn",
      text: "Für Fragen, ein Gespräch oder eine Vorführung erreichst du mich per E-Mail. Ich antworte in der Regel innerhalb von zwei Werktagen.",
      title: "Kontakt",
    },
    description:
      "Urahn für Presse, Blogs und Vereine: Kurztext, Fakten, Bildschirmfotos und Kontakt.",
    facts: {
      items: [
        { text: "Programm für Familienforschung", title: "Was" },
        {
          text: "macOS, Windows und im Browser, auch auf dem Handy",
          title: "Wo es läuft",
        },
        {
          text: "Deutsch, Englisch, Spanisch, Französisch, Portugiesisch",
          title: "Sprachen",
        },
        {
          text: "GEDCOM 5.5.1 und 7.0, GEDZIP, eigene Projektdatei (.urahn)",
          title: "Formate",
        },
        {
          text: "Auf dem eigenen Gerät. Kein Konto, keine Cloud, keine Übertragung von Personendaten.",
          title: "Wo die Daten liegen",
        },
        {
          text: "Öffentliche Beta seit Dezember 2026, kostenlos",
          title: "Stand",
        },
        { text: "Manuel Dugué, Dresden", title: "Entwickler" },
      ],
      title: "Fakten",
    },
    images: {
      items: [
        { file: "/shots/tree-de-light.webp", label: "Stammbaum, hell" },
        { file: "/shots/tree-de-dark.webp", label: "Stammbaum, dunkel" },
        { file: "/shots/fan-de-light.webp", label: "Fächer, hell" },
        { file: "/shots/fan-de-dark.webp", label: "Fächer, dunkel" },
        {
          file: "/shots/person-de-light.webp",
          label: "Profil einer Person, hell",
        },
        {
          file: "/shots/person-de-dark.webp",
          label: "Profil einer Person, dunkel",
        },
        { file: "/shots/persons-de-light.webp", label: "Personenliste, hell" },
        { file: "/shots/persons-de-dark.webp", label: "Personenliste, dunkel" },
        { file: "/og-de.png", label: "Bild für geteilte Links" },
        { file: "/favicon.svg", label: "Zeichen (SVG)" },
      ],
      text: "Die Bilder zeigen eine erfundene Beispielfamilie und dürfen für Berichte über Urahn verwendet werden.",
      title: "Bilder",
    },
    intro:
      "Alles, was du für einen Bericht über Urahn brauchst. Urahn lässt sich ohne Anmeldung im Browser ausprobieren, mit einer Beispielfamilie über neun Generationen.",
    summary: {
      paragraphs: [
        "Urahn ist ein Programm für die Familienforschung, bei dem der Stammbaum auf dem eigenen Gerät bleibt: ohne Konto und ohne Cloud.",
        "Personen, Familien, Orte, Quellen und Bilder liegen in einem Projekt, das als Ordner auf der Festplatte oder im Speicher des Browsers gespeichert ist. Urahn zeigt den Stammbaum als Baum, Fächer und Ahnentafel, nimmt Datumsangaben so auf, wie sie in den Quellen stehen, prüft auf Widersprüche und nennt die Verwandtschaft zweier Personen beim Namen. Über GEDCOM 5.5.1 und 7.0 zieht ein Stammbaum aus anderen Programmen ein und jederzeit wieder aus.",
      ],
      title: "Urahn in Kürze",
    },
    title: "Presse",
  },
  privacy: {
    description:
      "Datenschutz bei Urahn: keine Cookies, keine Konten, keine Werbung. Dein Stammbaum verlässt nie dein Gerät.",
    controller: "Verantwortlich",
    intro:
      "Kurz gesagt: Dein Stammbaum verlässt nie dein Gerät. Website und App kommen ohne Cookies und ohne Konten aus. Gezählt werden nur anonyme Seitenaufrufe, und geht in der App etwas schief, schickt sie einen Fehlerbericht, der nichts aus deinem Stammbaum enthält.",
    sections: [
      {
        paragraphs: [
          "Diese Website liegt bei Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, USA. Wenn du eine Seite aufrufst, verarbeitet Vercel die dafür nötigen Verbindungsdaten: deine IP-Adresse, Datum und Uhrzeit, die aufgerufene Adresse sowie Angaben deines Browsers zu sich selbst.",
          "Das ist nötig, um die Seite auszuliefern und vor Angriffen zu schützen (Art. 6 Abs. 1 lit. f DSGVO). Vercel arbeitet als Auftragsverarbeiter. Für die Übermittlung in die USA ist Vercel nach dem EU-U.S. Data Privacy Framework zertifiziert.",
          "Schriften und Bilder liefert diese Website selbst aus. Inhalte von Dritten bindet sie nur an einer Stelle ein: das Video auf der Startseite, und das erst auf deinen Klick (siehe „Video“).",
        ],
        title: "Aufruf der Website",
      },
      {
        paragraphs: [
          "Um zu sehen, wie viele Menschen diese Website und die Web-App besuchen, nutze ich Vercel Web Analytics. Der Dienst setzt keine Cookies und speichert nichts auf deinem Gerät. Erfasst werden die aufgerufene Seite, die Seite, von der du kommst, das Land sowie die Art von Gerät, Browser und Betriebssystem.",
          "Um Besuche zu zählen, errechnet Vercel aus IP-Adresse und Browserkennung ein Kürzel, das nach 24 Stunden verworfen wird. Die IP-Adresse selbst wird nicht gespeichert, und über mehrere Tage oder Websites hinweg erkennt dich der Dienst nicht wieder. Grundlage ist mein berechtigtes Interesse, die Reichweite zu kennen, ohne Besucher zu verfolgen (Art. 6 Abs. 1 lit. f DSGVO).",
          "In der Web-App wird nur gezählt, dass sie geöffnet wurde, nicht, was du darin ansiehst. Die Desktop-App zählt nichts.",
        ],
        title: "Besucherzählung",
      },
      {
        paragraphs: [
          "Die Installationsdateien liegen bei GitHub (GitHub Inc., 88 Colin P Kelly Jr Street, San Francisco, CA 94107, USA). Wenn du auf einen Download klickst, ruft dein Browser die Datei dort ab, und GitHub erfährt dabei deine IP-Adresse. Es gilt die Datenschutzerklärung von GitHub.",
        ],
        title: "Downloads",
      },
      {
        paragraphs: [
          "Auf der Startseite steht ein Video, das bei YouTube liegt (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland). Solange du es nicht startest, zeigt die Seite nur ein Vorschaubild, das sie selbst ausliefert, und stellt keine Verbindung zu YouTube her.",
          "Erst wenn du auf „Video abspielen“ klickst, lädt dein Browser den Player von youtube-nocookie.com, dem erweiterten Datenschutzmodus von YouTube. Dabei erfährt Google deine IP-Adresse und Angaben deines Browsers. YouTube kann außerdem Daten auf deinem Gerät speichern, und Google kann die Daten in die USA übermitteln. Mit dem Klick willigst du darin ein (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG). Es gilt die Datenschutzerklärung von Google.",
        ],
        title: "Video",
      },
      {
        paragraphs: [
          "Die Desktop-App speichert deine Projekte ausschließlich auf deinem Gerät. Sie überträgt keine Angaben über die Personen in deinem Stammbaum, weder an mich noch an andere.",
          "Die Web-App unter app.urahn.app wird wie diese Website von Vercel ausgeliefert. Deine Projekte liegen im Speicher deines Browsers auf deinem Gerät und werden nicht hochgeladen.",
          "Zeigt Urahn eine Landkarte, lädt es die Kartenbilder von OpenFreeMap (tiles.openfreemap.org). Dabei erfährt der Dienst deine IP-Adresse und den gezeigten Kartenausschnitt, aber nichts über deinen Stammbaum. In den Einstellungen von Urahn kannst du die Karten abschalten.",
          "Wenn du bei einem Ort auf „Koordinaten suchen“ klickst, schickt Urahn den Ortsnamen an Nominatim, den Suchdienst von OpenStreetMap (nominatim.openstreetmap.org). Der Dienst erfährt dabei deine IP-Adresse und den gesuchten Namen. Das geschieht nur auf deinen Klick, nie von selbst.",
          "Die Desktop-App fragt nach dem Start bei GitHub (github.com) nach, ob es eine neue Version gibt, und lädt sie von dort, wenn du zustimmst. GitHub erfährt dabei deine IP-Adresse, aber nichts über deinen Stammbaum.",
        ],
        title: "Die App",
      },
      {
        paragraphs: [
          "Geht in Urahn etwas schief, das auf einen Fehler im Programm hindeutet, schickt die App einen Fehlerbericht an Sentry (Functional Software, Inc., 45 Fremont Street, San Francisco, CA 94105, USA). Die Berichte werden in der EU gespeichert, in Frankfurt am Main. So erfahre ich von Fehlern und kann sie beheben (Art. 6 Abs. 1 lit. f DSGVO). Sentry arbeitet als Auftragsverarbeiter.",
          "Ein Bericht enthält die Art des Fehlers, die Stelle im Programmcode, die Version von Urahn, die Sprache der Oberfläche sowie Browser und Betriebssystem. Er enthält keine Namen, Daten, Orte, Notizen oder Bilder aus deinem Stammbaum, keine Dateinamen und nicht die Adresse der Seite, die gerade offen war. Auch den Text der Fehlermeldung lässt Urahn weg, weil darin Inhalte stehen könnten.",
          "Beim Senden erfährt Sentry deine IP-Adresse, speichert sie aber nicht. Es gibt keine Kennung, die mehrere Berichte miteinander oder mit dir verbindet. Aufzeichnungen deiner Sitzung gibt es nicht.",
          "In den Einstellungen von Urahn kannst du die Fehlerberichte unter „Fehlerberichte“ abschalten. Dann stellt Urahn dafür keine Verbindung her.",
        ],
        title: "Fehlerberichte",
      },
      {
        paragraphs: [
          "Wenn du mir eine E-Mail schreibst, verwende ich deine Angaben, um dir zu antworten (Art. 6 Abs. 1 lit. f DSGVO), und lösche sie, sobald dein Anliegen erledigt ist.",
        ],
        title: "Kontakt per E-Mail",
      },
      {
        paragraphs: [
          "Du hast das Recht auf Auskunft über die Daten, die zu dir verarbeitet werden, auf Berichtigung, Löschung und Einschränkung der Verarbeitung, auf Datenübertragbarkeit und auf Widerspruch gegen die Verarbeitung. Schreib mir dazu an die oben genannte Adresse.",
          "Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei der deines Wohnorts.",
        ],
        title: "Deine Rechte",
      },
    ],
    title: "Datenschutz",
    updated: "Stand: Dezember 2026",
  },
  showcases: [
    {
      alt: "Fächerdiagramm mit fünf Generationen von Vorfahren rund um eine Person.",
      shot: "fan",
      text: "Wechsle zwischen Baum, Fächer und Ahnentafel. Ein Klick stellt eine andere Person in die Mitte, und im Bearbeiten-Modus ergänzt du Eltern, Partner und Kinder dort, wo sie hingehören: direkt im Baum.",
      title: "Ein Stammbaum, drei Ansichten",
    },
    {
      alt: "Profil einer Person mit Porträt, Bildern, Lebenslauf, Eltern und Lebensorten.",
      shot: "person",
      text: "Geburt, Heirat, Beruf, Umzug: Aus den Ereignissen entsteht der Lebenslauf. Daneben stehen Familie, Bilder und Orte, und zu jeder Angabe die Quelle, aus der sie stammt.",
      title: "Jede Person mit ihrer Geschichte",
    },
    {
      alt: "Personenliste mit Lebensdaten, Eltern und Partnern, darüber Filter wie „Ohne Belege“ und „Ohne Eltern“.",
      shot: "persons",
      text: "Wer hat noch keine Eltern, wem fehlt das Geburtsdatum, was ist nicht belegt? Die Listen zeigen dir, wo es weitergeht, und die Suche findet auch, was in Notizen und Ereignissen steht.",
      title: "Sehen, wo noch etwas fehlt",
    },
  ],
  video: {
    alt: "Titelbild des Videos: „Open a GEDCOM file“ neben einem Stammbaum.",
    lead: "In einer knappen Minute: eine GEDCOM-Datei aus Ancestry, MyHeritage oder einem anderen Programm in Urahn öffnen, ohne Konto und direkt im Browser.",
    note: "Das Video ist auf Englisch, mit Untertiteln. Erst wenn du auf „Video abspielen“ klickst, lädt YouTube es.",
    play: "Video abspielen",
    title: "Deinen Stammbaum mitbringen",
  },
};
