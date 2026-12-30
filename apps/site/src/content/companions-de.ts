import type { Glossary } from "./types";

/**
 * The words of the companions of the lexicon, German. Examples come from
 * the demo family Lindner (`packages/core/src/demo/demo.ts`); where an
 * example is made up, its caption says so.
 */
export const companionsDe: Pick<Glossary, "companions" | "kit" | "widgets"> = {
  companions: {
    adoption: {
      alt: "Wilhelmine Krause ist die leibliche Mutter von Anna Martha Krause. Carl August und Clara Therese Lindner sind ihre Adoptiveltern, die Linie zu ihnen ist gestrichelt.",
      caption:
        "Anna Martha hat zwei Elternpaare: ihre leibliche Mutter, laut Adoptionsakte eine Dienstmagd, und die Lindners, die sie 1861 annahmen.",
      labels: { birth: "leibliche Mutter" },
    },
    adressbuch: {
      caption:
        "So könnten Carl August Lindner 1852 im Adressbuch von Dresden und Paul Wolf 1912 in dem von Breslau stehen. Beruf und Wohnung stammen aus der Beispielfamilie, die Abkürzungen sind die üblichen.",
      text: "[[Lindner, Carl Aug.|Erst der Familienname, dann der Vorname, oft abgekürzt: Carl August Lindner.]], [[Kaufm.|Kaufmann]], [[Pirn. Vorst.|Pirnaische Vorstadt, ein Stadtteil von Dresden. Meist stehen dort Straße, Hausnummer und Stockwerk.]]\n[[Wolf, Paul|Paul Wolf aus Breslau]], [[Zugschaffn.|Zugschaffner, bei der Reichsbahn]], [[Matthiasstr. 41|Matthiasstraße 41, seine Wohnung]]",
      title: "Zwei Einträge lesen",
    },
    ahnenliste: {
      caption:
        "Die Lücken in den Nummern sind Vorfahren, die noch niemand gefunden hat. 838 und 839 verweisen auf 832 und 833. Es sind dieselben Menschen, weil 1785 zwei Enkel von Johann Christoph Lindner einander heirateten.",
      labels: { generation: "Generation" },
      title: "Die Ahnenliste von Sabine Wolf",
    },
    ahnentafel: {
      alt: "Sabine Wolfs Ahnentafel über vier Generationen. Links Sabine mit der 1, rechts davon ihre Eltern mit 2 und 3, die Großeltern mit 4 bis 7 und die Urgroßeltern mit 8 bis 15.",
      caption:
        "Die Ahnentafel von Sabine Wolf über vier Generationen. Hier ist jeder Platz besetzt, ab der fünften Generation kennt die Familie nur noch die Linie Lindner.",
    },
    aufgebot: {
      caption:
        "Johann Gottlieb Lindner und Maria Rosina Richter heirateten am Dienstag, dem 17. Mai 1785. Wurden sie an den drei Sonntagen direkt davor aufgeboten, war das am 1., 8. und 15. Mai.",
      labels: { wedding: "Trauung" },
      title: "Das Aufgebot vor der Trauung 1785",
    },
    beleg: {
      caption:
        "Der Beleg für die Taufe von Johann Gottlieb Lindner. Mit diesen vier Angaben findet jeder den Eintrag wieder.",
      items: [
        "Kirchenbuch Lindenthal, Taufen 1720–1790 | Quelle",
        "Pfarrarchiv Lindenthal | Archiv",
        "KB 3 | Signatur",
        "S. 112, Nr. 9 | Fundstelle",
      ],
      title: "Woraus ein Beleg besteht",
    },
    cousinOnceRemoved: {
      alt: "Von den Großeltern führen zwei Linien hinab. Links Elternteil, du und dein Kind, rechts Onkel oder Tante, dein Cousin und dessen Kind. Eine gestrichelte Linie von dir zum Kind des Cousins heißt Neffe 2. Grades.",
      caption:
        "Eine Generation Abstand macht aus dem Cousin einen Neffen oder Onkel 2. Grades. Für dein Kind ist dein Cousin ein Onkel 2. Grades.",
      labels: {
        child: "Dein Kind",
        cousin: "Cousin, Cousine",
        cousinChild: "Kind des Cousins",
        grandparents: "Großeltern",
        parent: "Elternteil",
        tie: "Neffe 2. Grades",
        uncle: "Onkel, Tante",
        you: "Du",
      },
    },
    descendants: {
      alt: "Ein Baum aus Punkten mit den Nachkommen von Johann Christoph Lindner über elf Generationen, von ihm oben bis zu Johanna und Felix Engelhardt unten.",
      caption: "",
      choices: ["Nachfahrentafel", "Stammtafel", "Mannesstamm"],
      notes: [
        "Alle bekannten Nachkommen über elf Generationen, auch die Kinder der Töchter. Johann Gottlieb und Maria Rosina sind Cousins, ihr Sohn August Wilhelm stammt zweimal von Johann Christoph ab. Gestrichelt ist Anna Martha, die angenommene Tochter.",
        "Nur über die Söhne, also alle, die den Namen Lindner trugen. Die Tafel endet mit Walter, gefallen 1916, seiner Schwester Elsa und Paul Richard, von dessen Kindern die Familie nichts weiß. Elsas Kinder und Enkel fehlen hier, obwohl sie genauso von den Lindner abstammen.",
        "Von Walter Lindner Vater für Vater zurück bis Johann Christoph, sieben Männer von 1702 bis 1916. Denselben Weg nahm das Y-Chromosom. Ihre Mütter kommen darin nicht vor, obwohl jeder der sieben von seiner Mutter genauso viel hat wie vom Vater.",
      ],
      title: "Die Nachkommen von Johann Christoph Lindner",
    },
    dnaTest: {
      alt: "Drei Generationen Vorfahren als Punkte. Je nach Wahl sind die Linie der Väter, die Linie der Mütter oder alle Vorfahren hervorgehoben.",
      caption: "",
      choices: ["Y-DNA", "mtDNA", "Autosomale DNA"],
      labels: { eighth: "je ⅛", half: "je ½", quarter: "je ¼", you: "Du" },
      notes: [
        "Y-DNA hat nur ein Mann. Er hat sie von seinem Vater, der von seinem, immer auf derselben Linie.",
        "Mitochondriale DNA bekommt jedes Kind von der Mutter, die sie von ihrer Mutter hat. Auch sie folgt einer einzigen Linie.",
        "Autosomale DNA kommt von allen Vorfahren: von jedem Elternteil die Hälfte, von jedem Großelternteil im Mittel ein Viertel, von jedem Urgroßelternteil ein Achtel.",
      ],
      title: "Welche DNA von wem kommt",
    },
    fanClub: {
      alt: "Johann Gottlieb Lindner, geboren 1758, in der Mitte. Im inneren Ring seine Eltern, im mittleren seine Paten Carl Friedrich und Anna Dorothea Lindner, im äußeren die Nachbarn Georg Heinrich Richter und Johann Samuel Krause.",
      caption:
        "Der Müller von gegenüber war 1758 Zeuge bei Johann Gottliebs Taufe und 1785 der Brautvater bei seiner Hochzeit, sein Pate Carl Friedrich war Trauzeuge. Von Johann Samuel Krause, dem zweiten Trauzeugen, kennt das Kirchenbuch nur den Namen.",
      labels: {
        family: "Familie",
        father: "Vater",
        godfather: "Onkel und Pate",
        godmother: "Tante und Patin",
        godparents: "Paten",
        krause: "Johann Krause",
        miller: "Müller gegenüber",
        mother: "Mutter",
        neighbor: "Nachbar",
        neighbors: "Nachbarn",
      },
    },
    februar1700: {
      caption:
        "Auf Sonntag, den 18. Februar, folgte Montag, der 1. März. Elf Tage fielen aus, weil 1700 im julianischen Kalender ein Schaltjahr war und im gregorianischen nicht.",
      labels: { gone: "Ausgefallen:", march: "März", next: "Folgetag" },
      title: "Februar 1700 in den evangelischen Gebieten",
    },
    gedcom: {
      caption:
        "So schreibt ein Programm die Taufe von Johann Gottlieb Lindner in eine GEDCOM-Datei. Kennungen wie @I9@ vergibt jedes Programm selbst.",
      text: "[[0|Die Ebene. 0 beginnt einen Datensatz, 1 gehört zu ihm, 2 zur Zeile darüber.]] [[@I9@|Die Kennung der Person. Andere Datensätze verweisen mit ihr auf sie.]] [[INDI|individual, eine Person]]\n1 [[NAME|Der Name. Den Familiennamen setzt GEDCOM zwischen Schrägstriche.]] Johann Gottlieb /Lindner/\n1 [[SEX|Das Geschlecht, M für männlich]] M\n1 [[BIRT|birth, die Geburt]]\n2 [[DATE|Das Datum, mit englischen Monatskürzeln]] 12 MAR 1758\n2 [[PLAC|place, der Ort, vom Dorf bis zum Land]] Lindenthal, Amt Lindenthal, Sachsen, Deutschland\n1 [[BAPM|baptism, die Taufe]]\n2 DATE 14 MAR 1758\n2 [[SOUR|source, der Verweis auf die Quelle]] @S1@\n3 [[PAGE|Die Fundstelle in der Quelle]] S. 112, Nr. 9\n1 [[FAMC|family child, die Familie, in der er Kind ist]] @F3@\n1 [[FAMS|family spouse, die Familie, in der er Ehemann ist]] @F5@",
      title: "Johann Gottlieb Lindner in einer GEDCOM-Datei",
    },
    gedzip: {
      caption:
        "Die GEDCOM-Datei heißt immer gedcom.ged und nennt jedes Bild mit seinem Pfad im Archiv. Ordner und Dateinamen darunter wählt das Programm.",
      items: [
        "familie-lindner.gdz | das Archiv, eine einzige Datei",
        "  gedcom.ged | der Stammbaum in GEDCOM 7",
        "  media/",
        "    taufe-1758.jpg",
        "    feldpostbrief-1916.jpg",
        "    elsa-lindner.jpg",
      ],
      title: "Was in einer GEDZIP-Datei steckt",
    },
    geburtsname: {
      alt: "Drei Balken nacheinander: Renate Brandt von 1938 bis 1962, Renate Wolf bis 1975, seitdem Renate Peschel.",
      caption:
        "Renate hieß nacheinander Brandt, Wolf und Peschel. Ihr Geburtsname Brandt steht in jeder späteren Urkunde nach „geb.“.",
    },
    grossonkel: {
      alt: "Friedrich Wilhelm Brandt und Elsa Marie Lindner mit ihren Kindern Hans und Gertrud. Unter Hans folgen Renate und Sabine. Eine gestrichelte Linie verbindet Gertrud mit Sabine.",
      caption:
        "Gertrud Elsa Brandt ist Sabines Großtante und zugleich ihre Taufpatin.",
      labels: { ge: "1911–1999", tie: "Taufpatin" },
    },
    halbgeschwister: {
      alt: "Carl August Lindner zwischen seinen beiden Ehefrauen Louise Bertha Franke und Clara Therese Neumann. Darunter Hermann Otto aus der ersten und Paul Richard aus der zweiten Ehe.",
      caption:
        "Louise Bertha starb 1851 am Kindbettfieber, Hermann Otto war vier. Carl August heiratete wieder, 1856 kam Paul Richard zur Welt. Die beiden haben denselben Vater und verschiedene Mütter.",
      labels: { tie: "Halbbrüder" },
    },
    kirchenbuch: {
      caption:
        "Die Abschriften stammen aus der Beispielfamilie. Gesetzt sind sie in der Schrift Wiegel Kurrent, eine Hand des 18. Jahrhunderts schreibt unruhiger.",
      items: [
        "Taufen, S. 112, Nr. 9, 14. März 1758 | d. 14. Martii ist Meister Johann Gottfried Lindners, Schmidts allhier, und Christianen Sophien geb. Bergerin Söhnlein getaufft worden, so den 12. huj. gebohren. Nahmens Johann Gottlieb. Pathen: Carl Friedrich Lindner, des Kindes Vaters Bruder; Anna Dorothea Richterin.",
        "Bestattungen, S. 58, 3. Mai 1768 | Mstr. Johann Christoph Lindner, alt 66 Jahr.",
        "Trauungen, S. 201, Nr. 3, 17. Mai 1785 | Der Junggeselle Johann Gottlieb Lindner mit Jungfer Maria Rosina Richterin; sind Geschwisterkinder, mit hoher Dispensation copuliret.",
      ],
      title: "Drei Einträge aus dem Kirchenbuch Lindenthal",
    },
    latein: {
      caption:
        "So hätte ein katholischer Pfarrer die Taufe von Johann Gottlieb Lindner eingetragen. In Lindenthal schrieb der Pfarrer deutsch, sein Eintrag steht unter „Taufe“.",
      text: "[[Die 14. Martii 1758|Am 14. März 1758. Der Monat steht im Genitiv: Martii, Aprilis, Maii.]] [[baptizatus est|wurde getauft]] [[Joannes Gottlieb|Johann Gottlieb. Vornamen wurden latinisiert, wo es ging.]], [[filius legitimus|ehelicher Sohn]] [[Joannis Godofredi Lindner|des Johann Gottfried Lindner]], [[fabri ferrarii|des Schmieds]], et [[Christianae Sophiae natae Berger|und der Christiana Sophia, geborene Berger]], [[conjugum|der Eheleute]]. [[Natus est 12. huius|geboren am 12. dieses Monats]]. [[Patrini|die Paten]]: [[Carolus Fridericus Lindner|Carl Friedrich Lindner]] et Anna Dorothea Richter.",
      title: "Eine Taufe auf Latein",
    },
    lookalikes: {
      caption:
        "Einzeln sind sie kaum zu unterscheiden, im Wort hilft der Zusammenhang. Über das u setzten viele Schreiber einen Bogen, damit es nicht wie ein n aussieht. Das ſ ist das lange s.",
      items: ["e n u", "a o", "h ſ f"],
      title: "Buchstaben, die sich ähneln",
    },
    mannesstamm: {
      alt: "Sieben Lebenslinien auf einer Zeitachse von 1700 bis 1920:",
      caption:
        "Sieben Lindner, Vater für Vater, vom Dorfschmied in Lindenthal bis zum Schriftsetzer in Dresden. Walter fiel 1916, Kinder von ihm kennt die Familie nicht.",
      labels: {
        aw: "Gutsbesitzer",
        ca: "Kaufmann",
        ho: "Buchdrucker",
        jc: "Huf- und Waffenschmied",
        jg: "Schmiedemeister",
        jgl: "Schmied und Kirchvater",
        wh: "Schriftsetzer",
      },
    },
    mutterlinie: {
      alt: "Vier Lebenslinien auf einer Zeitachse von 1700 bis heute, davor eine gestrichelte Linie ohne Namen:",
      caption:
        "Vier Frauen, Mutter für Mutter. Vor Hedwig Lorenz verliert sich die Spur, während der Mannesstamm der Lindner in derselben Familie bis 1702 zurückreicht. Mütter gab es vor ihr natürlich genauso, nur sind ihre Namen nicht überliefert.",
      labels: {
        hl: "Urgroßmutter",
        iw: "Großmutter",
        rb: "Mutter",
        sw: "Ausgangsperson",
      },
    },
    ortsfamilienbuch: {
      caption:
        "Die Nummern sind ausgedacht, die Daten stammen aus der Beispielfamilie. Über die Verweise kommst du von Familie zu Familie, Generation für Generation.",
      items: [
        "[101] Lindner, Johann Christoph, Huf- und Waffenschmied, * um 1702, † vor 3.5.1768, □ 3.5.1768. ⚭ I 20.1.1728 Anna Rosina Vogel, * err. 1706, † 1740/42. Kinder: Johann Gottfried * 14.2.1730 → [102], Anna Dorothea * 3.9.1733 → [103]. ⚭ II um 1742 Maria Elisabeth Kühn, * 12.4.1715, † 2.11.1790. Kind: Carl Friedrich * 28.6.1744.",
        "[102] Lindner, Johann Gottfried, Schmiedemeister, * 14.2.1730, ~ 16.2.1730, † 9.1.1801, Eltern → [101]. ⚭ 8.11.1756 Christiana Sophia Berger, * um 1735, † 17.10.1795. Kinder: Johann Gottlieb * 12.3.1758 → [104], Johanna Christiana * 5.5.1761, † 19.1.1763 an den Blattern.",
        "[103] Richter, Georg Heinrich, Müller, * 1728, † nach 1788. ⚭ 1755 Anna Dorothea Lindner, Eltern → [101]. Kind: Maria Rosina * 22.11.1760, ~ 24.11.1760 → [104].",
        "[104] Lindner, Johann Gottlieb, Schmied und Kirchvater, * 12.3.1758, ~ 14.3.1758, † 30.8.1825, Eltern → [102]. ⚭ 17.5.1785 Maria Rosina Richter, * 22.11.1760, † 4.4.1831, Eltern → [103]. Kinder: August Wilhelm * 7.7.1788, Friederike Wilhelmine * 2.2.1791.",
      ],
      labels: {
        legend:
          "* geboren, ~ getauft, ⚭ verheiratet, † gestorben, □ begraben. Die Zahl in eckigen Klammern ist die Nummer der Familie.",
      },
      title: "Die Lindner, wie ein Ortsfamilienbuch sie führen würde",
    },
    passagierliste: {
      alt: "Zeitachse von 1820 bis 1940. Die erhaltenen Hamburger Passagierlisten reichen von 1850 bis 1934, Emilies Abfahrt 1848 liegt davor. Die Ankunftslisten von New York reichen bis 1820 zurück.",
      caption:
        "Emilie Auguste Lindner fuhr 1848 ab Hamburg, zwei Jahre bevor die erhaltenen Hamburger Listen beginnen. Ihre Spur findet sich 1850 im Zensus von New York.",
      labels: {
        emilie: "Emilie, 1848",
        hamburg: "Hamburger Listen",
        newYork: "Ankunftslisten New York",
      },
    },
    pate: {
      caption:
        "Von neun Paten in der Beispielfamilie sind acht Verwandte. Die neunte ist eine Freundin der Mutter.",
      items: [
        "1758 | Johann Gottlieb Lindner | Carl Friedrich Lindner (Onkel), Anna Dorothea Richter (Tante)",
        "1760 | Maria Rosina Richter | Christiana Sophia Lindner (Frau ihres Onkels)",
        "1788 | August Wilhelm Lindner | Carl Friedrich Lindner (Großonkel), Johann Gottfried Lindner (Großvater)",
        "1818 | Carl August Lindner | Friederike Wilhelmine Lindner (Tante)",
        "1965 | Sabine Wolf | Gertrud Elsa Brandt (Großtante)",
        "1995 | Felix Engelhardt | Stefan Peschel (Onkel), Katrin Albrecht (Freundin der Mutter)",
      ],
      labels: { child: "Täufling", godparents: "Paten", year: "Jahr" },
      title: "Paten in der Beispielfamilie",
    },
    patronym: {
      caption:
        "Ein ausgedachtes Beispiel: In vier Generationen trägt jeder Mann einen anderen Familiennamen als sein Vater, der Urenkel heißt wieder wie der Urgroßvater. Die Töchter bekamen eigene Namen, die Tochter von Jan hieß in Dänemark Jansdatter, in Schweden Jansdotter.",
      items: [
        "Jan | Hansen | Sohn von Hans",
        "Peter | Jansen | Sohn von Jan",
        "Hans | Petersen | Sohn von Peter",
        "Jan | Hansen | Sohn von Hans",
      ],
      title: "Ein Familienname für jede Generation",
    },
    primaerquelle: {
      alt: "Ein Feld mit vier Teilen: oben Original und Abschrift, links aus erster Hand und vom Hörensagen. Die gewählte Quelle steht als Punkt in ihrem Teil.",
      caption: "",
      choices: ["Taufeintrag 1758", "Bestattung 1768", "Passagierliste 1848"],
      labels: {
        copy: "Abschrift",
        firsthand: "aus erster Hand",
        heard: "vom Hörensagen",
        original: "Original",
      },
      notes: [
        "Der Pfarrer taufte Johann Gottlieb selbst und trug es ein. Der Eintrag ist ein Original, die Taufe kannte er aus erster Hand.",
        "Der Bestattungseintrag ist ein Original. Das Alter von 66 Jahren hat der Pfarrer aber von den Angehörigen gehört, und aus ihm ist das Geburtsjahr um 1702 errechnet.",
        "Die Liste liegt in der Beispielfamilie als Abschrift vor. Name und Alter darin hat Emilie selbst angegeben, also aus erster Hand.",
      ],
      title: "Zwei Fragen an drei Quellen",
    },
    proband: {
      alt: "Vier Generationen der Familien Brandt und Wolf. Je nach Wahl hat Sabine, Renate oder Hans die Nummer 1, und die Nummern der Vorfahren ändern sich mit.",
      caption: "",
      choices: ["Sabine", "Renate", "Hans"],
      notes: [
        "Sabine hat die 1. Ihre Mutter Renate hat die 3, deren Vater Hans die 6, dessen Mutter Elsa die 13.",
        "Ist Renate die Startperson, hat sie die 1 und ihr Vater Hans die 2. Sabine hat keine Nummer, denn sie ist keine Vorfahrin von Renate.",
        "Ist Hans die Startperson, stehen nur noch seine Eltern in seiner Ahnentafel, mit der 2 und der 3.",
      ],
      title: "Wer die 1 hat",
    },
    proofStandard: {
      caption:
        "Bewiesen ist das Geburtsjahr damit nicht. Jeder kann aber nachvollziehen, woher es kommt und wie sicher es ist.",
      items: [
        "Gründlich suchen | Im Taufbuch von Lindenthal kommt der Name Lindner vor 1720 nicht vor, eine Taufe von Johann Christoph steht dort nicht.",
        "Belegen | Der Bestattungseintrag vom 3. Mai 1768 nennt ihn „alt 66 Jahr“, belegt mit Seite 58.",
        "Prüfen | Der Eintrag ist ein Original, das Alter hat der Pfarrer aber nur gehört.",
        "Widersprüche auflösen | Keine andere Quelle nennt ein Geburtsjahr. Gäbe es eine, blieben beide stehen, bis sich eine erklären lässt.",
        "Begründen | Eine Notiz an der Person sagt, wie das Jahr errechnet ist: um 1702, aus der Altersangabe bei der Bestattung.",
      ],
      title:
        "Die fünf Teile am Beispiel: Wann wurde Johann Christoph Lindner geboren?",
    },
    quelle: {
      alt: "Acht Balken auf einer Zeitachse von 1700 bis 1930, für jede Quelle der Beispielfamilie die Jahre, die sie abdeckt.",
      caption:
        "Jede Quelle deckt nur ihre Jahre ab. Für das 18. Jahrhundert gibt es in der Beispielfamilie nur die Kirchenbücher, ab 1876 das Standesamt.",
      labels: {
        baptisms: "KB Taufen",
        bible: "Familienbibel",
        breslau: "Standesamt Breslau III",
        burials: "KB Bestattungen",
        dresden: "Standesamt Dresden I",
        letter: "Feldpostbrief",
        marriages: "KB Trauungen",
        ship: "Passagierliste",
      },
      title: "Die Quellen der Beispielfamilie",
    },
    rufname: {
      caption:
        "Unterstrichen ist der Name, mit dem die Familie sie rief, so wie es Urkunden des 20. Jahrhunderts oft zeigen.",
      title: "Rufnamen in der Beispielfamilie",
    },
    schwaegerschaft: {
      alt: "Hans Brandt und Ilse Winkler mit ihren Kindern Renate und Klaus. Klaus lebt mit Michael Sommer in einer Lebenspartnerschaft. Unter Renate steht Sabine.",
      caption:
        "Klaus ist mit Renate und Sabine verwandt. Sein Lebenspartner Michael Sommer ist mit beiden verschwägert, für Lebenspartner gilt das nach § 11 LPartG genauso wie für Ehepartner.",
      labels: { inLaw: "verschwägert", related: "verwandt" },
    },
    seitenlinie: {
      alt: "Vier Generationen um Sabine Wolf. Je nach Wahl sind ihre Vorfahren oder ihre Verwandten in der Seitenlinie hervorgehoben.",
      caption: "",
      choices: ["Gerade Linie", "Seitenlinie"],
      notes: [
        "In gerader Linie stehen Sabine, ihre Mutter, ihre Großeltern und Urgroßeltern. Jede stammt vom anderen ab.",
        "In der Seitenlinie stehen ihre Großtante Gertrud, ihr Onkel Klaus und ihr Halbbruder Stefan. Sie haben Vorfahren mit Sabine gemeinsam.",
      ],
      title: "Gerade Linie und Seitenlinie von Sabine",
    },
    stiefeltern: {
      alt: "Renate Brandt zwischen ihren beiden Ehemännern Dieter Wolf und Jürgen Peschel. Darunter Sabine aus der ersten und Stefan aus der zweiten Ehe. Eine gestrichelte Linie verbindet Jürgen mit Sabine.",
      caption:
        "Jürgen Peschel heiratete Sabines Mutter, als Sabine zehn war. In den Notizen der Beispielfamilie steht, dass sie ihn bis heute ihren Vater nennt.",
      labels: { tie: "Stiefvater" },
    },
    taufe: {
      caption:
        "Der Eintrag nennt die Taufe und nebenbei die Geburt. Beide Daten gehören als eigene Ereignisse in den Stammbaum.",
      text: "[[d. 14. Martii|den 14. März; den Monat schrieb der Pfarrer lateinisch]] ist [[Meister|Handwerksmeister]] Johann Gottfried Lindners, [[Schmidts allhier|des Schmieds hier im Ort]], und [[Christianen Sophien geb. Bergerin|Christiana Sophia, geborene Berger. An Familiennamen von Frauen hängte man oft ein -in.]] [[Söhnlein|Sohn]] getaufft worden, [[so den 12. huj. gebohren|der am 12. dieses Monats geboren ist, zwei Tage vor der Taufe. huj. steht für lateinisch huius.]]. Nahmens Johann Gottlieb. [[Pathen|Paten]]: Carl Friedrich Lindner, [[des Kindes Vaters Bruder|der Bruder des Vaters]]; Anna Dorothea Richterin.",
      title: "Ein Taufeintrag von 1758",
    },
    toterPunkt: {
      alt: "Vierzehn Vorfahren von Sabine Wolf, deren Eltern niemand kennt, nach Geburtsjahr von 1702 bis 1886.",
      caption:
        "An jedem dieser vierzehn Vorfahren endet eine Linie von Sabine. Bei Martha Seidel gibt es einen Hinweis: Laut Gerda kam sie aus einem Dorf bei Oels, dort hat noch niemand gesucht.",
      labels: { open: "Hinweis: Oels" },
    },
    transkription: {
      caption:
        "Der Brief steht so in der Beispielfamilie. Gesetzt ist er in der Schrift Wiegel Kurrent, die Abschrift behält jedes Wort.",
      items: [
        "Feldpostbrief an Ida Lindner, Blatt 1 | Liebe Frau Lindner, schweren Herzens muss ich Ihnen schreiben, dass Ihr Walter am Morgen des 9. März vor Vaux gefallen ist. Er hat nicht gelitten. Wir haben ihn hinter der Linie begraben. Seine Uhr und das Bild von Elsa schicke ich Ihnen mit. Ihr ergebener Alfred Kunze",
      ],
      title: "Der Brief von Alfred Kunze, März 1916",
    },
    trauzeuge: {
      alt: "Johann Gottlieb Lindner und Maria Rosina Richter oben, darunter die drei Beteiligten der Trauung: Carl Friedrich Lindner, Georg Heinrich Richter und Johann Samuel Krause.",
      caption:
        "Von Johann Samuel Krause steht nur der Name im Kirchenbuch. In Urahn ist er trotzdem Beteiligter der Heirat, ohne eigene Person im Stammbaum.",
      labels: {
        bride: "Braut",
        cf: "Trauzeuge",
        gh: "Brautvater",
        groom: "Bräutigam",
        krause: "Nachbar, nur Name",
      },
      title: "Die Trauung vom 17. Mai 1785",
    },
    volkszaehlung: {
      alt: "Die Volkszählungen der USA alle zehn Jahre von 1790 bis 1960. Bis 1840 nennen sie nur den Haushaltsvorstand, die von 1890 ist verloren, die von 1960 noch gesperrt.",
      caption:
        "Seit 1850 nennt der Zensus der USA jeden Menschen im Haushalt mit Namen, und in diesem ersten steht Emilie Auguste Lindner. Freigegeben wird eine Zählung nach 72 Jahren.",
      labels: {
        closed: "1960 gesperrt",
        emilie: "Emilie, 1850",
        heads: "nur Vorstände",
        lost: "1890 verbrannt",
      },
    },
  },
  kit: {
    hint: "Tippe auf ein unterstrichenes Wort, dann steht hier, was es heißt.",
    kurrent: ["In Kurrent", "Abgeschrieben"],
    years: {
      about: "um",
      after: "nach",
      before: "vor",
      calculated: "err.",
      estimated: "geschätzt",
    },
  },
  widgets: {
    dates: {
      alt: "Zeitachse mit einem Balken vom {from} bis zum {to}.",
      day: "Urahn ordnet es am {from} ein.",
      form: {
        chips: [
          { label: "um 1702", values: { date: "um 1702" } },
          { label: "vor 3. Mai 1768", values: { date: "vor 3. Mai 1768" } },
          {
            label: "zwischen 1740 und 1742",
            values: { date: "zwischen 1740 und 1742" },
          },
          { label: "errechnet 1706", values: { date: "errechnet 1706" } },
          { label: "nach 1788", values: { date: "nach 1788" } },
        ],
        chipsLabel: "Daten aus der Beispielfamilie",
        fields: { date: "Datum, wie es in der Quelle steht" },
        title: "Ein ungefähres Datum eintragen",
      },
      gedcom: "In GEDCOM: {gedcom}",
      invalid:
        "Das kann dieses Feld nicht lesen. Versuch etwa „um 1702“, „vor 3. Mai 1768“ oder „zwischen 1740 und 1742“.",
      kinds: {
        about: "Ein ungefähres Jahr. Urahn sortiert es in dieses Jahr ein.",
        after:
          "Nach einem Datum. Wie lange danach, ist offen, Urahn rechnet mit bis zu 25 Jahren.",
        before:
          "Vor einem Datum. Wie lange vorher, ist offen, Urahn rechnet mit bis zu 25 Jahren.",
        between: "Irgendwann zwischen zwei Daten.",
        calculated: "Ein errechnetes Datum, etwa aus einer Altersangabe.",
        estimated: "Ein geschätztes Datum, das keine Quelle nennt.",
        exact: "Ein genaues Datum.",
        period: "Ein Zeitraum, etwa für einen Wohnort.",
      },
      range: "Urahn ordnet es zwischen dem {from} und dem {to} ein.",
    },
    doubling: {
      alt: "{count} Punkte, einer für jeden Vorfahren dieser Generation.",
      form: {
        fields: { generations: "Generationen zurück" },
        title: "Wie viele Vorfahren?",
      },
      more: "Das sind mehr, als heute Menschen leben. Dieselben Vorfahren stehen also auf vielen Plätzen, das ist der Ahnenschwund.",
      result:
        "Vor {generations} Generationen, etwa um {year}, hat jeder Mensch rechnerisch {count} Vorfahren.",
      resultOne:
        "Vor einer Generation, etwa um {year}, hat jeder Mensch rechnerisch {count} Vorfahren.",
      total: "Alle Generationen bis dorthin zusammen haben {total} Plätze.",
    },
    kekule: {
      demo: "In Sabines Ahnentafel steht hier {name}.",
      form: {
        chips: [
          { label: "6 · Hans Brandt", values: { number: "6" } },
          { label: "27 · Ida Marie Hoffmann", values: { number: "27" } },
          { label: "104 · August Wilhelm Lindner", values: { number: "104" } },
          {
            label: "838 · Johann Christoph Lindner",
            values: { number: "838" },
          },
        ],
        chipsLabel: "Nummern aus Sabines Ahnentafel",
        fields: { number: "Kekulé-Nummer" },
        title: "Nummer nachschlagen",
      },
      tree: {
        father: "Vater",
        mother: "Mutter",
        person: "Ausgangsperson",
        skipped: "… {count} Generationen …",
      },
      treeAlt:
        "Ein Baum von Nummer 1 hinauf zu Nummer {n}, Generation für Generation, mit den Namen aus Sabines Ahnentafel, wo sie bekannt sind.",
      twice: "Dieselbe Person steht auch unter {numbers}.",
    },
    kinship: {
      alt: "Zwei Linien führen von den gemeinsamen Vorfahren hinab. Generationen bis zu dir: {up}, bis zur anderen Person: {down}. Für dich ist sie: {term}.",
      collateral:
        "In der Seitenlinie verwandt, im {degree}. Grad nach § 1589 BGB.",
      common: "gemeinsame Vorfahren",
      direct: "In gerader Linie verwandt, im {degree}. Grad nach § 1589 BGB.",
      form: {
        chips: [
          { label: "Cousine", values: { down: "2", sex: "F", up: "2" } },
          { label: "Großonkel", values: { down: "1", sex: "M", up: "3" } },
          {
            label: "Neffe 2. Grades",
            values: { down: "3", sex: "M", up: "2" },
          },
          { label: "Urgroßmutter", values: { down: "0", sex: "F", up: "3" } },
        ],
        chipsLabel: "Beispiele",
        fields: {
          down: "Von dort hinab",
          sex: "Die andere Person ist",
          up: "Von dir hinauf",
        },
        intro:
          "Zähl die Generationen von dir hinauf bis zu den Vorfahren, die ihr gemeinsam habt, und von dort hinab zur anderen Person.",
        options: { F: "eine Frau", M: "ein Mann" },
        title: "Verwandtschaft ausrechnen",
      },
      result: "{term}",
      self: "Mit 0 und 0 bist du es selbst.",
      you: "Du",
    },
    names: {
      different:
        "„{a}“ und „{b}“ haben verschiedene Codes. Nach dem Klang findet die Suche den einen nicht über den anderen.",
      form: {
        chips: [
          {
            label: "Lindner, Lindtner",
            values: { a: "Lindner", b: "Lindtner" },
          },
          { label: "Meier, Mayr", values: { a: "Meier", b: "Mayr" } },
          { label: "Krause, Kraus", values: { a: "Krause", b: "Kraus" } },
          {
            label: "Hoffmann, Hofmann",
            values: { a: "Hoffmann", b: "Hofmann" },
          },
          { label: "Brandt, Berndt", values: { a: "Brandt", b: "Berndt" } },
        ],
        chipsLabel: "Beispiele",
        fields: { a: "Ein Name", b: "Ein anderer" },
        title: "Klingen zwei Namen gleich?",
      },
      how: "Das ist die Kölner Phonetik. Jeder Buchstabe bekommt eine Ziffer, gleiche Ziffern hintereinander zählen einmal, und die 0 der Vokale fällt weg, außer am Anfang.",
      same: "„{a}“ und „{b}“ haben denselben Code {code}. Wer nach dem einen sucht, findet auch den anderen.",
    },
    register: {
      archive:
        "Das {kind} von {year} ist älter als {years} Jahre und gehört deshalb ins Archiv.",
      early:
        "{year} gab es noch kein Standesamt, außer links des Rheins, wo es seit der französischen Zeit um 1798 Zivilstandsregister gibt. Such im Kirchenbuch.",
      form: {
        chips: [
          {
            label: "Geburt 1907, Kurt Wolf",
            values: { kind: "birth", year: "1907" },
          },
          {
            label: "Heirat 1962, Dieter und Renate",
            values: { kind: "marriage", year: "1962" },
          },
          {
            label: "Tod 1945, Friedrich Wilhelm Brandt",
            values: { kind: "death", year: "1945" },
          },
        ],
        chipsLabel: "Beispiele aus der Beispielfamilie",
        fields: { kind: "Eintrag", year: "Jahr" },
        options: { birth: "Geburt", death: "Sterbefall", marriage: "Heirat" },
        title: "Wo liegt das Register?",
      },
      invalid: "Gib ein Jahr ab 1500 ein, höchstens das laufende.",
      kinds: {
        birth: "Geburtenregister",
        death: "Sterberegister",
        marriage: "Eheregister",
      },
      office:
        "Das {kind} von {year} bleibt {years} Jahre beim Standesamt, bis {until}.",
      prussia:
        "1874 und 1875 gab es Standesämter nur in Preußen, im übrigen Reich erst ab 1876.",
      where:
        "Frag zuerst im Stadt- oder Kreisarchiv, das Standesamt weiß, wohin es seine Register gegeben hat. Für die früheren Ostgebiete sind es meist die polnischen Staatsarchive.",
      who: "Bis dahin bekommen Urkunden die Person selbst, ihr Ehepartner, ihre Vorfahren und Nachkommen, andere nur mit einem rechtlichen Interesse.",
    },
    school: {
      alt: "Zeitleiste der Schulschriften von 1890 bis 1960 mit einer Markierung beim Schuljahr {start}.",
      bands: [
        "Kurrent",
        "Sütterlin in Preußen",
        "Sütterlin",
        "Lateinische Schrift",
      ],
      form: {
        chips: [
          { label: "Kurt Wolf, 1907", values: { year: "1907" } },
          { label: "Gerda Pietsch, 1910", values: { year: "1910" } },
          { label: "Renate Brandt, 1938", values: { year: "1938" } },
        ],
        chipsLabel: "Aus der Beispielfamilie",
        fields: { year: "Geburtsjahr" },
        note: "Kurt Wolf und Gerda Pietsch wuchsen beide in Breslau auf, das zu Preußen gehörte. Er lernte noch Kurrent, sie schon Sütterlin.",
        title: "Welche Schrift lernte jemand in der Schule?",
      },
      invalid: "Gib ein Geburtsjahr zwischen 1850 und 2020 ein.",
      kurrent:
        "In der Schule lernte man die deutsche Kurrentschrift, die lateinische meist ein paar Jahre später dazu.",
      latin:
        "In der Schule lernte man die lateinische Schrift, die seit dem Schuljahr 1941/42 überall gilt.",
      start: "Geboren {year}, eingeschult um {start}.",
      suetterlin: "Seit 1935 lernten alle Kinder im Reich Sütterlin.",
      suetterlinPrussia:
        "In Preußen lernten Kinder ab 1915 Sütterlin, in anderen Ländern oft noch Kurrent.",
      switched:
        "Ab dem Schuljahr 1941/42 lernten alle die lateinische Schrift, dieser Jahrgang im {grade}. Schuljahr.",
    },
    sources: {
      abroad: {
        countries: [
          { from: 1792, name: "Frankreich" },
          { from: 1796, name: "Belgien" },
          { from: 1811, name: "den Niederlanden" },
          { from: 1837, name: "England und Wales" },
          { from: 1855, name: "Schottland" },
          { from: 1864, name: "Irland" },
          { from: 1866, name: "Italien" },
          { from: 1876, name: "der Schweiz" },
        ],
        none: "Auch im übrigen Europa führten nur die Kirchen Buch.",
        some: "Staatliche Register gab es schon in {list}.",
      },
      ahnenpass:
        "Die Behörden verlangten den Nachweis einer „arischen Abstammung“. Wer ihn nicht erbringen konnte, wurde ausgegrenzt und verfolgt. Aus diesen Jahren stammen die Ahnenpässe, die viele Familien noch haben.",
      census1939:
        "Die Volkszählung vom 17. Mai 1939 fragte nach jüdischen Großeltern. Die Karten der jüdischen Menschen liegen im Bundesarchiv, für viele sind sie eine der letzten Spuren.",
      calendar: {
        gregorian: "Gregorianisch, in ganz Deutschland seit 1700.",
        julian: "Julianisch, überall.",
        mixed:
          "In katholischen Gebieten gregorianisch, in evangelischen noch julianisch.",
      },
      census: {
        closed: "Die Zählung von {census} wird erst {open} freigegeben.",
        heads:
          "Die Zählung von {census} nennt nur den Haushaltsvorstand mit Namen.",
        lost: "Die Zählung von 1890 verbrannte 1921 fast ganz.",
        names: "Die Zählung von {census} nennt jeden im Haushalt mit Namen.",
      },
      church: {
        before: "Vor 1563 nur in wenigen Gemeinden erhalten.",
        most: "In fast jeder Gemeinde, mit Taufen, Trauungen und Beerdigungen.",
        some: "In vielen Gemeinden, doch manche Bücher verbrannten im Dreißigjährigen Krieg.",
      },
      civil: {
        all: "Im ganzen Reich seit 1876, mit Geburten, Ehen und Sterbefällen.",
        none: "Gab es noch nicht.",
        prussia: "In Preußen seit dem 1. Oktober 1874.",
        rhine: "Nur links des Rheins, seit der französischen Zeit.",
      },
      form: {
        chips: [
          {
            label: "1730, Johann Gottfried kommt zur Welt",
            values: { year: "1730" },
          },
          { label: "1848, Emilie wandert aus", values: { year: "1848" } },
          { label: "1907, Kurt Wolf kommt zur Welt", values: { year: "1907" } },
        ],
        chipsLabel: "Jahre aus der Beispielfamilie",
        fields: { year: "Jahr" },
        title: "Welche Quellen gibt es für ein Jahr?",
      },
      invalid: "Gib ein Jahr ab 1500 ein, höchstens das laufende.",
      names: {
        abroad: "Anderswo",
        ahnenpass: "NS-Zeit",
        census1939: "Volkszählung",
        calendar: "Kalender",
        census: "Zensus der USA",
        church: "Kirchenbuch",
        civil: "Standesamt",
        script: "Schrift",
        ships: "Auswanderung",
      },
      script: {
        kurrent:
          "Deutsch meist in Kurrent, katholische Einträge oft auf Latein.",
        latin: "Lateinische Schreibschrift, seit dem Schuljahr 1941/42.",
      },
      ships: {
        before:
          "Hamburger Passagierlisten sind erst ab 1850 erhalten. Such in den Ankunftslisten der USA.",
        hamburg:
          "Die Hamburger Passagierlisten von 1850 bis 1934 sind erhalten.",
      },
    },
    urahn: {
      and: "und",
      count:
        "In dieser Generation hat jeder Mensch {count} Plätze in der Ahnentafel.",
      demo: "Bei Sabine Wolf kennt die Beispielfamilie dort {names}.",
      form: {
        fields: { generations: "Generationen zurück" },
        title: "Wie viele Ur- braucht ein Vorfahr?",
      },
      none: "Bei Sabine Wolf kennt die Beispielfamilie dort niemanden.",
      short: "Kürzer geschrieben: {short}",
    },
  },
};
