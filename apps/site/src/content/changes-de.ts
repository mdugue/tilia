/**
 * The changes in German, by the number of the pull request they came in.
 * The changelog is English (the titles of the pull requests); a change
 * without a line here is shown in English on the German page too. Write the
 * line in the pull request itself, once its number is known, or at the
 * latest in the release pull request (`docs/RELEASING.md`). A version with a
 * story (`stories/`) is told by the story; these lines are for the versions
 * before it and for what the web app has before a story is written.
 */
export const CHANGES_DE: Readonly<Record<number, string>> = {
  43: "Dateien aus Family Tree Maker behalten den Verweis auf fehlende Bilder, und Namenszusätze wie „von“ oder „van“ stehen für sich",
  46: "Anonyme Fehlerberichte, die du in den Einstellungen ausschalten kannst, und eine Zählung der Besuche",
  52: "Flüssiger auf dem Handy, und jede Liste filtert auf dieselbe Weise",
  53: "Eine übersichtlichere Seite zur Verwandtschaft, die auch lange und verschlungene Wege zeichnet",
  55: "Links zu Urahn auf YouTube, X und Instagram in den Einstellungen und auf der Website",
  59: "Ein Link zu Urahn auf Bluesky in den Einstellungen und auf der Website",
  60: "Der Start fragt, was du vorhast, und Urahn öffnet immer ein Projekt",
  62: "Ein Klick auf das Porträt öffnet die Bildauswahl",
  63: "Rückgängig und Wiederholen mit Cmd/Strg+Z überall, beim Bearbeiten einer Seite Schritt für Schritt",
  64: "Eine GEDCOM-Datei, die du auf die Übersicht eines neuen Projekts ziehst, wird importiert",
  66: "Das Video zum Öffnen einer GEDCOM-Datei zeigt den neuen Start",
  68: "Ein ruhigerer Start, und beim Öffnen, Importieren oder Löschen eines Projekts siehst du, dass Urahn arbeitet",
  69: "Die Seite „Neu in Urahn“ auf urahn.app, erreichbar aus den Einstellungen",
  71: "„Gestalten“: die Familie als Poster oder als Klappkarte mit eigenem Gruß, als Stammbaum, Fächer, Stämme oder Zeitstrahl, zum Drucken oder als Datei (zuerst in den Vorschau-Funktionen)",
  72: "Das Umfeld einer Person: Paten, Zeugen und Namen aus den Einträgen stehen auf dem Profil und im Stammbaum, Paten und Zeugen trägst du direkt unter dem Ereignis ein, auch eine Heirat bearbeitest du im Lebenslauf beider Partner, und die Personenliste filtert nach Verwandtschaft",
  73: "Ein Projekt lässt sich in mehreren Tabs zugleich bearbeiten",
  74: "Die Ahnentafel braucht nur so viel Platz, wie Vorfahren bekannt sind, und zeigt beim Öffnen die Person mit ihren Eltern",
  76: "Urahn lässt sich ganz mit der Tastatur bedienen: Die Befehlspalette zeigt, was auf der Seite geht, und „?“ alle Tastenkürzel",
  78: "Die Anleitungsvideos tragen die Farbe ihres Themas, und das Video zu den drei Ansichten zeigt die neue, kompakte Ahnentafel",
  79: "„Neu in Urahn“ zeigt das Wichtigste jeder Version zuerst, mit dem, wofür es gut ist",
  80: "Ein Doppelklick auf eine .urahn- oder GEDCOM-Datei öffnet sie in der Desktop-App, das Menü kennt die zuletzt geöffneten Projekte, und ab macOS 26 liegt Liquid Glass hinter dem Fenster",
  81: "Auf dem Mac sind die Übergänge zwischen den Seiten wieder animiert, ohne Flackern, und die Seitenleiste gleitet beim Ein- und Ausblenden",
  82: "Eine reichere Beispielfamilie: beide Seiten der Ahnentafel, ein Stiefvater, Kinder, Freunde im Umfeld und Lebensläufe mit Geschichte",
  83: "Die Übersicht zeigt die Familie im Lauf der Zeit, mit Zahlen, die täglich wechseln, und den Jahrestagen der nächsten Wochen; alle Zahlen stehen auf der neuen Seite „Zahlen“",
  84: "Ein ruhigeres App-Icon: Ringe in Tinte auf Papier, nachts auf dem Mac in warmem Anthrazit",
  85: "Wem Urahn gefällt, der kann uns jetzt einen Kaffee spendieren: über die Einstellungen oder die Website",
  87: "Ruhigere Stammbäume: Ins Umfeld und zurück geht es in einer Bewegung, ein leeres Umfeld zeigt seinen Ring, Paten, Trauzeugen, Freunde und Nachbarn trägst du direkt dort ein, und statt der Spalte neben dem Baum schwebt eine kleine Lebenskarte mit Orten und Bildern",
  88: "Tastenkürzel wirken, sobald eine Seite steht: Zweimal Escape führt vom Bearbeiten sicher zurück zur Liste",
  89: "Fachwörter wie Startperson, Umfeld oder Ahnenschwund erklären sich mit einem kleinen „i“ dort, wo sie stehen, und führen ins Lexikon auf urahn.app",
  90: "Große Stammbäume mit Tausenden Personen öffnen in etwa der halben Zeit, und Speichern geht dort schneller",
  93: "Die Seite „Zahlen“ ist ruhiger und führt mit einem Klick zu den gezählten Personen, zeigt Geburtsorte, Frauen und Männer und wie vollständig der Stammbaum ist, und das Zeitband bleibt beim Scrollen sichtbar",
  94: "Die Anleitungsvideos laufen in deiner Sprache: in der App auf Deutsch, Englisch, Spanisch, Französisch und Portugiesisch, auf der deutschen Website auf Deutsch",
  96: "Ein Stiefkind sagt, seit wann: „durch Heirat 1925, damals schon 47 J.“, und wer in der neuen Familie aufgewachsen ist, lässt sich beim Bearbeiten mit einem Klick so eintragen",
  97: "Alle Seiten sehen gleich aus und bewegen sich gleich: Löschen liegt immer im Menü „…“, Fächer und Ahnentafel stellen ihre Generationen unter „Ansicht“ ein, Quellen lassen sich filtern wie Personen, die Einstellungen sind ruhiger, statt Grün hebt ein ruhiges Graphit hervor, und wer eine Zahl anklickt oder eine Liste filtert, sieht, wohin die Einträge gehen",
  98: "Ein Tippen auf eine Person lässt auf Handy und Tablet keine Vorschau mehr aufblitzen",
  99: "Die Suche des Browsers (Strg/Cmd+F) findet in Personen, Familien, Orten, Quellen und Medien jeden Eintrag, auch in großen Stammbäumen, die Kinder einer Familie lassen sich per Ziehen ordnen, und Bilder lassen sich in die Medien einfügen",
  100: "„Weiter, wo du warst“ zeigt nur Profile, die du dir wirklich angesehen hast, und sagt in einem neuen Projekt, was dort einmal stehen wird",
  104: "Vorfahren, die nur mit ihrem Jahrhundert bekannt sind, stehen als „19. Jh.“ statt mit einem erfundenen Jahr da, eine GEDCOM-Datei mit Bildern bringt Porträts mit, und Nummern aus einem Familienbuch stehen im Profil und lassen sich suchen",
  105: "Ein Bildausschnitt wird mit der Medienseite gespeichert und lässt sich mit Cmd/Strg+Z zurücknehmen. Die ersten Schritte beginnen mit irgendeiner Person aus der Familie, Fächer und Ahnentafel lassen sich ganz mit den Pfeiltasten durchgehen, und ein Link auf einen Fächer behält die gewählten Generationen",
  106: "Auf dem Profil einer Person sucht „Weitersuchen“ mit einem Klick bei genealogy.net, GEDBAS und FamilySearch, schon ausgefüllt, und ein Ort führt zu seinen Kirchenbüchern bei Matricula. Ein kleiner Globus zeigt, wo etwas an eine Website geht, und sagt beim Zeigen, was dorthin geht. Orte auf einem Profil und einer Familie führen jetzt zur Seite des Ortes",
  107: "Der Importbericht zählt Adoptionen nicht mehr als unbekannte Einträge",
  108: "Das Mausrad zoomt die Stammbäume auch auf dem Mac, und in den Einstellungen wählst du, ob Scrollen zoomt oder verschiebt",
  109: "Mögliche Duplikate in der Prüfung stehen nebeneinander und lassen sich zu einer Person zusammenführen",
  111: "Belege stehen dort, wo die Angabe steht: an den Eltern, an der Ehe, an jedem Ereignis, ohne Dialog. Am Ende des Profils siehst du, auf welchen Quellen eine Person beruht, und ob eine Quelle verlässlich ist, beantwortest du mit zwei einfachen Fragen",
  112: "Die Art einer Familie sagt nur, was bekannt ist: Ehe, eingetragene Partnerschaft, nicht verheiratet oder unbekannt",
  113: "Ein Kind aus einer anderen Beziehung trägst du direkt auf der Seite der Person ein, auch wenn der andere Elternteil unbekannt ist",
  114: "Nach einem Import nennt Urahn verständlich, welche Angaben der Datei es aufbewahrt, aber nicht anzeigt; Paten mit Namen, die Art eines Ereignisses und Anschriften übernimmt es selbst, und unter „Prüfung“ lassen sich die übrigen Angaben entfernen",
  116: "Gestalten: Namen passen in jeder Schrift in ihre Kästchen, drei neue Schriften, jede Gruppe bekommt eine eigene Farbe, und der Zeitstrahl zeigt Geschätztes blass und kann nach Stamm, Ort, Linie oder Namen färben",
};
