import { glossaryDe } from "./glossary-de";
import type { SiteText } from "./types";

export const de: SiteText = {
  byline: {
    about:
      "Ich bin Manuel Dugué und entwickle seit über zwanzig Jahren Software, heute als Product Engineer in Dresden, oft für Forschungsinstitute. Urahn ist mein eigenes Projekt, und ich halte es so einfach wie möglich. Die Daten bleiben bei den Menschen, denen sie gehören. Fehlt hier etwas oder stimmt etwas nicht mehr? Schreib mir.",
    by: "Von",
    home: "manuel.fyi",
    mail: "E-Mail schreiben",
    published: "Veröffentlicht am",
    title: "Über mich",
  },
  channels: {
    bluesky: "Urahn auf Bluesky",
    instagram: "Urahn auf Instagram",
    label: "Urahn folgen",
    x: "Urahn auf X",
    youtube: "Urahn auf YouTube",
  },
  support: "Spendier uns einen Kaffee",
  comparisons: {
    items: {
      compareLocal: {
        choose: {
          items: [
            {
              text: "Urahn läuft im Browser und braucht kein Konto.",
              title: "Ohne Installation anfangen",
            },
            {
              text: "Gramps auf dem eigenen Rechner, webtrees auf dem eigenen Server.",
              title: "Freie Software",
            },
            {
              text: "Ahnenblatt.",
              title: "Unter Windows, mit Tafeln zum Ausdrucken",
            },
            {
              text: "MacFamilyTree.",
              title: "Nur Apple-Geräte, abgeglichen über iCloud",
            },
            {
              text: "RootsMagic.",
              title: "Mit Hinweisen aus Ancestry und FamilySearch",
            },
            {
              text: "webtrees.",
              title: "Mit der Familie gemeinsam im Netz",
            },
          ],
          title: "Welches Programm zu wem passt",
        },
        columns: ["Läuft auf", "Preis", "Wo der Stammbaum liegt"],
        description:
          "Sechs Stammbaum-Programme, bei denen deine Daten auf deinem Rechner bleiben: Urahn, Ahnenblatt, Gramps, MacFamilyTree, RootsMagic und webtrees mit Preisen und Systemen, Stand Dezember 2026.",
        hero: {
          alt: "Die Übersicht eines Projekts in Urahn mit 34 Personen, 14 Familien, 11 Orten, 6 Quellen und 73 Medien, darunter die Startperson Sabine Wolf.",
          caption:
            "Die Übersicht der Beispielfamilie in Urahn. Unten links steht, wo das Projekt liegt, hier nur in diesem Browser.",
          shot: "overview",
        },
        intro:
          "Bei diesen sechs Stammbaum-Programmen liegt dein Stammbaum auf deinem eigenen Rechner oder Server und nicht bei einem Portal. Zwei davon sind freie Software, eines läuft nur unter Windows, eines nur auf dem Mac.",
        method: {
          paragraphs: [
            "Preise und Systeme stammen von den Websites der Hersteller, Stand Dezember 2026.",
            "Urahn ist mein eigenes Programm und steht deshalb oben. Die anderen folgen nach dem Alphabet.",
            "Alle sechs lesen und schreiben GEDCOM. Du kannst also später das Programm wechseln und deine Daten mitnehmen.",
          ],
          title: "Wie dieser Vergleich entstanden ist",
        },
        nav: "Programme ohne Cloud",
        overview: "Die sechs Programme im Überblick",
        programs: [
          {
            facts: [
              "macOS, Windows, Browser",
              "In der Beta kostenlos",
              "Als Ordner auf der Festplatte oder im Speicher des Browsers",
            ],
            good: "Wer ohne Installation und ohne Konto anfangen will, zwischen Mac, Windows und Browser wechselt oder GEDCOM 7 braucht.",
            limit:
              "Urahn ist in der Beta. Den Stammbaum druckst du als Poster, gedruckte Berichte fehlen noch, und Urahn sucht nicht in Online-Archiven.",
            name: "Urahn",
            summary:
              "Urahn ist das Programm, zu dem diese Website gehört. Es braucht kein Konto und läuft auf dem Mac, unter Windows und im Browser.",
            url: "https://urahn.app/",
          },
          {
            facts: [
              "Windows",
              "Version 2.99 kostenlos, Vollversion 59 €",
              "Als Datei auf dem eigenen Rechner",
            ],
            good: "Wer unter Windows arbeitet und Ahnentafeln und Listen ausdrucken will. Hersteller und Oberfläche sind deutsch.",
            limit:
              "Ahnenblatt läuft nur unter Windows. Die kostenlose Version 2.99 ist ein älterer Stand mit weniger Funktionen.",
            name: "Ahnenblatt",
            summary:
              "Ahnenblatt ist ein Windows-Programm aus Deutschland und im deutschsprachigen Raum weit verbreitet.",
            url: "https://www.ahnenblatt.de/",
          },
          {
            facts: [
              "Linux, Windows, macOS",
              "Kostenlos, Open Source",
              "In einer Datenbank auf dem eigenen Rechner",
            ],
            good: "Wer gründlich forscht und viele Berichte und Auswertungen braucht.",
            limit:
              "Gramps kann sehr viel, entsprechend lange dauert die Einarbeitung.",
            name: "Gramps",
            summary:
              "Gramps ist freie Software für die Familienforschung, entwickelt von Freiwilligen.",
            url: "https://gramps-project.org/",
          },
          {
            facts: [
              "macOS",
              "69,99 US-Dollar",
              "Auf dem Mac, auf Wunsch über iCloud abgeglichen",
            ],
            good: "Wer nur Apple-Geräte nutzt, gern mit Diagrammen arbeitet und die eigenen Geräte über iCloud abgleichen will.",
            limit:
              "MacFamilyTree gibt es nur für Apple-Geräte, und der Abgleich setzt ein iCloud-Konto voraus.",
            name: "MacFamilyTree",
            summary:
              "MacFamilyTree ist ein Programm für den Mac mit vielen Diagrammen und Auswertungen.",
            url: "https://www.syniumsoftware.com/macfamilytree",
          },
          {
            facts: [
              "Windows, macOS",
              "Essentials kostenlos, Vollversion 39,95 US-Dollar ohne Abo",
              "Als Datei auf dem eigenen Rechner",
            ],
            good: "Wer auf dem eigenen Rechner arbeitet und Hinweise aus Ancestry und FamilySearch nutzen will.",
            limit:
              "Für diese Hinweise brauchst du bei Ancestry oder FamilySearch ein Konto.",
            name: "RootsMagic",
            summary:
              "RootsMagic ist ein Programm aus den USA für Windows und Mac, das mit Ancestry und FamilySearch zusammenarbeitet.",
            url: "https://rootsmagic.com/",
          },
          {
            facts: [
              "Eigener Webserver",
              "Kostenlos, Open Source",
              "In einer Datenbank auf dem eigenen Server",
            ],
            good: "Familien und Vereine, die gemeinsam an einem Stammbaum arbeiten und einen Server selbst betreiben.",
            limit:
              "webtrees braucht einen Webserver mit PHP und MySQL und jemanden, der ihn auf dem neuesten Stand hält.",
            name: "webtrees",
            summary:
              "webtrees ist freie Software, die auf einem eigenen Webserver läuft und im Browser bedient wird.",
            url: "https://webtrees.net/",
          },
        ],
        related: {
          link: "Ancestry, MyHeritage und andere Online-Stammbäume im Vergleich",
          text: "Du überlegst, ob ein Online-Portal besser zu dir passt?",
        },
        title: "Stammbaum-Programme ohne Cloud im Vergleich",
      },
      compareOnline: {
        choose: {
          items: [
            {
              text: "Ancestry.",
              title: "Viele Aufzeichnungen aus Deutschland",
            },
            {
              text: "FamilySearch und WikiTree. Beide führen einen gemeinsamen Stammbaum für alle.",
              title: "Kostenlos, ohne Abo",
            },
            {
              text: "MyHeritage, kostenlos bis 250 Personen.",
              title: "Ein kleiner Stammbaum zum Ausprobieren",
            },
            {
              text: "Geneanet speichert ihn kostenlos in jeder Größe.",
              title: "Ein großer eigener Stammbaum ohne Kosten",
            },
            {
              text: "Ancestry und MyHeritage verkaufen beide einen.",
              title: "Mit DNA-Test",
            },
          ],
          title: "Welcher Anbieter zu wem passt",
        },
        columns: ["Kosten", "Wem es gehört", "Stammbaum als GEDCOM"],
        description:
          "Ancestry, MyHeritage, FamilySearch, Geneanet und WikiTree im Vergleich: was sie kosten, wem sie gehören und ob du deinen Stammbaum als GEDCOM-Datei mitnehmen kannst. Stand Dezember 2026.",
        hero: {
          alt: "Personenliste mit Lebensdaten, Eltern und Partnern, darüber Filter wie „Ohne Belege“ und „Ohne Eltern“.",
          caption:
            "Die Personenliste der Beispielfamilie in Urahn. Einen Stammbaum aus Ancestry oder MyHeritage öffnest du dort als GEDCOM-Datei.",
          shot: "persons",
        },
        intro:
          "Bei einem Online-Portal liegt dein Stammbaum auf den Servern des Anbieters, und du suchst direkt in seinen Aufzeichnungen und in den Stammbäumen anderer. Die fünf Anbieter hier unterscheiden sich darin, was sie kosten, wem sie gehören und ob du deinen Stammbaum wieder herausbekommst.",
        method: {
          paragraphs: [
            "Preise und Angebote stammen von den Websites der Anbieter, die Eigentümer aus der Wikipedia, Stand Dezember 2026. Die Preise gelten für Deutschland, und Angebote zum Kennenlernen wechseln oft.",
            "Die Anbieter stehen nach dem Alphabet. Urahn ist kein Online-Portal und fehlt deshalb in der Liste. Ich entwickle Urahn und bin deshalb nicht neutral.",
            "Führst du deinen Stammbaum online, lade ihn ab und zu als GEDCOM-Datei herunter. Dann hast du eine Kopie auf deinem eigenen Rechner.",
          ],
          title: "Wie dieser Vergleich entstanden ist",
        },
        nav: "Online-Stammbäume",
        overview: "Die fünf Anbieter im Überblick",
        programs: [
          {
            facts: [
              "Ab 9,99 € im Monat (Deutschland Premium), 14 Tage zum Testen",
              "Ancestry, Lehi (USA), gehört dem Finanzinvestor Blackstone",
              "Ja, ohne Fotos und Dokumente",
            ],
            good: "Wer viel in Aufzeichnungen sucht, auch in deutschen, und dafür ein Abo zahlt.",
            limit:
              "Die Suche in den Aufzeichnungen kostet ein Abo. Beim Export als GEDCOM bleiben Fotos und Dokumente zurück.",
            name: "Ancestry",
            summary:
              "Ancestry ist ein Portal aus den USA mit über 30 Milliarden Aufzeichnungen, davon nach eigenen Angaben mehr als 700 Millionen auf Deutsch.",
            url: "https://www.ancestry.de/",
          },
          {
            facts: [
              "Kostenlos, Konto nötig",
              "Gemeinnützig, gehört zur Kirche Jesu Christi der Heiligen der Letzten Tage, Salt Lake City (USA)",
              "Nicht direkt, nur über Programme anderer Anbieter",
            ],
            good: "Wer kostenlos suchen will und mit einem gemeinsamen Stammbaum zurechtkommt.",
            limit:
              "Den gemeinsamen Stammbaum bearbeiten alle Nutzer, auch das, was du eingetragen hast. Lebende Personen sieht nur, wer sie eingetragen hat.",
            name: "FamilySearch",
            summary:
              "FamilySearch ist ein kostenloses Portal der Kirche Jesu Christi der Heiligen der Letzten Tage mit einem einzigen Stammbaum für alle.",
            url: "https://www.familysearch.org/",
          },
          {
            facts: [
              "Kostenlos, Premium ab 4,13 € im Monat",
              "Geneanet, Paris, gehört seit 2021 zu Ancestry",
              "Ja, auch ohne Premium",
            ],
            good: "Wer einen großen Stammbaum kostenlos online führen will, besonders mit Vorfahren in Frankreich.",
            limit:
              "Privat abgelegte Fotos und Dokumente sind ohne Premium auf 1 GB begrenzt, mit Premium auf 10 GB.",
            name: "Geneanet",
            summary:
              "Geneanet ist ein Portal aus Paris, auf dem Nutzer ihre Stammbäume veröffentlichen. Es gehört seit 2021 zu Ancestry.",
            url: "https://de.geneanet.org/",
          },
          {
            facts: [
              "Bis 250 Personen kostenlos, Abos ab 99 € im Jahr, im ersten Jahr ab 59 €",
              "MyHeritage, Or Jehuda (Israel), gehört dem Finanzinvestor Francisco Partners",
              "Ja, mit Verweisen auf die Fotos, den Link gibt es per E-Mail",
            ],
            good: "Wer mit einem kleinen Stammbaum anfängt und vielleicht einen DNA-Test machen will.",
            limit:
              "Ab 250 Personen und für die Suche in den Aufzeichnungen brauchst du ein Abo. Es kostet im zweiten Jahr deutlich mehr als im ersten.",
            name: "MyHeritage",
            summary:
              "MyHeritage ist ein Portal aus Israel mit über 43 Milliarden Aufzeichnungen und einem eigenen DNA-Test. Zu MyHeritage gehört auch Geni.",
            url: "https://www.myheritage.de/",
          },
          {
            facts: [
              "Kostenlos, ohne Abo",
              "WikiTree (USA), finanziert durch Werbung",
              "Ja",
            ],
            good: "Wer kostenlos und gemeinsam mit anderen forschen will.",
            limit:
              "WikiTree ist englisch. Was du einträgst, wird Teil des gemeinsamen Baums, an dem alle mitarbeiten. Auf öffentlichen Seiten läuft Werbung.",
            name: "WikiTree",
            summary:
              "WikiTree ist ein gemeinsamer Stammbaum der ganzen Welt, an dem Freiwillige arbeiten wie an einem Wiki.",
            url: "https://www.wikitree.com/",
          },
        ],
        related: {
          link: "Stammbaum-Programme ohne Cloud im Vergleich",
          text: "Soll dein Stammbaum lieber auf deinem eigenen Rechner bleiben?",
        },
        title: "Ancestry, MyHeritage und andere Online-Stammbäume im Vergleich",
      },
    },
    labels: {
      good: "Passt für",
      limit: "Gut zu wissen",
      program: "Name",
      site: "Website",
    },
  },
  download: {
    allReleases: "Alle Versionen und Änderungen",
    browser: {
      link: "Urahn im Browser öffnen",
      text: "Urahn läuft auch im Browser, am Rechner und auf dem Handy. Du installierst nichts, und deine Daten bleiben in diesem Browser auf deinem Gerät.",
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
        button: "Im Microsoft Store laden",
        installer: "Oder die Installationsdatei ohne Store laden",
        requirement: "Für Windows 10 und 11 (64 Bit)",
        steps: [
          "Der Knopf öffnet Urahn im Microsoft Store. Installiere Urahn dort.",
          "Danach findest du Urahn im Startmenü. Neue Versionen installiert Windows über den Store.",
          "Mit der Installationsdatei ohne Store meldet Windows „Der Computer wurde durch Windows geschützt“. Klick dann auf „Weitere Informationen“ und auf „Trotzdem ausführen“.",
        ],
        stepsTitle: "So installierst du Urahn",
      },
    },
    intro:
      "Urahn ist in der Beta. Du kannst damit arbeiten, aber es ändert sich noch einiges. Sichere deinen Stammbaum deshalb ab und zu als Datei.",
    title: "Urahn herunterladen",
    unsigned:
      "Die Beta für den Mac ist noch nicht bei Apple signiert. macOS fragt deshalb beim ersten Start nach, die Schritte stehen unter dem Download. Im Microsoft Store hat Microsoft Urahn geprüft und signiert.",
  },
  explainers: {
    ahnentafel: {
      description:
        "Eine Ahnentafel listet die Vorfahren einer Person mit festen Nummern nach Kekulé. Wie die Nummern funktionieren, woher sie kommen und was Ahnenschwund ist.",
      hero: {
        alt: "Die Ahnentafel von Sabine Wolf in Urahn, von ihr bis zu den Ururgroßeltern. Jeder Kasten trägt eine Nummer: Sabine 1, ihr Vater Dieter Wolf 2, ihre Mutter Renate Brandt 3, deren Eltern 6 und 7.",
        caption:
          "Die Ahnentafel der Beispielfamilie in Urahn. Die kleine Zahl rechts in jedem Kasten ist die Kekulé-Nummer.",
        shot: "pedigree",
      },
      lead: "Eine Ahnentafel zeigt die Vorfahren einer einzigen Person, also Eltern, Großeltern, Urgroßeltern und weiter zurück. Jeder Vorfahr hat eine feste Nummer, an der du ablesen kannst, wo er in der Tafel steht.",
      related: {
        link: "Verwandtschaftsgrade berechnen",
        page: "kinshipTerms",
        text: "Wie Großonkel, Cousins 2. Grades und andere Verwandte heißen, steht unter",
      },
      sections: [
        {
          paragraphs: [
            "Die Person, deren Vorfahren die Tafel zeigt, hat die Nummer 1. Hat eine Person die Nummer n, dann hat ihr Vater die Nummer 2n und ihre Mutter die Nummer 2n + 1.",
            "Väter haben deshalb gerade Nummern und Mütter ungerade, mit Ausnahme der Nummer 1. Die Eltern von Nummer 6 sind 12 und 13, die Eltern von Nummer 13 sind 26 und 27.",
          ],
          table: {
            caption: "Die Nummern der ersten sechs Generationen",
            head: ["Generation", "Wer", "Nummern"],
            rows: [
              ["1", "Die Person selbst", "1"],
              ["2", "Eltern", "2 und 3"],
              ["3", "Großeltern", "4 bis 7"],
              ["4", "Urgroßeltern", "8 bis 15"],
              ["5", "Ururgroßeltern", "16 bis 31"],
              ["6", "Urururgroßeltern", "32 bis 63"],
            ],
          },
          title: "Wie funktioniert die Nummerierung nach Kekulé?",
        },
        {
          paragraphs: [
            "Jede Generation beginnt mit einer Zweierpotenz, also mit 1, 2, 4, 8, 16 oder 32. Nummer 27 liegt zwischen 16 und 31 und gehört damit zur fünften Generation, den Ururgroßeltern.",
            "Teilst du eine Nummer durch 2 und lässt den Rest weg, bekommst du das Kind. In der Ahnentafel oben ist Nummer 27 Ida Marie Hoffmann. 27 geteilt durch 2 ergibt 13, und Nummer 13 ist ihre Tochter Elsa Marie Lindner.",
          ],
          title: "Wie finde ich zu einer Nummer die Generation und das Kind?",
        },
        {
          paragraphs: [
            "Stephan Kekulé von Stradonitz hat die Nummerierung 1898 in seinem „Ahnentafel-Atlas“ verwendet und bekannt gemacht. Er griff dabei auf ältere Arbeiten von Michael Eytzinger und Jerónimo de Sosa zurück. Deshalb heißt sie auch Sosa-Stradonitz-System.",
          ],
          title: "Woher kommt die Nummerierung?",
        },
        {
          paragraphs: [
            "Eine Ahnentafel geht von einer Person zurück zu ihren Vorfahren. Eine Nachfahrentafel geht in die andere Richtung, von einem Paar zu allen Kindern, Enkeln und Urenkeln. Im Alltag heißt beides Stammbaum.",
            "In Urahn zeigt der „Baum“ Vorfahren und Nachkommen einer Person zusammen. „Fächer“ und „Ahnentafel“ zeigen nur die Vorfahren.",
          ],
          title: "Ahnentafel oder Stammbaum?",
        },
        {
          paragraphs: [
            "Mit jeder Generation verdoppelt sich die Zahl der Plätze in der Tafel. Zehn Generationen vor dir sind es 1024. Tatsächlich sind es weniger Menschen, weil Verwandte einander geheiratet haben. Dann steht dieselbe Person mehrmals in der Tafel, und das heißt Ahnenschwund.",
            "In der Beispielfamilie von Urahn heiraten 1785 Johann Gottlieb Lindner und Maria Rosina Richter. Beide sind Enkel von Johann Christoph und Anna Rosina Lindner. In der Ahnentafel ihrer Nachkommen stehen diese beiden deshalb zweimal.",
          ],
          title: "Was ist Ahnenschwund?",
        },
      ],
      title: "Was ist eine Ahnentafel?",
      tryIt: {
        link: "Urahn im Browser öffnen",
        text: "Urahn zeigt für jede Person deines Stammbaums die Ahnentafel mit diesen Nummern.",
      },
    },
    kinshipTerms: {
      description:
        "Verwandtschaftsgrad berechnen nach § 1589 BGB: Zähle die Geburten zwischen zwei Personen. Mit Tabelle von den Eltern bis zum Cousin 3. Grades.",
      hero: {
        alt: "Der Verwandtschaftsrechner von Urahn mit Sabine Wolf als Person A und Gertrud Elsa Brandt als Person B. Darunter steht „Gertrud Elsa Brandt ist Großtante von Sabine Wolf“, der Weg über die Urgroßeltern und der Verwandtschaftsgrad 4.",
        caption:
          "Gertrud Elsa Brandt ist die Schwester von Sabines Großvater, also ihre Großtante im vierten Grad.",
        shot: "kinship",
      },
      lead: "Für den Verwandtschaftsgrad zählst du die Geburten, die zwischen zwei Personen liegen (§ 1589 BGB). Eltern und Kinder sind im ersten Grad verwandt, Geschwister im zweiten und Cousins im vierten.",
      related: {
        link: "Was ist eine Ahnentafel?",
        page: "ahnentafel",
        text: "Wie Vorfahren in einer Ahnentafel nummeriert werden, steht unter",
      },
      sections: [
        {
          paragraphs: [
            "Geh von der einen Person hinauf bis zum nächsten gemeinsamen Vorfahren und von dort hinab zur anderen. Jeder Schritt ist eine Geburt. Von dir zu deinem Cousin sind es zwei Schritte hinauf zu den Großeltern und zwei hinab, zusammen vier.",
            "Das Gesetz unterscheidet zwei Linien. In gerader Linie verwandt ist, wer von dem anderen abstammt. In der Seitenlinie verwandt sind Personen, die von derselben dritten Person abstammen.",
          ],
          title: "Wie rechne ich den Grad aus?",
        },
        {
          paragraphs: [
            "In gerader Linie ist der Grad die Zahl der Generationen dazwischen.",
          ],
          table: {
            caption: "Verwandtschaftsgrade in gerader Linie",
            head: ["Verwandte", "Grad"],
            rows: [
              ["Vater, Mutter, Sohn, Tochter", "1"],
              ["Großeltern, Enkel", "2"],
              ["Urgroßeltern, Urenkel", "3"],
              ["Ururgroßeltern, Ururenkel", "4"],
            ],
          },
          title: "Gerade Linie",
        },
        {
          paragraphs: [
            "In der Seitenlinie zählst du die Geburten bis zu den gemeinsamen Vorfahren und wieder hinab.",
          ],
          table: {
            caption: "Verwandtschaftsgrade in der Seitenlinie",
            head: ["Verwandte", "Gemeinsame Vorfahren", "Grad"],
            rows: [
              ["Bruder, Schwester", "Eltern", "2"],
              ["Onkel, Tante", "Großeltern", "3"],
              ["Neffe, Nichte", "Eltern", "3"],
              ["Cousin, Cousine", "Großeltern", "4"],
              ["Großonkel, Großtante", "Urgroßeltern", "4"],
              ["Großneffe, Großnichte", "Eltern", "4"],
              ["Neffe, Nichte 2. Grades (Kind des Cousins)", "Großeltern", "5"],
              [
                "Onkel, Tante 2. Grades (Cousin der Eltern)",
                "Urgroßeltern",
                "5",
              ],
              ["Cousin, Cousine 2. Grades", "Urgroßeltern", "6"],
              [
                "Neffe, Nichte 3. Grades (Kind des Cousins 2. Grades)",
                "Urgroßeltern",
                "7",
              ],
              ["Cousin, Cousine 3. Grades", "Ururgroßeltern", "8"],
            ],
          },
          title: "Seitenlinie",
        },
        {
          paragraphs: [
            "Cousins 2. Grades haben dieselben Urgroßeltern, ihre Eltern sind Cousins. Regional heißen sie auch Großcousin und Großcousine.",
            "Nach dem Gesetz sind sie im sechsten Grad verwandt. Die Zahl im Namen ist also nicht der Grad nach dem BGB.",
          ],
          title: "Was ist ein Cousin 2. Grades?",
        },
        {
          paragraphs: [
            "Das Kind deines Cousins ist dein Neffe oder deine Nichte 2. Grades, im fünften Grad mit dir verwandt. Für das Kind bist du Onkel oder Tante 2. Grades.",
          ],
          title: "Wie heißt das Kind meines Cousins?",
        },
        {
          paragraphs: [
            "Nicht im Sinne des Gesetzes. Die Verwandten deines Ehepartners sind mit dir verschwägert (§ 1590 BGB). Linie und Grad der Schwägerschaft richten sich nach der Verwandtschaft, über die sie entsteht. Dein Schwager ist also im zweiten Grad mit dir verschwägert.",
          ],
          title: "Ist mein Schwager mit mir verwandt?",
        },
        {
          paragraphs: [
            "Der Verwandtschaftsrechner in Urahn sucht den Weg zwischen zwei Personen deines Stammbaums. Er nennt die Verwandtschaft in beide Richtungen, die gemeinsamen Vorfahren und den Grad nach dem Zivilrecht. Sind zwei Personen auf mehreren Wegen verwandt, zeigt er jeden davon.",
          ],
          title: "Verwandtschaft in Urahn ausrechnen",
        },
      ],
      title: "Verwandtschaftsgrade berechnen, mit Tabelle",
      tryIt: {
        link: "Urahn im Browser öffnen",
        text: "Den Verwandtschaftsrechner gibt es in der Web-App, ohne Konto.",
      },
    },
    viewGedcom: {
      description:
        "GEDCOM-Viewer online: Urahn zeigt eine .ged-Datei im Browser als Stammbaum, Fächer und Ahnentafel. Ohne Konto, und die Datei wird nicht hochgeladen.",
      hero: {
        alt: "Urahn mit dem Stammbaum der Beispielfamilie: vier Generationen als Baum, daneben die ausgewählte Person mit Eltern und Bildern.",
        caption:
          "Eine GEDCOM-Datei der Beispielfamilie Lindner, als Stammbaum in der Web-App.",
        shot: "tree",
      },
      lead: "Mit dem GEDCOM-Viewer von Urahn siehst du dir eine GEDCOM-Datei im Browser an, und hochgeladen wird dabei nichts. Urahn liest die .ged-Datei auf deinem Gerät und zeigt deinen Stammbaum als Baum, Fächer und Ahnentafel.",
      related: {
        link: "GEDCOM-Datei öffnen",
        page: "openGedcom",
        text: "Jeden Schritt des Imports mit Bildern zeigt die Anleitung",
      },
      sections: [
        {
          paragraphs: [
            "Öffne app.urahn.app, klick in der Begrüßung auf „Stammbaum mitbringen“ und such die Datei aus. Nach dem Import zählt Urahn auf, was in der Datei stand, zum Beispiel wie viele Personen, Familien und Quellen.",
            "Urahn liest GEDCOM in den Versionen 5.5.1 und 7.0 und GEDZIP-Archive (.gdz), in denen auch die Bilder stecken.",
          ],
          title: "Wie öffne ich die Datei?",
        },
        {
          paragraphs: [
            "Nein. Die Web-App liest die Datei im Browser und speichert deinen Stammbaum auf deinem Gerät, im Speicher des Browsers. Es gibt kein Konto, und dein Stammbaum geht an keinen Server.",
            "Dieser Speicher gehört zu einem Browser auf einem Gerät. Löschst du die Website-Daten des Browsers, ist auch das Projekt gelöscht. Die .ged-Datei selbst verändert Urahn nicht.",
          ],
          title: "Wird die Datei hochgeladen?",
        },
        {
          figure: {
            alt: "Fächerdiagramm mit fünf Generationen von Vorfahren rund um eine Person.",
            caption:
              "Der Fächer zeigt die Vorfahren einer Person, eine Generation pro Ring.",
            shot: "fan",
          },
          paragraphs: [
            "Der Baum zeigt eine Person mit Eltern, Partnern und Kindern. Ein Klick auf eine andere Person stellt sie in die Mitte. Im Fächer siehst du auf einen Blick, wo Vorfahren noch fehlen.",
          ],
          title: "Baum und Fächer",
        },
        {
          figure: {
            alt: "Die Ahnentafel von Sabine Wolf in Urahn, von ihr bis zu den Ururgroßeltern, jede Person mit ihrer Kekulé-Nummer.",
            caption: "Die Ahnentafel nummeriert die Vorfahren nach Kekulé.",
            shot: "pedigree",
          },
          paragraphs: [
            "Die Ahnentafel listet die Vorfahren einer Person Generation für Generation, jede mit ihrer Nummer nach Kekulé. Wie viele Generationen sie zeigt, stellst du darüber ein.",
          ],
          title: "Ahnentafel",
        },
        {
          figure: {
            alt: "Profil einer Person mit Porträt, Bildern, Lebenslauf, Eltern und Lebensorten.",
            caption:
              "Das Profil zeigt alles, was die Datei über eine Person enthält.",
            shot: "person",
          },
          paragraphs: [
            "Zu jeder Person zeigt das Profil die Ereignisse ihres Lebens, Eltern, Partner und Kinder, Bilder, Orte und die Quellen, die in der Datei stehen. Die Suche findet auch Wörter aus Notizen und Ereignissen.",
          ],
          title: "Personen und Quellen",
        },
        {
          paragraphs: [
            "Ja. Urahn ist ein Programm für Familienforschung und kann mehr als anzeigen. Du kannst Personen ergänzen, Quellen anhängen und den Stammbaum wieder als GEDCOM-Datei exportieren.",
          ],
          title: "Kann ich den Stammbaum auch bearbeiten?",
        },
      ],
      title: "GEDCOM-Datei online ansehen, ohne sie hochzuladen",
      tryIt: {
        link: "Urahn im Browser öffnen",
        text: "Die Web-App läuft ohne Anmeldung.",
      },
    },
  },
  glossary: glossaryDe,
  facts: {
    items: [
      {
        text: "Bring deinen Stammbaum aus einem anderen Programm mit und exportier ihn wieder, wann du willst. Urahn liest und schreibt GEDCOM 5.5.1 und 7.0, mit Bildern als GEDZIP.",
        title: "GEDCOM importieren und exportieren",
      },
      {
        text: "Nicht jede Quelle nennt den genauen Tag. Du schreibst „um 1740“ oder „vor 1788“, so wie es dort steht, und Urahn sortiert es richtig ein. Den julianischen Kalender kennt es auch.",
        title: "„Um 1740“ genügt",
      },
      {
        text: "Die Quelle trägst du direkt bei der Angabe ein, zum Beispiel mit Seite und Nummer im Kirchenbuch. Was noch keinen Beleg hat, findest du mit einem Klick. Urahn ist nach dem Genealogical Proof Standard gebaut, Pflicht ist davon nichts.",
        title: "Woher weißt du das?",
      },
      {
        text: "Wähl zwei Personen aus, und Urahn nennt dir die Verwandtschaft beim Namen, zum Beispiel „Urgroßtante“. Dazu siehst du den Weg, der die beiden verbindet.",
        title: "Wie sind die beiden verwandt?",
      },
      {
        text: "Solche Widersprüche findet die Prüfung und bringt dich gleich an die richtige Stelle.",
        title: "Älter als die eigene Mutter?",
      },
      {
        text: "Fotos, Urkunden, Ton und Film liegen direkt bei deinem Stammbaum. Aus einem Gruppenbild schneidest du ein Porträt aus, und auf der Karte siehst du, wo deine Familie gelebt hat.",
        title: "Fotos, Urkunden, Orte",
      },
    ],
    title: "Was Urahn noch kann",
  },
  faq: {
    contact: {
      subject: "Rückmeldung zu Urahn",
      text: "Schreib mir, was nicht funktioniert, was fehlt oder was dich stört. Beschreib kurz, was du getan hast und was dann passiert ist. Echte Familiendaten sind dafür nicht nötig.",
      title: "Fehler gefunden? Oder einen Wunsch?",
    },
    description:
      "Fragen und Antworten zu Urahn: wo dein Stammbaum liegt, wie du ihn mitbringst und wieder mitnimmst und was die Beta bedeutet.",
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
                text: "Der Speicher gehört zum Browser. Wer dessen Websitedaten löscht, entfernt damit auch das Projekt, und bei sehr knappem Speicherplatz kann ein Browser in seltenen Fällen selbst aufräumen. Speichere dein Projekt deshalb ab und zu als Projektdatei (.urahn).",
              },
              {
                kind: "text",
                text: "Willst du auf Dauer mit Urahn forschen, nimm am besten die Desktop-App. Dort ist das Projekt ein Ordner auf deiner Festplatte.",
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
                text: "Zwei Dinge holt Urahn aus dem Netz. Das eine sind die Bilder der Landkarte, die du in den Einstellungen abschalten kannst. Das andere sind Art, Lage und weitere Namen eines Ortes, wenn du ihn nachschlägst. Dafür geht der Ortsname mit den Orten, in denen er liegt, an den Suchdienst von OpenStreetMap, sonst nichts. Die Links unter „Weitersuchen“ öffnen auf deinen Klick eine Seite bei genealogy.net, GEDBAS, FamilySearch, dem GOV, Matricula oder OpenStreetMap in deinem Browser.",
              },
              {
                browser:
                  "Dein Browser lädt die Web-App einmal vom Server, wie jede Website. Danach läuft sie offline.",
                desktop:
                  "Sie ist auf deinem Rechner installiert und läuft ohne Internet.",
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
                text: "Exportiere deinen Stammbaum im bisherigen Programm als GEDCOM-Datei und öffne sie in Urahn mit „Stammbaum mitbringen“.",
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
                text: "Urahn schreibt GEDCOM 5.5.1 und 7.0 sowie GEDZIP mit allen Bildern. Oder du speicherst das ganze Projekt als Projektdatei (.urahn).",
              },
            ],
            short: "Ja, jederzeit.",
            title: "Kann ich meinen Stammbaum wieder mitnehmen?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "So bringst du einen Stammbaum vom Browser in die Desktop-App, vom Mac auf einen Windows-Rechner oder aufs Handy.",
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
        title: "Import und Export",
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
                text: "Anleitung zum Öffnen einer GEDCOM-Datei",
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
                text: "Anleitung zum Export aus Ancestry",
              },
              {
                kind: "link",
                page: "myHeritage",
                text: "Anleitung zum Export aus MyHeritage",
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
                page: "compareLocal",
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
              {
                kind: "link",
                page: "compareOnline",
                text: "Online-Stammbäume im Vergleich",
              },
            ],
            short:
              "Nein. Ein Programm auf deinem eigenen Gerät führt einen Stammbaum ohne Konto und ohne laufende Kosten.",
            title: "Brauche ich für einen Stammbaum ein Konto oder ein Abo?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn ist nach dem Genealogical Proof Standard gebaut. Das ist der Maßstab, den das amerikanische Board for Certification of Genealogists für gründliche Familienforschung beschreibt. Er verlangt unter anderem, dass jede Angabe ihre Quelle nennt und dass Widersprüche zwischen Quellen bleiben, bis jemand sie begründet auflöst.",
              },
              {
                kind: "text",
                text: "In Urahn trägst du an der Angabe selbst die Stelle im Kirchenbuch oder in der Urkunde ein, aus der du sie hast. Der Filter „Nicht belegt“ in der Personenliste zeigt, wo noch etwas fehlt. Beim Export als GEDCOM-Datei gehen die Belege mit.",
              },
              {
                kind: "note",
                text: "Wer nur Namen und Daten eintragen will, braucht nichts davon. Urahn fragt nicht nach und warnt nicht.",
              },
            ],
            short: "Ja, wenn du möchtest. Pflicht ist nichts davon.",
            title: "Hilft Urahn mir bei Quellen und Belegen?",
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
                text: "Installieren musst du dafür nichts. Als Desktop-App gibt es Urahn für macOS (Apple-Chip und Intel) und für Windows 10 und 11. Die Oberfläche gibt es auf Deutsch, Englisch, Spanisch, Französisch und Portugiesisch.",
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
                  "Das Projekt ist ein Ordner auf deiner Festplatte. Auch große Sammlungen von Bildern und Videos sind kein Problem. Für die dauerhafte Arbeit ist die Desktop-App die bessere Wahl.",
                kind: "pair",
              },
              {
                kind: "note",
                text: "Du kannst jederzeit wechseln. Dazu speicherst du dein Projekt als Projektdatei (.urahn) und öffnest sie in der anderen App.",
              },
            ],
            short:
              "Beide können dasselbe. Sie unterscheiden sich darin, wo dein Projekt gespeichert ist.",
            title: "Was ist der Unterschied zwischen Web-App und Desktop-App?",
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
                text: "macOS fragt deshalb beim ersten Start nach. Die Schritte stehen auf der Startseite unter dem Download. Unter Windows warnt nur die Installationsdatei ohne Store, Urahn aus dem Microsoft Store ist von Microsoft signiert.",
              },
            ],
            short: "Die Beta für den Mac ist noch nicht bei Apple signiert.",
            title: "Warum warnt macOS bei der Installation?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Kostenlos bleiben Personen, Familien, Orte, Quellen und Medien ohne Grenze, alle Ansichten des Stammbaums, GEDCOM-Dateien und das Sichern als Datei. Auch Poster und Karten gestaltest du kostenlos und sicherst oder druckst sie bis A4.",
              },
              {
                kind: "text",
                text: "Zu Urahn Plus gehören voraussichtlich Poster ab A3, auf mehreren Blättern oder für die Druckerei, Poster und Karten ohne „urahn.app“ und das Namensregister. In der App tragen sie das Zeichen „Plus“. Solange Urahn in der Beta ist, sind auch sie kostenlos. Ob und wann Urahn Plus kommt und was es kostet, steht noch nicht fest.",
              },
              {
                kind: "note",
                text: "Was du heute ohne das Zeichen „Plus“ nutzt, bleibt kostenlos, auch wenn Urahn Plus kommt. Neues kann zu Plus gehören, aber nichts, was kostenlos ist, wird nachträglich kostenpflichtig.",
              },
            ],
            short:
              "Urahn bleibt kostenlos. Voraussichtlich kommt später Urahn Plus für große Poster und ein paar Extras dazu.",
            title: "Was kostet Urahn?",
          },
        ],
        title: "Beta und Preis",
      },
    ],
    intro: "Fehlt deine Frage? Schreib mir.",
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
    description:
      "Ratgeber zur Familienforschung: Stammbaum-Programme und Online-Portale im Vergleich, GEDCOM-Datei öffnen, Stammbaum aus Ancestry oder MyHeritage exportieren.",
    elsewhere: {
      faq: {
        link: "Fragen und Antworten",
        text: "Wo Urahn deinen Stammbaum speichert und wie du ihn wieder herausholst, steht unter",
      },
      glossary: {
        link: "Lexikon",
        text: "Was Wörter wie Proband, Ahnenschwund oder Trauzeuge bedeuten, erklärt das",
      },
    },
    intro:
      "Du fängst gerade mit deinem Stammbaum an oder willst das Programm wechseln? Hier stehen Anleitungen, Schritt für Schritt, und Vergleiche. Knöpfe und Menüs heißen darin so wie auf deinem Bildschirm.",
    items: {
      ahnenblattMac: {
        description:
          "Ahnenblatt läuft nur unter Windows. So nimmst du deinen Stammbaum als GEDCOM-Datei mit auf den Mac, mit Quellen und Bildern, in fünf Schritten.",
        hero: {
          alt: "Die Ahnentafel von Sabine Wolf in Urahn, von ihr bis zu den Ururgroßeltern. Jeder Kasten trägt eine Nummer: Sabine 1, ihr Vater Dieter Wolf 2, ihre Mutter Renate Brandt 3, deren Eltern 6 und 7.",
          caption:
            "Die Ahnentafel in Urahn, hier mit der Beispielfamilie. Nach dem Import siehst du deinen eigenen Stammbaum auf dieselbe Weise.",
          shot: "pedigree",
        },
        lead: "Nein, Ahnenblatt läuft laut seinem Handbuch nur unter Windows. Deinen Stammbaum speicherst du in Ahnenblatt als GEDCOM-Datei und öffnest ihn auf dem Mac in einem anderen Programm, zum Beispiel in Urahn.",
        sections: [
          {
            paragraphs: [
              "Laut Handbuch speichert Ahnenblatt im GEDCOM-Format alle Daten. Datumsangaben schreibt es dabei in die Schreibweise von GEDCOM um, aus „ca. 1900“ wird zum Beispiel „um 1900“.",
              "Was nur Ahnenblatt kennt, etwa die Startperson im Navigator, steht nicht in der Datei.",
            ],
            title: "Was in der GEDCOM-Datei steht",
          },
          {
            paragraphs: [
              "Urahn liest GEDCOM 5.5.1 und 7.0 in den Zeichensätzen UTF-8, ANSI und ANSEL. Es kennt auch die Zusätze, die deutsche Programme nach dem GEDCOM-L-Addendum schreiben, zum Beispiel Rufnamen, Taufpaten und Orte mit GOV-Kennung.",
              "Angaben, die Urahn nicht kennt, übernimmt es unverändert und schreibt sie beim nächsten Export wieder in die Datei.",
            ],
            title: "Was Urahn aus der Datei liest",
          },
          {
            paragraphs: [
              "„Speichern unter …“ legt eine neue Datei an. Deine Ahnendatei (.ahn) bleibt dabei unverändert, und du kannst auf dem Windows-Rechner weiter mit Ahnenblatt arbeiten.",
              "Urahn gibt es auch für Windows. Du kannst es also schon vor dem Umzug neben Ahnenblatt ausprobieren.",
            ],
            title: "Kann ich Ahnenblatt weiter benutzen?",
          },
          {
            paragraphs: [
              "Die Bezeichnungen stammen aus dem Handbuch von Ahnenblatt 4. Heißt ein Punkt bei dir anders, such unter „Datei“ nach dem Speichern in einem anderen Format.",
              "Urahn hat mit Ahnenblatt nichts zu tun.",
            ],
            title: "Gut zu wissen",
          },
        ],
        steps: [
          {
            path: ["Datei", "Speichern unter …", "GEDCOM-Datei (*.ged)"],
            text: "Öffne deine Familiendatei in Ahnenblatt und klick auf „Datei“ und „Speichern unter …“. Wähl als Dateityp „GEDCOM-Datei (*.ged)“ und speichere.",
            title: "Als GEDCOM-Datei speichern",
          },
          {
            text: "Ahnenblatt kann beim Speichern einen neuen Ordner für die Medien anlegen und alle Bilder und Dateien hineinkopieren. Hast du Personen Bilder zugeordnet, nimm das an. In der GEDCOM-Datei selbst stehen nur Verweise auf die Bilder.",
            title: "Bilder mitnehmen",
          },
          {
            text: "Kopier die .ged-Datei und den Ordner mit den Medien auf den Mac, zum Beispiel mit einem USB-Stick.",
            title: "Auf den Mac kopieren",
          },
          {
            text: "Öffne app.urahn.app im Browser oder starte die Desktop-App für den Mac. Klick in der Begrüßung auf „Stammbaum mitbringen“ und wähl die .ged-Datei aus. Der Bericht danach zählt auf, was Urahn gelesen hat.",
            title: "In Urahn öffnen",
          },
          {
            text: "Bilder, deren Datei noch fehlt, stehen in Urahn bei den Medien mit dem Hinweis „Datei fehlt“. Zieh die Dateien aus dem Ordner mit den Medien dorthin. Urahn erkennt sie am Dateinamen.",
            title: "Bilder zuordnen",
          },
        ],
        stepsTitle: "In fünf Schritten",
        title: "Gibt es Ahnenblatt für den Mac?",
      },
      ancestry: {
        description:
          "So exportierst du deinen Stammbaum aus Ancestry als GEDCOM-Datei: fünf Schritte über die Stammbaumeinstellungen, mit Klickpfad. Was in der Datei fehlt.",
        hero: {
          alt: "Die Quellen in Urahn, nach Archiven geordnet: drei Kirchenbücher aus Lindenthal, ein Geburtenregister aus Dresden, eine Familienbibel und Hamburger Passagierlisten.",
          caption:
            "Die Quellenangaben aus der Datei stehen in Urahn in einer eigenen Liste, nach Archiven geordnet. Hier die Quellen der Beispielfamilie.",
          shot: "sources",
        },
        lead: "Ancestry gibt deinen Stammbaum als GEDCOM-Datei heraus. Den Export findest du in den Stammbaumeinstellungen; Fotos und Dokumente sind nicht in der Datei.",
        sections: [
          {
            paragraphs: [
              "Die GEDCOM-Datei enthält Personen, Familien, Ereignisse, Orte und Quellenangaben. Fotos, Dokumente und andere Medien sind laut Ancestry nicht dabei.",
              "Bilder, die dir wichtig sind, lädst du deshalb einzeln von der Seite der jeweiligen Person herunter.",
            ],
            title: "Was in der Datei steht und was fehlt",
          },
          {
            paragraphs: [
              "Exportieren kann nur, wem der Stammbaum gehört. Wer ihn als Gast oder Bearbeiter sieht, findet den Export nicht.",
              "Ein bezahltes Abo brauchst du dafür nicht. Du kannst die Datei also auch nach einer Kündigung noch herunterladen, solange dein Konto besteht.",
            ],
            title: "Wer exportieren kann",
          },
          {
            paragraphs: [
              "Die Bezeichnungen sind die vom Dezember 2026. Heißt ein Punkt bei dir anders, such in den Einstellungen deines Stammbaums nach dem Export.",
              "Urahn hat mit Ancestry nichts zu tun.",
            ],
            title: "Gut zu wissen",
          },
        ],
        steps: [
          {
            path: ["Stammbäume", "Dein Stammbaum"],
            text: "Melde dich bei Ancestry an, klick oben auf „Stammbäume“ und wähl den Stammbaum aus, den du exportieren willst.",
            title: "Stammbaum öffnen",
          },
          {
            path: ["⋯", "Stammbaumeinstellungen"],
            text: "Klick in der Leiste links auf die drei Punkte und dann auf „Stammbaumeinstellungen“.",
            title: "Stammbaumeinstellungen aufrufen",
          },
          {
            path: ["Stammbaum exportieren", "Exportieren"],
            text: "Unter „Ihren Stammbaum verwalten“ klickst du auf „Stammbaum exportieren“ und dann auf „Exportieren“.",
            title: "Export starten",
          },
          {
            text: "Ancestry stellt die Datei zusammen. Bei einem großen Stammbaum dauert das ein paar Minuten. Tut sich nach zehn Minuten nichts, lade die Seite neu und klick noch einmal.",
            title: "Auf die Datei warten",
          },
          {
            path: ["Ihre GEDCOM-Datei herunterladen"],
            text: "Klick auf „Ihre GEDCOM-Datei herunterladen“. Die Datei kommt als ZIP-Archiv; nach dem Entpacken hast du eine Datei mit der Endung .ged.",
            title: "Datei herunterladen",
          },
        ],
        stepsTitle: "In fünf Schritten",
        title: "Wie exportiere ich meinen Stammbaum aus Ancestry?",
      },
      macFamilyTreeWindows: {
        description:
          "MacFamilyTree läuft nur auf Apple-Geräten. So nimmst du deinen Stammbaum als GEDCOM-Datei mit auf einen Windows-Rechner, mit Quellen und Bildern, in fünf Schritten.",
        hero: {
          alt: "Fächerdiagramm mit fünf Generationen von Vorfahren rund um eine Person.",
          caption:
            "Der Fächer in Urahn, hier mit der Beispielfamilie. Fächer, Stammbaum und Ahnentafel gibt es auf dem Mac, unter Windows und im Browser.",
          shot: "fan",
        },
        lead: "Nein, MacFamilyTree (auf Deutsch MacStammbaum) gibt es nur für den Mac, dazu MobileFamilyTree für iPhone und iPad. Für Windows exportierst du deinen Stammbaum als GEDCOM-Datei und öffnest ihn dort in einem anderen Programm, zum Beispiel in Urahn.",
        sections: [
          {
            paragraphs: [
              "In der GEDCOM-Datei stehen Personen, Familien, Ereignisse, Orte, Quellen und Notizen. Bilder enthält sie nicht, nur Verweise darauf. Die Bilder selbst legt MacFamilyTree beim Export in einen eigenen Ordner, wenn du sie mitnimmst.",
              "Gespeicherte Diagramme und Bücher kennt GEDCOM nicht. Sie bleiben in MacFamilyTree.",
            ],
            title: "Was mitkommt",
          },
          {
            paragraphs: [
              "Urahn liest GEDCOM 5.5.1 und 7.0 in den Zeichensätzen UTF-8, ANSI und ANSEL. Angaben, die Urahn nicht kennt, übernimmt es unverändert und schreibt sie beim nächsten Export wieder in die Datei.",
              "Unter Windows läuft Urahn als Desktop-App für Windows 10 und 11 oder im Browser.",
            ],
            title: "Was Urahn aus der Datei liest",
          },
          {
            paragraphs: [
              "Urahn läuft auf dem Mac, unter Windows und im Browser. Ein Projekt nimmst du als Projektdatei (.urahn) von einem Rechner zum anderen mit, zum Beispiel vom Mac der Eltern auf den Windows-Rechner der Kinder.",
            ],
            title: "Mac und Windows in einer Familie",
          },
          {
            paragraphs: [
              "Die Schritte beschreiben MacFamilyTree 11. Die Bezeichnungen in Klammern sind die der englischen Fassung. Heißt ein Punkt bei dir anders, such im Menü „Ablage“ nach dem Export.",
              "Urahn hat mit Synium Software, dem Hersteller von MacFamilyTree, nichts zu tun.",
            ],
            title: "Gut zu wissen",
          },
        ],
        steps: [
          {
            text: "Öffne deinen Stammbaum in MacFamilyTree und wähl im Menü „Ablage“ den Export als GEDCOM (englisch „File“, „Export“, „GEDCOM“).",
            title: "Export aufrufen",
          },
          {
            text: "Im Fenster des Exports wählst du alle Personen und als Format UTF-8. Bei den Medien legst du fest, welche Arten von Dateien mitkommen. Für den Umzug nimmst du alle.",
            title: "Einstellungen wählen",
          },
          {
            text: "Starte den Export (englisch „Start GEDCOM Export“), wähl einen Ordner und sichere die Datei. Kopier die .ged-Datei und die Bilder auf den Windows-Rechner, zum Beispiel mit einem USB-Stick.",
            title: "Speichern und kopieren",
          },
          {
            text: "Öffne app.urahn.app im Browser oder starte die Desktop-App für Windows. Klick in der Begrüßung auf „Stammbaum mitbringen“ und wähl die .ged-Datei aus. Der Bericht danach zählt auf, was Urahn gelesen hat.",
            title: "In Urahn öffnen",
          },
          {
            text: "Bilder, deren Datei noch fehlt, stehen in Urahn bei den Medien mit dem Hinweis „Datei fehlt“. Zieh die Dateien aus dem Ordner des Exports dorthin. Urahn erkennt sie am Dateinamen.",
            title: "Bilder zuordnen",
          },
        ],
        stepsTitle: "In fünf Schritten",
        title: "Gibt es MacFamilyTree für Windows?",
      },
      myHeritage: {
        description:
          "So exportierst du deinen Stammbaum aus MyHeritage als GEDCOM-Datei: vier Schritte über „Stammbäume verwalten“, mit Klickpfad. Was mit den Fotos geschieht.",
        hero: {
          alt: "Die Medien in Urahn: Zeichnungen von Kirche und Städten, darunter gemalte Porträts aus dem 18. Jahrhundert.",
          caption:
            "Fotos, die du von der Familienseite gesichert hast, fügst du in Urahn wieder hinzu und verknüpfst sie mit den Personen. Hier die Medien der Beispielfamilie.",
          shot: "media",
        },
        lead: "MyHeritage gibt deinen Stammbaum als GEDCOM-Datei heraus. Den Export startest du unter „Stammbäume verwalten“, den Link zur Datei bekommst du per E-Mail.",
        sections: [
          {
            paragraphs: [
              "Eine GEDCOM-Datei ist eine Textdatei und enthält keine Fotos. In die Datei von MyHeritage kommen auf Wunsch Verweise auf die Fotos deiner Familienseite.",
              "Die Bilder selbst sicherst du getrennt, solange du Zugang zu deiner Familienseite hast.",
            ],
            title: "Was mit den Fotos geschieht",
          },
          {
            paragraphs: [
              "Lade die Datei herunter, bevor du dein Konto löschst. Mit dem Konto ist auch der Stammbaum weg.",
            ],
            title: "Vor dem Löschen des Kontos",
          },
          {
            paragraphs: [
              "Arbeitest du mit dem Programm Family Tree Builder von MyHeritage, exportierst du dort über das Menü des Programms und nicht über die Website.",
            ],
            title: "Family Tree Builder",
          },
          {
            paragraphs: [
              "Die Bezeichnungen sind die vom Dezember 2026. Heißt ein Punkt bei dir anders, such in der Verwaltung deiner Stammbäume nach dem Export.",
              "Urahn hat mit MyHeritage nichts zu tun.",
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
            path: ["Stammbaum", "Stammbäume verwalten"],
            text: "Fahr mit der Maus über „Stammbaum“ und klick auf „Stammbäume verwalten“.",
            title: "Stammbäume verwalten",
          },
          {
            path: ["GEDCOM exportieren", "Jetzt exportieren"],
            text: "Klick rechts neben dem Namen des Stammbaums auf „GEDCOM exportieren“. Auf der nächsten Seite wählst du, ob Verweise auf Fotos in die Datei kommen, und klickst auf „Jetzt exportieren“.",
            title: "Export starten",
          },
          {
            text: "MyHeritage schickt dir eine E-Mail mit einem Link, über den du die Datei mit der Endung .ged herunterlädst.",
            title: "Datei herunterladen",
          },
        ],
        stepsTitle: "In vier Schritten",
        title: "Wie exportiere ich meinen Stammbaum aus MyHeritage?",
      },
      openGedcom: {
        description:
          "So öffnest du eine GEDCOM-Datei (.ged): mit einem Programm für Familienforschung, zum Beispiel mit Urahn direkt im Browser, ohne Konto und ohne Upload.",
        hero: {
          alt: "Die Begrüßung von Urahn. Einer von drei Wegen zum Anfangen ist „Stammbaum mitbringen“, für eine GEDCOM-Datei aus Ancestry, MyHeritage oder einem anderen Programm.",
          caption:
            "Die Begrüßung der Web-App. Mit „Stammbaum mitbringen“ beginnt der Import.",
          shot: "import",
        },
        lead: "Eine GEDCOM-Datei (.ged) öffnest du mit einem Programm für Familienforschung. In Urahn geht das direkt im Browser, ohne Installation und ohne Konto, und die Datei verlässt dein Gerät nicht.",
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
              "Zum Lesen und Bearbeiten brauchst du deshalb ein Programm für Familienforschung.",
            ],
            title: "Lässt sich die Datei auch mit einem Texteditor öffnen?",
          },
          {
            paragraphs: [
              "Urahn liest die Datei auf deinem Gerät und lädt sie nirgendwohin hoch. Das gilt für die Web-App und für die Desktop-App.",
            ],
            title: "Bleibt die Datei privat?",
          },
        ],
        steps: [
          {
            text: "Öffne app.urahn.app im Browser oder starte die Desktop-App. Ein Konto brauchst du nicht.",
            title: "Urahn öffnen",
          },
          {
            text: "Klick in der Begrüßung auf „Stammbaum mitbringen“ und such die Datei aus. In einem neuen, leeren Projekt steht dasselbe in der Übersicht unter „Schon einen Stammbaum in einem anderen Programm?“. Klick dort auf „Datei wählen …“ oder zieh die Datei darauf. Hast du schon Projekte, klick oben links auf den Namen deines Projekts und dann auf „Datei öffnen …“.",
            title: "Datei wählen",
          },
          {
            figure: {
              alt: "Der Bericht „Import abgeschlossen“: 34 Personen, 14 Familien, 107 Ereignisse, 11 Orte, 6 Quellen, 11 Belege, 2 Archive, 3 Notizen, 0 Medien.",
              caption:
                "Der Bericht nach dem Import einer GEDCOM-Datei der Beispielfamilie Lindner.",
              shot: "import-report",
            },
            text: "Urahn liest die Datei ein und zählt auf, was darin stand: Personen, Familien, Ereignisse, Orte, Quellen. Angaben, die nur ein anderes Programm kennt, übernimmt es unverändert.",
            title: "Bericht lesen",
          },
          {
            text: "Schließ den Bericht. Danach siehst du deinen Stammbaum als Baum, Fächer oder Ahnentafel. Die Datei selbst verändert Urahn nicht.",
            title: "Stammbaum ansehen",
          },
        ],
        stepsTitle: "In vier Schritten",
        title: "Wie öffne ich eine GEDCOM-Datei?",
      },
      startResearch: {
        description:
          "Ahnenforschung anfangen: was du zuerst aufschreibst, wen du fragst, welche Urkunden das Standesamt herausgibt und wo die Kirchenbücher vor 1874 liegen.",
        hero: {
          alt: "Ein Taufeintrag von 1758 aus dem Kirchenbuch Lindenthal als Quelle in Urahn, mit Seite und Nummer.",
          caption:
            "Jede Quelle hat in Urahn eine eigene Seite. Hier ein Taufeintrag aus der Beispielfamilie.",
          shot: "source",
        },
        lead: "Ahnenforschung fängt bei dir selbst an. Schreib auf, was du über Eltern und Großeltern weißt, frag deine Familie nach Dokumenten und such erst danach in Standesämtern, Archiven und Kirchenbüchern.",
        sections: [
          {
            paragraphs: [
              "Mit Urkunden der Standesämter kommst du bis in die 1870er-Jahre zurück, mit Kirchenbüchern oft bis ins 17. Jahrhundert. Viele Kirchenbücher beginnen erst nach dem Dreißigjährigen Krieg (1618 bis 1648), weil ältere verloren gingen.",
              "Die Einträge in Kirchenbüchern sind meist in deutscher Kurrentschrift geschrieben, katholische oft auf Latein.",
            ],
            title: "Wie weit komme ich zurück?",
          },
          {
            paragraphs: [
              "Nein. Portale wie Ancestry und MyHeritage haben große Sammlungen und DNA-Tests, aber sie kosten Geld, und dein Stammbaum liegt dann auf ihren Servern. Für den Anfang reichen die Unterlagen der Familie, das Standesamt, die Archive und die Kirchenbuchportale.",
            ],
            title: "Brauche ich ein Konto bei einem Portal?",
          },
        ],
        steps: [
          {
            text: "Schreib deinen Namen, dein Geburtsdatum und deinen Geburtsort auf, dann dasselbe für deine Eltern und Großeltern. Notiere bei jeder Angabe, woher du sie hast. Eine Erinnerung ist ein Hinweis, erst eine Urkunde ist ein Beleg.",
            title: "Bei dir selbst beginnen",
          },
          {
            text: "Ältere Verwandte kennen Namen, Orte und Berufe, die in keiner Urkunde stehen. Frag nach Geburtsorten, Umzügen, Geschwistern der Großeltern und nach Fotos. Schreib die Antworten mit dem Datum des Gesprächs auf.",
            title: "Die Familie fragen",
          },
          {
            text: "Viele Familien haben ein Familienstammbuch mit Urkunden oder Abschriften vom Standesamt. Aus der Zeit des Nationalsozialismus gibt es oft einen Ahnenpass mit Vorfahren, Daten und Orten. Seine Angaben sind abgeschrieben, prüf sie deshalb an den Urkunden. Auch Briefe, Totenzettel und Fotos mit Namen auf der Rückseite helfen weiter.",
            title: "Dokumente im Haus suchen",
          },
          {
            text: "Seit dem 1. Oktober 1874 in Preußen und seit dem 1. Januar 1876 im ganzen Deutschen Reich tragen Standesämter Geburten, Ehen und Todesfälle ein. Eine Urkunde bekommst du bei dem Standesamt, in dessen Bezirk das Ereignis war. Beantragen dürfen sie die Person selbst, ihr Ehepartner, ihre Vorfahren und Nachkommen. Wer sonst eine Urkunde will, muss ein rechtliches Interesse glaubhaft machen (§ 62 PStG).",
            title: "Urkunden beim Standesamt anfordern",
          },
          {
            text: "Das Standesamt führt seine Register nur eine bestimmte Zeit fort: Geburtenregister 110 Jahre, Eheregister 80 Jahre und Sterberegister 30 Jahre (§ 5 PStG). Danach bietet es sie dem zuständigen öffentlichen Archiv an, meist dem Stadt- oder Kreisarchiv (§ 7 PStG). Eine Geburt von 1910 suchst du deshalb heute zuerst im Archiv.",
            title: "Ältere Register im Archiv suchen",
          },
          {
            figure: {
              alt: "Die Belege einer Quelle in Urahn: Seite und Nummer, Datum, der abgeschriebene Eintrag und die Ereignisse, die er belegt.",
              caption:
                "Einen abgeschriebenen Eintrag legst du in Urahn als Fundstelle seiner Quelle an. Dort steht auch, was er belegt.",
              shot: "citations",
            },
            text: "Vor den Standesämtern haben die Pfarrer Taufen, Trauungen und Beerdigungen in Kirchenbücher eingetragen. Katholische Kirchenbücher vieler Bistümer in Deutschland und Österreich siehst du kostenlos bei Matricula. Evangelische stehen vor allem bei Archion, wo du einen Pass brauchst. 30 Tage kosten dort 19,90 € (Stand Dezember 2026).",
            title: "Kirchenbücher vor 1874 lesen",
          },
          {
            figure: {
              alt: "Personenliste mit Lebensdaten, Eltern und Partnern, darüber Filter wie „Ohne Belege“ und „Ohne Eltern“.",
              caption:
                "Die Filter der Personenliste zeigen, wem noch Eltern oder Belege fehlen.",
              shot: "persons",
            },
            text: "Trag jede Person mit ihren Daten in ein Programm für Familienforschung ein und häng an jede Angabe die Quelle, aus der sie stammt. In Urahn zeigt dir die Personenliste, wem noch Eltern oder Belege fehlen.",
            title: "Alles an einem Ort festhalten",
          },
        ],
        stepsTitle: "Die ersten Schritte",
        title: "Wie fange ich mit der Ahnenforschung an?",
      },
    },
    next: {
      figure: {
        alt: "Die Begrüßung von Urahn. Einer von drei Wegen zum Anfangen ist „Stammbaum mitbringen“, für eine GEDCOM-Datei aus Ancestry, MyHeritage oder einem anderen Programm.",
        caption: "In Urahn liest „Stammbaum mitbringen“ die Datei ein.",
        shot: "import",
      },
      link: "Wie öffne ich eine GEDCOM-Datei?",
      text: "Die Datei öffnest du in jedem Programm für Familienforschung, zum Beispiel in Urahn, direkt im Browser.",
      title: "Und dann?",
    },
    path: "Klickpfad",
    shortWay: "Alle Klicks auf einen Blick",
    title: "Ratgeber",
  },
  hero: {
    browser: "Oder probier Urahn gleich im Browser aus.",
    lead: "Mit Urahn machst du aus Namen, Fotos und Erzählungen einen Stammbaum. Du legst einfach los, auch ohne Handbuch. Und dein Stammbaum bleibt bei dir: kein Konto, keine Cloud.",
    note: "Die Beta kostet nichts und läuft auf macOS und Windows.",
    shotAlt:
      "Urahn mit dem Stammbaum der Beispielfamilie: vier Generationen als Baum, daneben die ausgewählte Person mit Eltern und Bildern.",
    title: "Wer waren die Menschen vor dir?",
  },
  imprint: {
    description: "Impressum von Urahn: Anbieter, Anschrift und Kontakt.",
    contact: "Kontakt",
    credits: {
      paragraphs: [
        "Die Bildschirmfotos zeigen eine erfundene Beispielfamilie. Die historischen Porträts darin sind gemeinfreie oder unter CC0 freigegebene Werke aus dem Rijksmuseum Amsterdam, dem Metropolitan Museum of Art und der State Library of New South Wales. Sie zeigen nicht die erfundenen Personen, denen sie zugeordnet sind. Alle anderen Bilder der Beispielfamilie sind Illustrationen.",
        "Die Schriften Inter und Bricolage Grotesque stehen unter der SIL Open Font License 1.1. Die Kurrent im Lexikon ist die Schrift Wiegel Kurrent von Peter Wiegel (peter-wiegel.de), frei auch für kommerzielle Nutzung.",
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
      "Urahn ist ein Stammbaum-Programm für macOS, Windows und den Browser. Du legst einfach los, und dein Stammbaum bleibt bei dir: kein Konto, keine Cloud. Öffnet GEDCOM-Dateien aus Ancestry, MyHeritage und anderen Programmen.",
    imageAlt:
      "Das App-Symbol von Urahn, Ringe aus Papier, neben der Frage „Wer waren die Menschen vor dir?“",
    locale: "de_DE",
    title: "Stammbaum und Ahnenforschung ohne Cloud",
  },
  notFound: {
    home: "Zur Startseite",
    text: "Unter dieser Adresse gibt es nichts. Vielleicht ist die Seite umgezogen.",
    title: "Seite nicht gefunden",
  },
  footer: { legal: "Rechtliches", product: "Urahn", read: "Wissen" },
  more: {
    faq: {
      link: "Alle Fragen",
      text: "Wo dein Stammbaum liegt, wie du ihn mitbringst und was die Beta bedeutet.",
      title: "Fragen und Antworten",
    },
    glossary: {
      link: "Zum Lexikon",
      text: "{count} Begriffe der Ahnenforschung von A bis Z, jeder in zwei, drei Sätzen erklärt.",
      title: "Lexikon",
    },
    guides: {
      link: "Alle Ratgeber",
      text: "Anleitungen und Vergleiche, wenn du mit der Ahnenforschung anfängst oder das Programm wechselst.",
      title: "Ratgeber",
    },
    news: {
      link: "Alle Versionen",
      text: "Was in den letzten Versionen dazugekommen ist.",
      title: "Neu in Urahn",
    },
    title: "Zum Weiterlesen",
  },
  nav: {
    crumbs: "Pfad",
    download: "Download",
    faq: "Fragen",
    features: "Funktionen",
    glossary: "Lexikon",
    guides: "Ratgeber",
    home: "Urahn, zur Startseite",
    homeCrumb: "Start",
    main: "Hauptnavigation",
    menu: "Menü",
    menuClose: "Menü schließen",
    news: "Neuigkeiten",
    openApp: "Im Browser öffnen",
    language: "Sprache",
    skip: "Zum Inhalt springen",
  },
  news: {
    all: {
      one: "Die Änderung in Version {version}",
      other: "Alle {count} Änderungen in Version {version}",
    },
    description:
      "Was sich in Urahn geändert hat: neue Funktionen und behobene Fehler der Web-App und der Desktop-App, die neueste Version zuerst.",
    detailDescription:
      "{headline}: Version {version} von Urahn vom {date}, mit allen neuen Funktionen und behobenen Fehlern.",
    detailTitle: "Urahn {version}: {headline}",
    detailUpcomingDescription:
      "{headline}: was Version {version} von Urahn bringt und die Web-App schon hat, mit allen Änderungen.",
    feed: {
      link: "Als RSS-Feed abonnieren",
      title: "Neu in Urahn",
    },
    neighbours: {
      label: "Weitere Versionen",
      newer: "Neuere Version",
      older: "Ältere Version",
    },
    others: "Weitere",
    showAll: "Die {count} Änderungen seit Version {version}",
    since: "Seit Version {version}",
    upcoming: "Kommt mit Version {version}",
    download: {
      link: "Zum Download",
      text: "Die neueste Desktop-App für macOS und Windows lädst du auf der Startseite.",
    },
    intro:
      "Die Web-App bekommt jede Änderung, sobald sie fertig ist. Die Desktop-App bekommt sie mit der nächsten Version und fragt beim Start, ob sie sich aktualisieren soll. Hast du sie aus dem Microsoft Store, aktualisiert Windows sie über den Store.",
    kinds: {
      feat: "Neu",
      fix: "Behoben",
      perf: "Schneller",
      revert: "Zurückgenommen",
    },
    lead: "Was sich in Urahn geändert hat, die neueste Version zuerst.",
    more: "Außerdem neu",
    title: "Neu in Urahn",
    unreleased: {
      text: "Das kam nach Version {version} dazu. In der Web-App kannst du es schon nutzen, die Desktop-App bekommt es mit der nächsten Version.",
      title: "Schon in der Web-App",
    },
    version: "Version {version}",
  },
  ownership: {
    items: [
      {
        text: "Du lädst Urahn und fängst an. Niemand fragt nach deiner E‑Mail-Adresse.",
        title: "Kein Konto",
      },
      {
        text: "Du sicherst deinen Stammbaum als Datei und gibst ihn weiter, an wen du willst. In der Projektdatei (.urahn) stecken auch alle Bilder. Eine GEDCOM-Datei lesen auch andere Programme.",
        title: "Eine Datei, die dir gehört",
      },
      {
        text: "Ins Netz geht Urahn für die Landkarte, für neue Versionen und mit einem anonymen Fehlerbericht, falls etwas schiefgeht. Alles andere stößt du selbst an, etwa wenn du einen Ort nachschlägst. Landkarte und Fehlerberichte kannst du abschalten.",
        title: "Läuft auch ohne Internet",
      },
      {
        text: "Urahn schickt keine Angaben über Personen an ein KI-Modell und auch an keinen anderen Dienst.",
        title: "Keine KI liest mit",
      },
    ],
    lead: "In einem Stammbaum stehen auch Menschen, die noch leben. Ihre Daten gehen sonst niemanden etwas an. Deshalb gibt es bei Urahn kein Konto und keine Cloud.",
    title: "Dein Stammbaum bleibt bei dir",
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
        { file: "/logo.svg", label: "Zeichen (SVG)" },
        { file: "/app-icon.png", label: "App-Symbol (PNG)" },
      ],
      text: "Die Bilder zeigen eine erfundene Beispielfamilie und dürfen für Berichte über Urahn verwendet werden.",
      title: "Bilder",
    },
    intro:
      "Alles, was du für einen Bericht über Urahn brauchst. Urahn lässt sich ohne Anmeldung im Browser ausprobieren, mit einer Beispielfamilie über elf Generationen.",
    summary: {
      paragraphs: [
        "Urahn ist ein Stammbaum-Programm, mit dem man ohne Handbuch loslegt. Der Stammbaum bleibt auf dem eigenen Gerät, ohne Konto und ohne Cloud.",
        "Personen, Familien, Orte, Quellen und Bilder liegen in einem Projekt, das als Ordner auf der Festplatte oder im Speicher des Browsers gespeichert ist. Urahn zeigt den Stammbaum als Baum, Fächer und Ahnentafel, nimmt Datumsangaben so auf, wie sie in den Quellen stehen, prüft auf Widersprüche und nennt die Verwandtschaft zweier Personen beim Namen. Stammbäume aus anderen Programmen öffnet Urahn als GEDCOM-Datei (5.5.1 und 7.0) und exportiert sie auch wieder so.",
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
      "Dein Stammbaum verlässt dein Gerät nicht. Website und App setzen keine Cookies und kennen keine Konten. Gezählt werden nur anonyme Seitenaufrufe. Geht in der App etwas schief, schickt sie einen Fehlerbericht, in dem nichts aus deinem Stammbaum steht.",
    sections: [
      {
        paragraphs: [
          "Diese Website liegt bei Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, USA. Wenn du eine Seite aufrufst, verarbeitet Vercel die dafür nötigen Verbindungsdaten: deine IP-Adresse, Datum und Uhrzeit, die aufgerufene Adresse sowie Angaben deines Browsers zu sich selbst.",
          "Das ist nötig, um die Seite auszuliefern und vor Angriffen zu schützen (Art. 6 Abs. 1 lit. f DSGVO). Vercel arbeitet als Auftragsverarbeiter. Für die Übermittlung in die USA ist Vercel nach dem EU-U.S. Data Privacy Framework zertifiziert.",
          "Schriften und Bilder liefert diese Website selbst aus. Inhalte von Dritten sind nur die YouTube-Videos auf der Startseite und in einigen Ratgebern, und jedes lädt erst auf deinen Klick (siehe „Videos“).",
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
          "Auf der Startseite und in einigen Ratgebern stehen Videos, die bei YouTube liegen (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland). Solange du keines startest, zeigt die Seite nur ein Vorschaubild, das sie selbst ausliefert, und stellt keine Verbindung zu YouTube her.",
          "Erst wenn du auf „Video abspielen“ klickst, lädt dein Browser den Player von youtube-nocookie.com, dem erweiterten Datenschutzmodus von YouTube. Dabei erfährt Google deine IP-Adresse und Angaben deines Browsers. YouTube kann außerdem Daten auf deinem Gerät speichern, und Google kann die Daten in die USA übermitteln. Mit dem Klick willigst du darin ein (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG). Es gilt die Datenschutzerklärung von Google.",
          "Die App zeigt dieselben Videos beim ersten Start und in einem neuen Projekt, auch dort nur als Vorschaubild, bis du eines anklickst. In der Desktop-App lädt der Player dafür über die Seite urahn.app/play, die sonst nichts lädt und nichts zählt. Aus deinem Stammbaum geht dabei nichts an YouTube.",
        ],
        title: "Videos",
      },
      {
        paragraphs: [
          "Die Desktop-App speichert deine Projekte ausschließlich auf deinem Gerät. Sie überträgt keine Angaben über die Personen in deinem Stammbaum, weder an mich noch an andere.",
          "Die Web-App unter app.urahn.app wird wie diese Website von Vercel ausgeliefert. Deine Projekte liegen im Speicher deines Browsers auf deinem Gerät und werden nicht hochgeladen.",
          "Zeigt Urahn eine Landkarte, lädt es die Kartenbilder von OpenFreeMap (tiles.openfreemap.org). Dabei erfährt der Dienst deine IP-Adresse und den gezeigten Kartenausschnitt, aber nichts über deinen Stammbaum. In den Einstellungen von Urahn kannst du die Karten abschalten.",
          "Wenn du bei einem Ort auf „Ort nachschlagen“ klickst, schickt Urahn den Ortsnamen mit den Orten, in denen er liegt, an Nominatim, den Suchdienst von OpenStreetMap (nominatim.openstreetmap.org). Der Dienst erfährt dabei deine IP-Adresse und den gesuchten Namen. Vorher fragt Urahn bei urahn.app nach, ob dieser Suchdienst noch der richtige ist. Dabei geht kein Ortsname mit. Hat der Dienst gewechselt, nennt Urahn dir den neuen, bevor es etwas dorthin schickt. Das geschieht nur auf deinen Klick, nie von selbst.",
          "Auf dem Profil einer Person und auf der Seite eines Ortes stehen unter „Weitersuchen“ Links zu anderen Websites: zur Suche von genealogy.net, zu GEDBAS, FamilySearch, dem GOV und Matricula. Ein solcher Link enthält Nachname, Vorname, Geburtsjahr oder Geburtsort, damit die Suche dort schon ausgefüllt ist. Er öffnet sich erst auf deinen Klick in deinem Browser, und die Website erfährt, was in der Adresse steht, so als hättest du es selbst eingetippt. Welche Angaben ein Link mitnimmt, sagt das kleine Globus-Zeichen daneben, wenn du darauf zeigst. Personen, die als privat markiert sind, bekommen keine solchen Links.",
          "Die Desktop-App fragt nach dem Start bei GitHub (github.com) nach, ob es eine neue Version gibt, und lädt sie von dort, wenn du zustimmst. GitHub erfährt dabei deine IP-Adresse, aber nichts über deinen Stammbaum.",
        ],
        title: "Die App",
      },
      {
        paragraphs: [
          "Geht in Urahn etwas schief, das auf einen Fehler im Programm hindeutet, schickt die App einen Fehlerbericht an Sentry (Functional Software, Inc., 45 Fremont Street, San Francisco, CA 94105, USA). Die Berichte werden in der EU gespeichert, in Frankfurt am Main. So erfahre ich von Fehlern und kann sie beheben (Art. 6 Abs. 1 lit. f DSGVO). Sentry arbeitet als Auftragsverarbeiter.",
          "Ein Bericht enthält die Art des Fehlers, wie Urahn ihn bemerkt hat, die Stelle im Programmcode, die Version von Urahn, die Sprache der Oberfläche sowie Browser und Betriebssystem. Er enthält keine Namen, Daten, Orte, Notizen oder Bilder aus deinem Stammbaum, keine Dateinamen und nicht die Adresse der Seite, die gerade offen war. Auch den Text der Fehlermeldung lässt Urahn weg, weil darin Inhalte stehen könnten. Nur ein paar feste Wendungen des Browsers wie „Load failed“ übernimmt es, und zwar aus einer eigenen Liste, nicht aus der Meldung.",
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
      text: "Sieh dir deine Familie als Baum, Fächer oder Ahnentafel an. Klickst du auf jemanden, ordnet sich alles um diese Person. Eltern, Partner und Kinder trägst du direkt im Baum ein.",
      title: "Ein Klick, und Oma steht in der Mitte",
    },
    {
      alt: "Profil einer Person mit Porträt, Bildern, Lebenslauf, Eltern und Lebensorten.",
      shot: "person",
      text: "Du trägst Geburt, Hochzeit, Beruf und Umzüge ein, und Urahn ordnet sie zu einem Lebenslauf. Daneben stehen Familie, Fotos und Orte. Und bei jeder Angabe kannst du festhalten, woher du sie hast.",
      title: "Ein ganzes Leben auf einer Seite",
    },
    {
      alt: "Personenliste mit Lebensdaten, Eltern und Partnern, darüber Filter wie „Ohne Belege“ und „Ohne Eltern“.",
      shot: "persons",
      text: "Bei wem fehlen die Eltern, bei wem das Geburtsdatum, wo der Beleg? Die Listen zeigen dir, wo du weitersuchen kannst. Und die Suche findet auch, was du irgendwann in eine Notiz geschrieben hast.",
      title: "Wer fehlt noch?",
    },
  ],
  videos: {
    items: {
      addRelatives: {
        alt: "Titelbild des Videos: „Add relatives, right in the tree“ neben einem Stammbaum mit Sabine Wolf.",
        caption:
          "Stell den Baum auf Bearbeiten, klick auf einen freien Platz und trag Eltern, Partner oder Kind ein.",
        title: "Verwandte eintragen",
      },
      backup: {
        alt: "Titelbild des Videos: „Stammbaum sichern“ neben der Datei „wolf-family.urahn“.",
        caption:
          "Sichere dein ganzes Projekt in einer Datei. Für andere Programme exportierst du ein GEDCOM mit den Fotos.",
        title: "Den Stammbaum sichern",
      },
      kinship: {
        alt: "Titelbild des Videos: „Wie sind wir verwandt?“ neben dem Weg von Richard Wolf zu Otto Wolf, mit dem Wort „Großonkel“.",
        caption:
          "Wähl zwei Personen aus, und Urahn sagt dir, wie sie verwandt sind. Den Weg von der einen zur anderen siehst du auch.",
        title: "Wie sind wir verwandt?",
      },
      openGedcom: {
        alt: "Titelbild des Videos: „GEDCOM-Datei öffnen“ neben dem Anfang einer GEDCOM-Datei.",
        caption:
          "So öffnest du eine GEDCOM-Datei aus Ancestry, MyHeritage oder einem anderen Programm in Urahn, ohne Konto und direkt im Browser.",
        title: "GEDCOM-Datei öffnen",
      },
      views: {
        alt: "Titelbild des Videos: „Drei Blicke auf deine Familie“ neben einem Fächer.",
        caption:
          "Dieselbe Familie, einmal als Baum, einmal als Fächer und einmal als Ahnentafel.",
        title: "Baum, Fächer oder Ahnentafel",
      },
    },
    lead: "Das Video zeigt in einer knappen Minute, wie du eine GEDCOM-Datei aus Ancestry, MyHeritage oder einem anderen Programm in Urahn öffnest, direkt im Browser und ohne Konto.",
    more: "Weitere kurze Videos",
    note: "Mit Untertiteln. YouTube wird erst geladen, wenn du auf „Video abspielen“ klickst.",
    play: "Video abspielen",
    title: "Du hast schon einen Stammbaum? Bring ihn mit.",
  },
};
