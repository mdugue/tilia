import type { SiteText } from "./types";

export const de: SiteText = {
  compare: {
    choose: {
      items: [
        {
          text: "Urahn. Es läuft im Browser, ohne Konto.",
          title: "Ohne Installation ausprobieren",
        },
        {
          text: "Gramps auf dem eigenen Rechner, webtrees auf dem eigenen Server.",
          title: "Kostenlos und Open Source",
        },
        {
          text: "Ahnenblatt.",
          title: "Unter Windows, mit Tafeln zum Drucken",
        },
        {
          text: "MacFamilyTree.",
          title: "Auf dem Mac, mit Abgleich über iCloud",
        },
        {
          text: "RootsMagic.",
          title: "Mit Hinweisen aus Ancestry und FamilySearch",
        },
        {
          text: "webtrees.",
          title: "Gemeinsam mit der Familie im Netz",
        },
      ],
      title: "Kurz gesagt",
    },
    description:
      "Sechs Programme für die Familienforschung, bei denen der Stammbaum auf dem eigenen Rechner bleibt: Urahn, Ahnenblatt, Gramps, MacFamilyTree, RootsMagic und webtrees im Vergleich.",
    intro:
      "Sechs Programme für die Familienforschung, bei denen dein Stammbaum auf deinem eigenen Rechner oder Server liegt und nicht bei einem Portal. Für wen sich welches eignet, was es kostet und wo es läuft.",
    labels: {
      data: "Wo der Stammbaum liegt",
      good: "Passt für",
      limit: "Gut zu wissen",
      price: "Preis",
      program: "Programm",
      site: "Website",
      systems: "Läuft auf",
    },
    method: {
      paragraphs: [
        "Preise und Systeme stammen von den Websites der Hersteller, Stand Dezember 2026. Urahn ist das Programm dieser Website und steht deshalb an erster Stelle; die anderen folgen nach dem Alphabet.",
        "Alle sechs lesen und schreiben GEDCOM. Du kannst also mit einem Programm anfangen und später wechseln, ohne deine Forschung neu einzugeben.",
        "Stimmt eine Angabe nicht mehr, freue ich mich über einen Hinweis.",
      ],
      title: "Wie diese Übersicht entstanden ist",
    },
    nav: "Programme im Vergleich",
    overview: "Die sechs Programme im Überblick",
    programs: [
      {
        data: "Als Ordner auf der Festplatte oder im Speicher des Browsers",
        good: "Alle, die ohne Installation und ohne Konto anfangen wollen, die zwischen Mac, Windows und Handy wechseln oder GEDCOM 7 brauchen.",
        limit:
          "Urahn ist in der Beta. Drucken und Berichte gibt es noch nicht, und Urahn sucht nicht in Online-Archiven.",
        name: "Urahn",
        price: "In der Beta kostenlos",
        summary:
          "Urahn ist ein neues Programm für die Familienforschung, das ohne Konto auskommt und außer auf Mac und Windows auch im Browser läuft.",
        systems: "macOS, Windows, Browser",
        url: "https://urahn.app/",
      },
      {
        data: "Als Datei auf dem eigenen Rechner",
        good: "Alle, die unter Windows arbeiten, Tafeln und Listen drucken wollen und ein eingeführtes Programm aus Deutschland suchen.",
        limit:
          "Ahnenblatt läuft nur unter Windows. Die kostenlose Version 2.99 ist der ältere Stand mit weniger Funktionen.",
        name: "Ahnenblatt",
        price: "Version 2.99 kostenlos, Vollversion 59 €",
        summary:
          "Ahnenblatt ist ein Windows-Programm aus Deutschland, das im deutschsprachigen Raum weit verbreitet ist.",
        systems: "Windows",
        url: "https://www.ahnenblatt.de/",
      },
      {
        data: "In einer Datenbank auf dem eigenen Rechner",
        good: "Alle, die gründlich forschen, viele Auswertungen und Berichte brauchen oder freie Software bevorzugen.",
        limit: "Der Umfang ist groß, die Einarbeitung braucht Zeit.",
        name: "Gramps",
        price: "Kostenlos, Open Source",
        summary:
          "Gramps ist ein freies Programm für die Familienforschung, das von Freiwilligen entwickelt wird.",
        systems: "Linux, Windows, macOS",
        url: "https://gramps-project.org/",
      },
      {
        data: "Auf dem Mac, auf Wunsch abgeglichen über iCloud",
        good: "Alle, die nur Apple-Geräte nutzen, aufwendige Diagramme mögen und ihre Geräte über iCloud abgleichen wollen.",
        limit:
          "MacFamilyTree gibt es nur für Apple-Geräte. Der Abgleich zwischen Geräten setzt ein iCloud-Konto voraus.",
        name: "MacFamilyTree",
        price: "69,99 US-Dollar",
        summary:
          "MacFamilyTree ist ein Programm für den Mac mit vielen Diagrammen und Auswertungen.",
        systems: "macOS",
        url: "https://www.syniumsoftware.com/macfamilytree",
      },
      {
        data: "Als Datei auf dem eigenen Rechner",
        good: "Alle, die auf dem eigenen Rechner arbeiten und trotzdem Hinweise aus Ancestry und FamilySearch nutzen wollen.",
        limit:
          "Die Hinweise aus Ancestry und FamilySearch setzen dort ein Konto voraus.",
        name: "RootsMagic",
        price: "Essentials kostenlos, Vollversion 39,95 US-Dollar ohne Abo",
        summary:
          "RootsMagic ist ein Programm aus den USA für Windows und Mac, das mit Ancestry und FamilySearch zusammenarbeitet.",
        systems: "Windows, macOS",
        url: "https://rootsmagic.com/",
      },
      {
        data: "In einer Datenbank auf dem eigenen Webserver",
        good: "Familien und Vereine, die gemeinsam an einem Stammbaum arbeiten und den Server selbst betreiben wollen.",
        limit:
          "webtrees braucht einen Webserver mit PHP und MySQL und jemanden, der ihn pflegt.",
        name: "webtrees",
        price: "Kostenlos, Open Source",
        summary:
          "webtrees ist ein freies Programm, das auf einem eigenen Webserver läuft und im Browser bedient wird.",
        systems: "Eigener Webserver",
        url: "https://webtrees.net/",
      },
    ],
    title: "Stammbaum-Programme ohne Cloud im Vergleich",
    updated: "Stand: Dezember 2026",
  },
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
            ],
            short: "Nein. Angaben über Personen verlassen dein Gerät nicht.",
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
        icon: "basics",
        id: "gedcom",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "Das Format wird von FamilySearch gepflegt. Verbreitet sind die Versionen 5.5.1 und 7.0; Urahn liest und schreibt beide.",
              },
              {
                kind: "link",
                page: "openGedcom",
                text: "Anleitung: Wie öffne ich eine GEDCOM-Datei?",
              },
            ],
            short:
              "Eine Textdatei mit der Endung .ged, in der ein Stammbaum so gespeichert ist, dass ihn fast jedes Programm für Familienforschung lesen kann.",
            title: "Was ist eine GEDCOM-Datei?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Ein GEDZIP (.gdz) packt die GEDCOM-Datei und die Bilder in ein Archiv. Urahn liest und schreibt GEDZIP, aber nicht jedes Programm kann das.",
              },
            ],
            short:
              "Nein. Sie enthält nur Verweise auf die Bilder, nicht die Bilder selbst.",
            title: "Enthält eine GEDCOM-Datei auch die Bilder?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Bei Ancestry sind Fotos und Dokumente nicht in der Datei. MyHeritage gibt Verweise auf die Fotos mit.",
              },
              {
                kind: "link",
                page: "ancestry",
                text: "Anleitung: Stammbaum aus Ancestry exportieren",
              },
              {
                kind: "link",
                page: "myHeritage",
                text: "Anleitung: Stammbaum aus MyHeritage exportieren",
              },
            ],
            short:
              "Als GEDCOM-Datei, die du in den Einstellungen deines Stammbaums exportierst.",
            title:
              "Wie bekomme ich meinen Stammbaum aus Ancestry oder MyHeritage heraus?",
          },
          {
            parts: [
              {
                kind: "link",
                page: "compare",
                text: "Sechs Programme im Vergleich",
              },
            ],
            short:
              "Jedes, das du installierst und das deinen Stammbaum auf deinem Rechner ablegt, zum Beispiel Urahn, Ahnenblatt, Gramps, MacFamilyTree und RootsMagic.",
            title: "Welches Stammbaum-Programm läuft ohne Cloud?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Portale wie Ancestry und MyHeritage verlangen ein Konto und für die Suche in ihren Archiven meist ein Abo. Um deine eigene Forschung zu erfassen, zu ordnen und weiterzugeben, brauchst du beides nicht.",
              },
            ],
            short:
              "Nein. Ein Programm auf deinem eigenen Gerät führt einen Stammbaum ohne Konto und ohne laufende Kosten.",
            title: "Brauche ich für einen Stammbaum ein Konto oder ein Abo?",
          },
        ],
        title: "GEDCOM und andere Programme",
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
  guides: {
    all: "Alle Anleitungen",
    description:
      "Anleitungen rund um den Stammbaum: GEDCOM-Datei öffnen, Stammbaum aus Ancestry oder MyHeritage exportieren, Programme ohne Cloud im Vergleich.",
    intro:
      "Kurze Antworten auf Fragen, die beim Umzug eines Stammbaums auftauchen. Schritt für Schritt, mit den Bezeichnungen, die du auf dem Bildschirm siehst.",
    items: {
      ancestry: {
        description:
          "So exportierst du deinen Stammbaum aus Ancestry als GEDCOM-Datei: in fünf Schritten über die Stammbaumeinstellungen. Was die Datei enthält und was nicht.",
        lead: "Ancestry gibt deinen Stammbaum als GEDCOM-Datei heraus. Den Export findest du in den Stammbaumeinstellungen; Fotos und Dokumente sind nicht in der Datei.",
        sections: [
          {
            paragraphs: [
              "Die GEDCOM-Datei enthält Personen, Familien, Ereignisse, Orte und Quellenangaben. Fotos, Dokumente und andere Medien sind laut Ancestry nicht enthalten.",
              "Bilder, die dir wichtig sind, lädst du deshalb einzeln von der Seite der jeweiligen Person herunter.",
            ],
            title: "Was in der Datei steht und was fehlt",
          },
          {
            paragraphs: [
              "Exportieren kann nur, wem der Stammbaum gehört. Wer ihn als Gast oder Bearbeiter sieht, findet den Export nicht.",
              "Eine bezahlte Mitgliedschaft brauchst du für den Export nicht.",
            ],
            title: "Wer exportieren kann",
          },
          {
            paragraphs: [
              "Die Bezeichnungen entsprechen dem Stand vom Dezember 2026. Heißt ein Punkt bei dir anders, such in den Einstellungen deines Stammbaums nach dem Export.",
              "Urahn steht in keiner Verbindung zu Ancestry.",
            ],
            title: "Gut zu wissen",
          },
        ],
        steps: [
          {
            text: "Melde dich bei Ancestry an, klick oben auf „Stammbäume“ und wähl den Stammbaum aus, den du exportieren willst.",
            title: "Stammbaum öffnen",
          },
          {
            text: "Klick in der linken Leiste auf die drei Punkte und dann auf „Stammbaumeinstellungen“.",
            title: "Stammbaumeinstellungen aufrufen",
          },
          {
            text: "Klick unter „Ihren Stammbaum verwalten“ auf „Stammbaum exportieren“ und dann auf „Exportieren“.",
            title: "Export starten",
          },
          {
            text: "Ancestry erstellt die Datei. Bei einem großen Stammbaum dauert das einige Minuten; tut sich nach zehn Minuten nichts, lade die Seite neu und klick noch einmal.",
            title: "Auf die Datei warten",
          },
          {
            text: "Klick auf „Ihre GEDCOM-Datei herunterladen“. Die Datei kommt in einem ZIP-Archiv; entpack es, dann hast du eine Datei mit der Endung .ged.",
            title: "Datei herunterladen",
          },
        ],
        stepsTitle: "In fünf Schritten",
        title: "Wie exportiere ich meinen Stammbaum aus Ancestry?",
      },
      myHeritage: {
        description:
          "So exportierst du deinen Stammbaum aus MyHeritage als GEDCOM-Datei: in vier Schritten über „Stammbäume verwalten“. Was mit den Fotos geschieht.",
        lead: "MyHeritage gibt deinen Stammbaum als GEDCOM-Datei heraus. Den Export startest du unter „Stammbäume verwalten“; den Link zur Datei bekommst du per E-Mail.",
        sections: [
          {
            paragraphs: [
              "Eine GEDCOM-Datei ist eine Textdatei und enthält keine Fotos. Die Datei von MyHeritage enthält auf Wunsch Verweise auf die Fotos deiner Familienseite.",
              "Die Bilder selbst sicherst du getrennt, solange du Zugang zu deiner Familienseite hast.",
            ],
            title: "Was mit den Fotos geschieht",
          },
          {
            paragraphs: [
              "Arbeitest du mit dem Programm Family Tree Builder von MyHeritage, exportierst du dort über das Menü des Programms, nicht über die Website.",
            ],
            title: "Family Tree Builder",
          },
          {
            paragraphs: [
              "Die Bezeichnungen entsprechen dem Stand vom Dezember 2026. Heißt ein Punkt bei dir anders, such in der Verwaltung deiner Stammbäume nach dem Export.",
              "Urahn steht in keiner Verbindung zu MyHeritage.",
            ],
            title: "Gut zu wissen",
          },
        ],
        steps: [
          {
            text: "Melde dich auf deiner Familienseite bei MyHeritage an.",
            title: "Anmelden",
          },
          {
            text: "Fahr mit der Maus über „Stammbaum“ und klick auf „Stammbäume verwalten“.",
            title: "Stammbäume verwalten",
          },
          {
            text: "Klick rechts neben dem Namen des Stammbaums auf „GEDCOM exportieren“. Auf der nächsten Seite legst du fest, ob Verweise auf Fotos in die Datei kommen, und klickst auf „Jetzt exportieren“.",
            title: "Export starten",
          },
          {
            text: "MyHeritage schickt dir eine E-Mail mit einem Link. Darüber lädst du die Datei mit der Endung .ged herunter.",
            title: "Datei herunterladen",
          },
        ],
        stepsTitle: "In vier Schritten",
        title: "Wie exportiere ich meinen Stammbaum aus MyHeritage?",
      },
      openGedcom: {
        description:
          "So öffnest du eine GEDCOM-Datei (.ged): mit einem Programm für Familienforschung, zum Beispiel mit Urahn direkt im Browser, ohne Konto und ohne Upload.",
        lead: "Eine GEDCOM-Datei (.ged) öffnest du mit einem Programm für Familienforschung. Mit Urahn geht das direkt im Browser: ohne Installation, ohne Konto, und die Datei verlässt dein Gerät nicht.",
        sections: [
          {
            paragraphs: [
              "Eine GEDCOM-Datei ist eine Textdatei, in der ein Stammbaum so gespeichert ist, dass ihn fast jedes Programm für Familienforschung lesen kann. Sie trägt die Endung .ged.",
              "Verbreitet sind die Versionen 5.5.1 und 7.0. Urahn liest beide.",
            ],
            title: "Was ist eine GEDCOM-Datei?",
          },
          {
            paragraphs: [
              "Eine GEDCOM-Datei enthält keine Bilder, nur Verweise darauf. Ein GEDZIP (.gdz) packt die GEDCOM-Datei und die Bilder in ein Archiv; Urahn öffnet es auf demselben Weg.",
            ],
            title: "Und die Bilder?",
          },
          {
            paragraphs: [
              "Ja, denn es ist eine Textdatei. Du siehst dann Zeilen mit Kürzeln wie INDI für eine Person oder BIRT für eine Geburt, aber keinen Stammbaum.",
              "Zum Lesen und Bearbeiten taugt deshalb nur ein Programm für Familienforschung.",
            ],
            title: "Lässt sich die Datei auch mit einem Texteditor öffnen?",
          },
          {
            paragraphs: [
              "Urahn liest die Datei auf deinem Gerät und lädt sie nirgendwohin hoch. Das gilt für die Web-App ebenso wie für die Desktop-App.",
            ],
            title: "Bleibt die Datei privat?",
          },
        ],
        steps: [
          {
            text: "Öffne app.urahn.app in deinem Browser oder starte die Desktop-App. Ein Konto brauchst du nicht.",
            title: "Urahn öffnen",
          },
          {
            text: "Klick auf dem Startbildschirm unter „Datei importieren“ auf „Datei wählen …“ und such die Datei aus. Du kannst sie auch einfach auf das Fenster ziehen.",
            title: "Datei wählen",
          },
          {
            text: "Urahn liest die Datei ein und meldet, wie viele Personen, Familien, Orte und Quellen es gefunden hat. Danach siehst du den Stammbaum als Baum, Fächer oder Ahnentafel. Die Datei selbst bleibt unverändert.",
            title: "Stammbaum ansehen",
          },
        ],
        stepsTitle: "In drei Schritten",
        title: "Wie öffne ich eine GEDCOM-Datei?",
      },
    },
    next: {
      link: "Wie öffne ich eine GEDCOM-Datei?",
      text: "Mit der Datei in der Hand kannst du deinen Stammbaum in jedem Programm für Familienforschung öffnen, zum Beispiel in Urahn.",
      title: "Und dann?",
    },
    title: "Anleitungen",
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
        text: "Urahn arbeitet ohne Internet. Ins Netz geht es nur für die Landkarte, die sich abschalten lässt, und wenn du die Koordinaten eines Ortes nachschlägst.",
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
      "Datenschutz bei Urahn: keine Cookies, keine Besuchsmessung, keine Konten. Dein Stammbaum bleibt auf deinem Gerät.",
    controller: "Verantwortlich",
    intro:
      "Kurz gesagt: Diese Website setzt keine Cookies, misst keine Besuche und kennt keine Konten. Dein Stammbaum verlässt dein Gerät nicht.",
    sections: [
      {
        paragraphs: [
          "Diese Website liegt bei Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, USA. Wenn du eine Seite aufrufst, verarbeitet Vercel die dafür nötigen Verbindungsdaten: deine IP-Adresse, Datum und Uhrzeit, die aufgerufene Adresse sowie Angaben deines Browsers zu sich selbst.",
          "Das ist nötig, um die Seite auszuliefern und vor Angriffen zu schützen (Art. 6 Abs. 1 lit. f DSGVO). Vercel arbeitet als Auftragsverarbeiter. Für die Übermittlung in die USA ist Vercel nach dem EU-U.S. Data Privacy Framework zertifiziert.",
          "Schriften und Bilder liefert diese Website selbst aus. Es werden keine Inhalte von Dritten eingebunden.",
        ],
        title: "Aufruf der Website",
      },
      {
        paragraphs: [
          "Die Installationsdateien liegen bei GitHub (GitHub Inc., 88 Colin P Kelly Jr Street, San Francisco, CA 94107, USA). Wenn du auf einen Download klickst, ruft dein Browser die Datei dort ab, und GitHub erfährt dabei deine IP-Adresse. Es gilt die Datenschutzerklärung von GitHub.",
        ],
        title: "Downloads",
      },
      {
        paragraphs: [
          "Die Desktop-App speichert deine Projekte ausschließlich auf deinem Gerät. Sie überträgt keine Angaben über dich oder die Personen in deinem Stammbaum, weder an mich noch an andere.",
          "Die Web-App unter app.urahn.app wird wie diese Website von Vercel ausgeliefert. Deine Projekte liegen im Speicher deines Browsers auf deinem Gerät und werden nicht hochgeladen.",
          "Zeigt Urahn eine Landkarte, lädt es die Kartenbilder von OpenFreeMap (tiles.openfreemap.org). Dabei erfährt der Dienst deine IP-Adresse und den gezeigten Kartenausschnitt, aber nichts über deinen Stammbaum. In den Einstellungen von Urahn kannst du die Karten abschalten.",
          "Wenn du bei einem Ort auf „Koordinaten suchen“ klickst, schickt Urahn den Ortsnamen an Nominatim, den Suchdienst von OpenStreetMap (nominatim.openstreetmap.org). Der Dienst erfährt dabei deine IP-Adresse und den gesuchten Namen. Das geschieht nur auf deinen Klick, nie von selbst.",
          "Die Desktop-App fragt nach dem Start bei GitHub (github.com) nach, ob es eine neue Version gibt, und lädt sie von dort, wenn du zustimmst. GitHub erfährt dabei deine IP-Adresse, aber nichts über deinen Stammbaum.",
        ],
        title: "Die App",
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
};
