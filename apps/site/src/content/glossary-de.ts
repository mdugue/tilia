import { companionsDe } from "./companions-de";
import { termPagesDe } from "./term-pages-de";
import type { Glossary } from "./types";

export const glossaryDe: Glossary = {
  ...companionsDe,
  calculators: {
    calendar: {
      before: "Vor dem 15. Oktober 1582 galt überall der julianische Kalender.",
      day: "Tag",
      fromGregorian: "Der {date} gregorianisch ist der {other} julianisch.",
      fromJulian: "Der {date} julianisch ist der {other} gregorianisch.",
      gap: "Die beiden Daten liegen {days} Tage auseinander, der Wochentag ist in beiden ein {weekday}.",
      given: "Das Datum ist",
      gregorian: "gregorianisch",
      invalid:
        "Diesen Tag gibt es in diesem Kalender nicht. Das Jahr muss zwischen 1000 und 2500 liegen.",
      julian: "julianisch",
      month: "Monat",
      title: "Datum umrechnen",
      year: "Jahr",
    },
    kekule: {
      facts:
        "Generation {generation}. Das Kind hat die {child}, die Eltern haben die {father} und die {mother}.",
      invalid: "Gib eine ganze Zahl ab 1 ein.",
      label: "Kekulé-Nummer",
      one: "Die 1 ist die Person, von der die Ahnentafel ausgeht.",
      order: "inward",
      result: "Nummer {n} ist {path} der Person mit der 1.",
      title: "Nummer nachschlagen",
      words: {
        father: "der Vater",
        fatherOf: "des Vaters",
        mother: "die Mutter",
        motherOf: "der Mutter",
      },
    },
    kurrent: {
      alphabet: "Das Alphabet in Kurrent",
      credit: "Die Schrift {font} stammt von Peter Wiegel.",
      label: "Name oder Wort",
      longS: "langes s",
      note: "Am Ende einer Silbe steht das runde s, sonst das lange. In zusammengesetzten Wörtern wie „Haustür“ kann es hier falsch stehen.",
      roundS: "rundes s",
      title: "Dein Name in Kurrent",
    },
  },
  description:
    "Was ist ein Proband, eine Kekulé-Nummer oder Ahnenschwund? Die Begriffe der Ahnenforschung und Genealogie von A bis Z, jeder in zwei, drei Sätzen erklärt.",
  figures: {
    ahnenschwund: {
      alt: "Eine Ahnentafel über vier Generationen. Die Plätze 8 und 12 sowie 9 und 13 sind hervorgehoben.",
      caption:
        "Sind die Eltern Cousins, stehen dieselben Urgroßeltern zweimal in der Tafel, unter 8 und 12 und unter 9 und 13.",
      labels: [],
    },
    centimorgan: {
      alt: "Balken mit dem mittleren Anteil gemeinsamer DNA: Eltern und Kind 3.485 cM, Geschwister 2.613, Großeltern 1.754, Cousins 866, Cousins 2. Grades 229, Cousins 3. Grades 73.",
      caption:
        "Mittelwerte aus dem Shared cM Project. Je entfernter zwei Menschen verwandt sind, desto stärker streuen die Werte.",
      labels: [
        "Eltern, Kind",
        "Geschwister",
        "Großeltern",
        "Cousin",
        "Cousin 2. Grades",
        "Cousin 3. Grades",
      ],
    },
    cousin2: {
      alt: "Von den Urgroßeltern führen zwei Linien hinab, über Großeltern und Eltern zu dir und über Großonkel oder Großtante und einen Cousin der Eltern zum Cousin 2. Grades.",
      caption: "Cousins 2. Grades haben dieselben Urgroßeltern.",
      labels: [
        "Urgroßeltern",
        "Großeltern",
        "Eltern",
        "Du",
        "Großonkel, Großtante",
        "Cousin der Eltern",
        "Cousin 2. Grades",
      ],
    },
    faecher: {
      alt: "Ein Fächer mit der Person in der Mitte und drei Ringen für Eltern, Großeltern und Urgroßeltern. Drei Plätze im äußeren Ring sind leer.",
      caption: "Leere Plätze zeigen sofort, wo noch Vorfahren fehlen.",
      labels: [],
    },
    forms: {
      alt: "Drei Schemata nebeneinander. Die Ahnentafel verzweigt sich von einer Person nach oben, die Nachfahrentafel von einem Paar nach unten zu allen Enkeln, die Stammtafel nur über die Söhne.",
      caption:
        "Die Ahnentafel führt nach oben, Nachfahren- und Stammtafel führen nach unten.",
      labels: ["Ahnentafel", "Nachfahrentafel", "Stammtafel"],
    },
    kekule: {
      alt: "Eine Ahnentafel über drei Generationen, unten die 1, darüber die Eltern 2 und 3, oben die Großeltern 4 bis 7.",
      caption:
        "Der Vater hat die doppelte Nummer seines Kindes, die Mutter eine mehr.",
      labels: [],
    },
  },
  labels: {
    also: "Auch:",
    explained: "Im Lexikon erklärt:",
    example: "Beispiel:",
    fact: "Gut zu wissen:",
    featured: "Sechs Begriffe in Bildern",
    inUrahn: "In Urahn:",
    letters: "Begriffe nach Anfangsbuchstaben",
    more: "Ausführlich:",
    see: "Siehe auch:",
    pages: "Ausführlich erklärt",
    entry: "Kurz erklärt im Lexikon:",
  },
  lead: "Die Fachwörter der Ahnenforschung kommen aus Kirchenbüchern, Standesämtern und dem Familienrecht, manche sind Latein. Jeder Begriff ist in zwei, drei Sätzen erklärt, viele mit einem Beispiel aus der erfundenen Familie Lindner, die in Urahn als Beispielfamilie dabei ist.",
  nav: "Lexikon",
  pages: termPagesDe,
  terms: {
    adoption: {
      also: "Annahme an Kindes statt",
      definition:
        "Was eine Adoption ist, muss hier niemand lernen. Sie steht im Lexikon, weil sie in alten Quellen leicht übersehen wird: Urkunden sprechen von „Annahme an Kindes statt“, und das Kind trägt danach meist den neuen Namen, sodass spätere Einträge nichts mehr von seiner Herkunft verraten. Für die Familiengeschichte zählen die Adoptiveltern, für die Abstammung und jeden DNA-Test die leiblichen. Ein Stammbaum sollte beide festhalten.",
      example:
        "Anna Martha Krause, geboren um 1860 in Dresden, wurde 1861 von Carl August und Clara Lindner angenommen. Ihre leibliche Mutter war laut Adoptionsakte die Dienstmagd Wilhelmine Krause.",
      inUrahn:
        "Ein Kind kann in Urahn zu zwei Familien gehören, bei jeder steht, ob es leiblich, adoptiert, in Pflege oder ein Stiefkind ist.",
      term: "Adoption",
    },
    adressbuch: {
      also: "Einwohnerbuch",
      definition:
        "Kirchenbuch und Standesamt halten Geburt, Heirat und Tod fest. Was in den Jahrzehnten dazwischen geschah, steht oft nur im Adressbuch. Es listet die Haushaltsvorstände einer Stadt mit Beruf und Wohnung, in vielen Städten jedes Jahr neu, Witwen meist mit „Wwe.“ unter dem Namen ihres Mannes. Wer mehrere Jahrgänge nebeneinanderlegt, sieht Umzüge, Berufswechsel und das Jahr, in dem jemand fehlt. Das ist oft der erste Hinweis auf einen Tod oder einen Wegzug und damit darauf, wo du als Nächstes suchen solltest.",
      fact: "Paris hatte schon 1691 ein Adressbuch, New York bekam sein erstes 1786. Viele historische Adressbücher sind heute digitalisiert und durchsuchbar.",
      term: "Adressbuch",
    },
    ahnenforschung: {
      also: "Genealogie, Familienforschung",
      definition:
        "Ahnenforschung ist die Suche nach den eigenen Vorfahren und ihren Lebensdaten. Das Fachwort ist Genealogie. Familienforschung meint oft dasselbe, schließt aber auch Geschwister, Nachkommen und das Leben der Menschen ein.",
      term: "Ahnenforschung",
    },
    ahnenliste: {
      also: "Vorfahrenliste",
      definition:
        "Eine Ahnenliste enthält dieselben Personen wie eine Ahnentafel, aber als Liste statt als Grafik. Sie ist nach den Kekulé-Nummern geordnet, Generation für Generation. Für viele Generationen ist sie übersichtlicher als eine Tafel, die mit jeder Generation doppelt so breit wird.",
      term: "Ahnenliste",
    },
    ahnenpass: {
      also: "Ariernachweis",
      definition:
        "Der Ahnenpass ist ein Heft aus der NS-Zeit und gehört zu ihren dunklen Seiten. Mit ihm wiesen Menschen ihre „arische Abstammung“ nach. Wer das nicht konnte, verlor Arbeit und Rechte und wurde verfolgt, viele wurden ermordet. In vielen Familien liegt trotzdem noch einer in der Schublade, und für die Forschung ist er wertvoll, weil Standes- und Pfarrämter die Vorfahren darin mit Daten und Orten beglaubigt haben. Seine Angaben sind abgeschrieben und gehören an den Urkunden geprüft.",
      term: "Ahnenpass",
    },
    ahnenschwund: {
      also: "Implex",
      definition:
        "Ahnenschwund heißt, dass dieselbe Person mehrmals unter deinen Vorfahren steht, weil Verwandte einander geheiratet haben. Rechnerisch hättest du zehn Generationen zurück 1024 Vorfahren, tatsächlich sind es weniger. Das Fachwort ist Implex.",
      example:
        "1785 heiraten Johann Gottlieb Lindner und Maria Rosina Richter, beide Enkel von Johann Christoph Lindner. In der Ahnentafel ihrer Nachkommen steht er deshalb zweimal.",
      inUrahn:
        "Fächer und Ahnentafel nennen bei jeder Person, wie oft sie vorkommt und unter welchen Nummern, und den Ahnenschwund in Prozent.",
      fact: "30 Generationen zurück, also etwa um das Jahr 1100, hättest du rechnerisch über eine Milliarde Vorfahren, mehr als damals Menschen lebten.",
      term: "Ahnenschwund",
    },
    ahnentafel: {
      also: "Ahnentafel nach Kekulé",
      definition:
        "Eine Ahnentafel zeigt die Vorfahren einer einzigen Person: Eltern, Großeltern, Urgroßeltern und weiter zurück. Jeder Platz hat eine feste Nummer nach Kekulé. Geschwister, Onkel und Tanten kommen darin nicht vor.",
      example:
        "In der Ahnentafel von Sabine Wolf hat sie selbst die 1, ihr Vater Dieter Wolf die 2 und ihre Mutter Renate Brandt die 3.",
      inUrahn:
        "„Ahnentafel“ ist eine der Ansichten des Stammbaums, für jede Person.",
      term: "Ahnentafel",
    },
    aufgebot: {
      also: "Eheaufgebot, Proklamation",
      definition:
        "Das Aufgebot ist die öffentliche Ankündigung einer Hochzeit, damit Hindernisse vorher bekannt werden. In der Kirche wurde es an drei Sonntagen vor der Trauung verkündet, oft in den Gemeinden von Braut und Bräutigam. Standesämter in Deutschland hängten es bis 1998 aus.",
      term: "Aufgebot",
    },
    beleg: {
      also: "Fundstelle, Quellenangabe, Zitat",
      definition:
        "Ein Beleg sagt, wo genau eine Angabe steht: in welcher Quelle, auf welcher Seite, unter welcher Nummer. Diese Stelle heißt Fundstelle. Ohne Beleg kann niemand eine Angabe nachprüfen, auch du selbst nicht nach ein paar Jahren.",
      example:
        "Die Taufe von Johann Gottlieb Lindner ist mit Seite und Nummer im Kirchenbuch Lindenthal belegt.",
      inUrahn:
        "Den Beleg trägst du an der Angabe selbst ein: am Namen, an den Eltern, an der Ehe oder am Ereignis. Jede Fundstelle gehört zu einer Quelle, auf Wunsch mit abgeschriebenem Eintrag.",
      term: "Beleg",
    },
    centimorgan: {
      also: "cM",
      definition:
        "Centimorgan (cM) ist die Einheit, in der DNA-Tests messen, wie viel Erbgut zwei Menschen gemeinsam haben. Je mehr Centimorgan, desto enger die Verwandtschaft. Eltern und Kind teilen rund 3.500 cM, Cousins 1. Grades im Mittel etwa 870 cM, mit großer Streuung.",
      fact: "Die Einheit heißt nach dem amerikanischen Genetiker Thomas Hunt Morgan, der 1933 den Nobelpreis bekam.",
      term: "Centimorgan",
    },
    cousin2: {
      also: "Großcousin, Großcousine, Cousine 2. Grades",
      definition:
        "Cousins 2. Grades haben dieselben Urgroßeltern, ihre Eltern sind Cousins. Nach §\u00A01589 BGB sind sie im sechsten Grad verwandt, die Zahl im Namen ist also nicht der gesetzliche Grad.",
      fact: "Hat jede Familie zwei Kinder, hast du rechnerisch 4 Cousins 1. Grades und 16 Cousins 2. Grades.",
      term: "Cousin 2. Grades",
    },
    cousinOnceRemoved: {
      also: "Nichte 2. Grades, Onkel 2. Grades, Tante 2. Grades",
      definition:
        "Das Kind deines Cousins ist dein Neffe oder deine Nichte 2. Grades. Für das Kind bist du Onkel oder Tante 2. Grades. Ihr seid im fünften Grad verwandt; im Englischen heißt das „first cousin once removed“.",
      term: "Neffe 2. Grades",
    },
    dnaTest: {
      also: "DNA-Genealogie, autosomale DNA, Y-DNA, mtDNA",
      definition:
        "Ein DNA-Test vergleicht dein Erbgut mit dem anderer Getesteter und schlägt Verwandte vor. Autosomale DNA stammt von beiden Eltern und findet Verwandte über etwa fünf Generationen. Y-DNA geht vom Vater auf den Sohn über und folgt dem Mannesstamm, mitochondriale DNA (mtDNA) geht von der Mutter auf alle Kinder über.",
      term: "DNA-Test",
    },
    faecher: {
      also: "Fächerdiagramm, Ahnenfächer",
      definition:
        "Ein Fächer zeigt die Vorfahren einer Person als Halbkreis, in der Mitte die Person, außen die älteren Generationen. Auf einen Blick siehst du, welche Linien weit zurückreichen und wo Lücken sind.",
      inUrahn: "„Fächer“ ist eine der Ansichten des Stammbaums.",
      term: "Fächer",
    },
    familienstammbuch: {
      also: "Stammbuch",
      definition:
        "Das Familienstammbuch ist eine Mappe, in der ein Paar die Urkunden seiner Familie sammelt: Heirat, Geburten der Kinder, Taufen, Sterbefälle. Viele Familien bekamen es vom Standesamt zur Hochzeit. Es ist oft der erste Fund, wenn du zu Hause nach Dokumenten suchst.",
      term: "Familienstammbuch",
    },
    fanClub: {
      also: "FAN-Prinzip, Umfeld",
      definition:
        "FAN steht für „friends, associates, neighbors“, also Freunde, Kollegen und Nachbarn. Die Methode geht auf die amerikanische Genealogin Elizabeth Shown Mills zurück. Wer bei einem Vorfahren nicht weiterkommt, sucht nach den Menschen um ihn herum, weil sie oft mit ihm umzogen, Pate standen oder Zeugen waren.",
      example:
        "Bei der Taufe von Johann Gottlieb Lindner 1758 war der Müller Georg Heinrich Richter Zeuge, seine Mühle lag gegenüber der Schmiede. 1785 heiratete Johann Gottlieb dessen Tochter. Und wo Walter Lindner 1916 vor Verdun fiel, weiß die Familie nur aus dem Brief seines Freundes Alfred Kunze.",
      inUrahn:
        "Das „Umfeld“ einer Person zeigt Freunde, Nachbarn, Kollegen, Paten und Zeugen.",
      term: "FAN-Club",
    },
    gedcom: {
      also: ".ged-Datei, GEDCOM-Datei",
      definition:
        "GEDCOM ist das Dateiformat, mit dem Programme für Familienforschung Stammbäume austauschen. Die Dateien enden auf .ged und sind reiner Text. Verbreitet sind die Versionen 5.5.1 von 1999 und 7.0 von 2021.",
      inUrahn: "Urahn liest GEDCOM 5.5.1 und 7.0 und schreibt beide Versionen.",
      fact: "Die erste Version entstand 1984 bei der Kirche Jesu Christi der Heiligen der Letzten Tage, die bis heute FamilySearch betreibt.",
      term: "GEDCOM",
    },
    gedzip: {
      also: ".gdz",
      definition:
        "GEDZIP ist ein ZIP-Archiv mit einer GEDCOM-7-Datei und den Bildern und Dokumenten, auf die sie verweist. Die Endung ist .gdz. So bleibt ein Stammbaum mit seinen Fotos in einer Datei zusammen.",
      inUrahn: "Urahn liest und schreibt GEDZIP-Dateien.",
      term: "GEDZIP",
    },
    geburtsname: {
      also: "Mädchenname, geb.",
      definition:
        "Der Geburtsname ist der Familienname, den jemand bei der Geburt bekam. Bei verheirateten Frauen steht er in Urkunden hinter „geb.“. Suche Frauen in älteren Quellen immer unter ihrem Geburtsnamen, denn Kirchenbücher führen sie oft so.",
      example:
        "Sabines Mutter heißt nach der Heirat Renate Wolf, geborene Brandt.",
      inUrahn:
        "Eine Person kann mehrere Namen haben, jeder mit seiner Art, etwa Geburtsname oder Ehename.",
      term: "Geburtsname",
    },
    genanntName: {
      also: "Hofname, Vulgoname",
      definition:
        "Ein Genannt-Name ist ein zweiter Name, meist der Name eines Hofes. In Westfalen und Niedersachsen übernahm, wer auf einen Hof einheiratete, oft dessen Namen, etwa „Schulte genannt Brinkmann“. In Bayern und Österreich heißt er Vulgoname oder Hausname.",
      term: "Genannt-Name",
    },
    grossonkel: {
      also: "Großtante",
      definition:
        "Dein Großonkel ist der Bruder eines Großelternteils, deine Großtante die Schwester. Ihr habt dieselben Urgroßeltern und seid im vierten Grad verwandt. Für die Forschung sind sie oft ein Glücksfall: Großtanten und Großonkel haben Fotos, Briefe und Erinnerungen an die Urgroßeltern aufbewahrt, die in der eigenen Linie längst verloren sind. Und ihre Nachkommen sind die Verwandten, die bei einem DNA-Test als Cousins zweiten Grades auftauchen.",
      example:
        "Gertrud Elsa Brandt ist die Schwester von Sabines Großvater, also ihre Großtante, und zugleich ihre Taufpatin.",
      term: "Großonkel",
    },
    halbgeschwister: {
      also: "Halbbruder, Halbschwester",
      definition:
        "Halbgeschwister haben einen Elternteil gemeinsam. Früher waren sie in fast jeder Familie, weil viele Mütter im Kindbett starben und der Witwer bald wieder heiratete, oft schon nach wenigen Monaten. Für die Forschung heißt das, bei jedem Kind genau zu prüfen, welche Frau seine Mutter war. Wer zwei Ehen zu einer zusammenzieht, hängt Kinder an die falsche Mutter und deren ganze Vorfahren gleich mit. Ein DNA-Test kann helfen: Halbgeschwister teilen etwa ein Viertel ihrer DNA, volle Geschwister etwa die Hälfte.",
      example:
        "Carl August Lindners erste Frau Louise Bertha starb 1851 am Kindbettfieber. Ihr Sohn Hermann Otto und Paul Richard aus der zweiten Ehe mit Clara Therese Neumann sind Halbbrüder. Aus jüngerer Zeit: Sabine Wolf und Stefan Peschel haben dieselbe Mutter und verschiedene Väter.",
      inUrahn:
        "Die Verwandtschaft nennt Halbgeschwister so und unterscheidet sie von Stiefgeschwistern.",
      term: "Halbgeschwister",
    },
    kalender: {
      also: "Julianischer Kalender, Gregorianischer Kalender",
      definition:
        "Der gregorianische Kalender löste den julianischen 1582 in katholischen Ländern ab, in den evangelischen Gebieten Deutschlands erst 1700. Dort folgte auf den 18. Februar 1700 gleich der 1. März. Die beiden Kalender liegen in dieser Zeit 10 bis 11 Tage auseinander, und manche Schreiber notierten beide Daten, etwa „3./13. Februar“.",
      inUrahn:
        "Urahn übernimmt julianische Daten aus GEDCOM-Dateien und ordnet sie richtig in die Zeit ein.",
      fact: "Auf Donnerstag, den 4. Oktober 1582, folgte in Rom Freitag, der 15. Oktober. Zehn Tage fielen einfach aus.",
      term: "Gregorianischer Kalender",
    },
    kekule: {
      also: "Kekulé-Zahl, Ahnennummer, Sosa-Stradonitz-System",
      definition:
        "Die Kekulé-Nummer gibt jedem Vorfahren einen festen Platz in der Ahnentafel. Die Ausgangsperson hat die 1, der Vater einer Person mit der Nummer n hat 2n, die Mutter 2n + 1. Väter haben deshalb gerade Nummern, Mütter ungerade.",
      example:
        "Ida Marie Hoffmann hat in Sabines Ahnentafel die 27. 27 geteilt durch 2 ist 13, und die 13 ist ihre Tochter Elsa Marie Lindner.",
      inUrahn:
        "Ahnentafel und Fächer tragen bei jeder Person ihre Kekulé-Nummer. Wer mehrmals vorkommt, steht mit allen Nummern da.",
      fact: "Stephan Kekulé von Stradonitz war der Sohn des Chemikers August Kekulé, der den Benzolring beschrieb.",
      term: "Kekulé-Nummer",
    },
    kirchenbuch: {
      also: "Kirchenregister, Matrikel, Matriken",
      definition:
        "Im Kirchenbuch trug der Pfarrer Taufen, Trauungen und Beerdigungen seiner Gemeinde ein. Vor den Standesämtern, also vor 1874 bis 1876, sind Kirchenbücher die wichtigste Quelle der Ahnenforschung. Viele beginnen erst nach dem Dreißigjährigen Krieg, weil ältere verbrannten oder verloren gingen.",
      fact: "Für katholische Pfarreien schrieb das Konzil von Trient 1563 Tauf- und Traubücher vor. In England verlangte Thomas Cromwell schon 1538 von jeder Pfarrei ein Register.",
      term: "Kirchenbuch",
    },
    kurrent: {
      also: "Kurrentschrift, Deutsche Schrift",
      definition:
        "Kurrent ist die deutsche Schreibschrift, in der vom 16. Jahrhundert bis 1941 die meisten Kirchenbücher, Urkunden und Briefe geschrieben sind. Viele Buchstaben sehen anders aus als heute, das e etwa wie ein n. Lesen lernt man sie am besten an einem Alphabet und an Namen, die man schon kennt.",
      fact: "Der Name kommt vom lateinischen „currere“, laufen, weil die Feder kaum abgesetzt wird.",
      term: "Kurrent",
    },
    latein: {
      also: "natus, baptizatus, copulati, obiit",
      definition:
        "Katholische Kirchenbücher sind oft auf Latein geführt, mit immer wiederkehrenden Wörtern. natus oder nata heißt geboren, baptizatus getauft, copulati getraut, obiit oder denatus gestorben, sepultus begraben. patrini sind die Paten, testes die Zeugen.",
      fact: "Monate stehen oft als Zahl mit Endung da: 7bris ist September, 8bris Oktober, 9bris November und Xbris Dezember, nach den lateinischen Zahlwörtern.",
      term: "Latein im Kirchenbuch",
    },
    mannesstamm: {
      also: "Stammlinie, agnatische Linie",
      definition:
        "Der Mannesstamm führt vom Sohn zum Vater, zu dessen Vater und so weiter, also über die Männer, die den Familiennamen weitergaben. Agnaten sind die Verwandten über diese Linie. Die Y-DNA folgt demselben Weg. In vielen Stammbäumen ist er die längste Linie, weil an ihm der Name hängt. Wichtiger als die Linie der Mütter macht ihn das nicht, nur leichter zu finden.",
      term: "Mannesstamm",
    },
    mutterlinie: {
      also: "Spindelseite, matrilineare Linie",
      definition:
        "Die Mutterlinie führt von der Tochter zur Mutter, zu deren Mutter und so weiter. Sie ist so alt wie der Mannesstamm, in den meisten Stammbäumen aber viel kürzer: Frauen wechselten bei der Heirat den Namen, und die Quellen nennen sie oft nur als „Ehefrau des …“. Die Ahnenforschung ist deshalb lange vor allem den Vätern nachgegangen. Weitergegeben haben die Mütter genauso viel, die mitochondriale DNA sogar ganz allein.",
      example:
        "Sabine Wolfs Mutterlinie führt über Renate Brandt und Ilse Winkler zu Hedwig Lorenz, geboren 1886. Wer Hedwigs Mutter war, ist offen. Der Mannesstamm der Lindner in derselben Beispielfamilie reicht sieben Generationen zurück, bis 1702.",
      fact: "Das alte deutsche Recht kannte beide Seiten: Schwertmagen waren die Verwandten über die Männer, Spindel- oder Spillmagen die über die Frauen. Im Englischen heißen sie bis heute spear side und distaff side.",
      inUrahn:
        "In der Ahnentafel hat jede Mutter ihren eigenen Platz neben dem Vater, und bei jeder Frau lässt sich der Geburtsname eintragen. So bleibt sie auffindbar, unter welchem Namen sie später auch geführt wurde.",
      term: "Mutterlinie",
    },
    nachfahrentafel: {
      also: "Nachkommentafel",
      definition:
        "Eine Nachfahrentafel geht von einem Paar aus und zeigt alle Kinder, Enkel und Urenkel, auch die Kinder der Töchter. Sie ist die Gegenrichtung der Ahnentafel.",
      term: "Nachfahrentafel",
    },
    nachkommen: {
      also: "Nachfahren, Deszendenz",
      definition:
        "Nachkommen sind alle, die von einer Person abstammen: Kinder, Enkel, Urenkel und weiter. Das Fachwort ist Deszendenz.",
      inUrahn:
        "Der „Baum“ zeigt Vorfahren und Nachkommen einer Person zusammen.",
      term: "Nachkommen",
    },
    namensvariante: {
      also: "Schreibvariante",
      definition:
        "Bis ins 19. Jahrhundert schrieb jeder Schreiber einen Namen so, wie er ihn hörte. Derselbe Mensch heißt deshalb in verschiedenen Quellen Meyer, Meier, Mayr oder Mair. Suche immer nach allen Schreibweisen, die ähnlich klingen.",
      example:
        "Johann Christoph Lindner steht in einem Eintrag als „Hans Christoff Lindtner“.",
      inUrahn:
        "Die Suche findet Namen auch nach dem Klang, „Meier“ findet also „Mayr“.",
      term: "Namensvariante",
    },
    ortsfamilienbuch: {
      also: "Ortssippenbuch, Dorfsippenbuch",
      definition:
        "Ein Ortsfamilienbuch fasst die Kirchenbücher einer Gemeinde nach Familien zusammen: jedes Paar mit seinen Kindern, Daten und Verweisen auf Eltern und Kinder. Ältere heißen Ortssippenbuch, ein Name aus den 1930er Jahren, als solche Bücher auch der Rassenforschung der Nationalsozialisten dienen sollten. Heute sagt man Ortsfamilienbuch. Viele sind gedruckt, viele stehen beim Verein für Computergenealogie (CompGen) kostenlos online.",
      term: "Ortsfamilienbuch",
    },
    passagierliste: {
      also: "Auswandererliste, Schiffsliste",
      definition:
        "Passagierlisten nennen die Menschen an Bord eines Schiffes, oft mit Alter, Beruf und Herkunftsort. Die Hamburger Listen von 1850 bis 1934 sind erhalten, die Bremer zum größten Teil verloren. Wer über Bremen auswanderte, findet sich oft in den Ankunftslisten der USA.",
      term: "Passagierliste",
    },
    pate: {
      also: "Patin, Taufpate, Gevatter",
      definition:
        "Paten stehen bei der Taufe für das Kind ein, und das Kirchenbuch nennt sie mit Namen. Oft waren es Verwandte, Nachbarn oder Freunde der Eltern, und das Kind bekam häufig den Vornamen eines Paten. Darum lohnt es sich, Paten wie Verwandte zu verfolgen.",
      example:
        "Bei der Taufe von Johann Gottlieb Lindner 1758 waren Carl Friedrich und Anna Dorothea Lindner Paten.",
      inUrahn:
        "Paten stehen unter der Taufe als Beteiligte und im „Umfeld“ der Person.",
      fact: "„Gevatter“ heißt wörtlich Mitvater, nach dem lateinischen „compater“.",
      term: "Pate",
    },
    patronym: {
      also: "Vatersname",
      definition:
        "Ein Patronym ist ein Name, der aus dem Vornamen des Vaters gebildet ist, etwa Jansen für den Sohn von Jan. In Skandinavien, Ostfriesland und Schleswig wechselte der Familienname so bis ins 19. Jahrhundert mit jeder Generation. Erst danach wurden feste Familiennamen Pflicht.",
      fact: "In Island ist es bis heute üblich, die Tochter von Jón heißt Jónsdóttir und sein Sohn Jónsson.",
      term: "Patronym",
    },
    personenstandsregister: {
      also: "Standesamt, Geburtenregister, Eheregister, Sterberegister",
      definition:
        "Seit 1874 in Preußen und seit 1876 im ganzen Deutschen Reich tragen Standesämter Geburten, Ehen und Sterbefälle in Register ein. Nach 110 Jahren (Geburten), 80 Jahren (Ehen) und 30 Jahren (Sterbefälle) gehen die Register an ein Archiv. Urkunden daraus bekommen die Person selbst, ihre Vorfahren und ihre Nachkommen.",
      example:
        "Die Geburtsurkunde von Kurt Wolf aus dem Standesamt Breslau III von 1907 kam 2009 als Abschrift aus dem Staatsarchiv Wrocław.",
      fact: "Frankreich führte Standesämter schon 1792 ein, England und Wales 1837. Links des Rheins, unter französischer Verwaltung, gibt es deshalb Register schon ab 1798.",
      term: "Personenstandsregister",
    },
    primaerquelle: {
      also: "Originalquelle, Sekundärquelle",
      definition:
        "Eine Primärquelle ist zur Zeit des Ereignisses entstanden, von jemandem, der dabei war oder es amtlich festhielt, etwa ein Taufeintrag. Eine Sekundärquelle gibt eine andere Quelle wieder, etwa ein Ortsfamilienbuch oder ein Stammbaum im Internet. Genau genommen stecken darin zwei Fragen: Liegt dir das Original vor oder eine Abschrift? Und wusste, wer die Angabe machte, es aus erster Hand? Ein Sterbeeintrag ist ein Original, das Alter darin hat der Pfarrer aber oft nur gehört.",
      inUrahn:
        "Urahn stellt beide Fragen einzeln, und beide darfst du offen lassen: „Was liegt vor?“ und „Wer wusste es?“.",
      term: "Primärquelle",
    },
    proband: {
      also: "Probandin, Startperson, Ausgangsperson",
      definition:
        "Der Proband ist die Person, von der eine Ahnentafel ausgeht. Sie hat die Kekulé-Nummer 1. Meist ist es der Forscher selbst oder ein Kind der Familie.",
      example: "In der Beispielfamilie ist Sabine Wolf die Startperson.",
      inUrahn:
        "Die Startperson öffnet den Stammbaum, und von ihr aus rechnet Urahn die Verwandtschaft. Jede Person lässt sich zur Startperson machen.",
      fact: "„Proband“ kommt vom lateinischen „probandus“, der zu Prüfende.",
      term: "Proband",
    },
    proofStandard: {
      also: "GPS, genealogischer Beweisstandard",
      definition:
        "Der Genealogical Proof Standard ist der Maßstab, den das amerikanische Board for Certification of Genealogists für gründliche Familienforschung beschreibt. Er hat fünf Teile: gründlich suchen, jede Angabe mit ihrer Quelle belegen, die Belege prüfen und miteinander vergleichen, Widersprüche auflösen und das Ergebnis schriftlich begründen. Erst wenn alle fünf erfüllt sind, gilt eine Angabe nach ihm als bewiesen.",
      example:
        "Der Taufeintrag von Johann Gottlieb Lindner nennt Geburt, Taufe und Eltern. Nach dem Standard verknüpft man ihn deshalb mit allen drei Angaben.",
      fact: "Das Board for Certification of Genealogists zertifiziert Menschen, die nach dem Standard arbeiten. Programme zertifiziert es nicht.",
      inUrahn:
        "Urahn ist nach dem Standard gebaut und verlangt ihn nicht. Der Filter „Nicht belegt“ in der Personenliste zeigt, was noch keine Quelle hat, und zwei verschiedene Geburtsdaten aus einer GEDCOM-Datei bleiben beide erhalten.",
      term: "Genealogical Proof Standard",
    },
    quelle: {
      also: "Quellenangabe",
      definition:
        "Eine Quelle ist alles, woraus du eine Angabe hast: ein Kirchenbuch, eine Urkunde, ein Brief, ein Grabstein, ein Gespräch mit der Großmutter. Notiere zu jeder Quelle, wo sie liegt, damit du oder andere sie wiederfinden.",
      inUrahn:
        "Quellen haben ein eigenes Verzeichnis. Jede nennt ihr Archiv und ihre Fundstellen.",
      term: "Quelle",
    },
    rufname: {
      also: "Rufvorname",
      definition:
        "Der Rufname ist der Vorname, mit dem jemand angesprochen wurde. Bei mehreren Vornamen war das oft nicht der erste, aus Johann Gottlob wurde Gottlob. In Urkunden des 20. Jahrhunderts ist der Rufname oft unterstrichen.",
      inUrahn:
        "Ist ein Rufname eingetragen, nennt der Stammbaum die Person kurz bei ihm.",
      term: "Rufname",
    },
    schwaegerschaft: {
      also: "verschwägert, angeheiratet",
      definition:
        "Verschwägert bist du mit den Verwandten deines Ehepartners und mit den Ehepartnern deiner Verwandten (§\u00A01590 BGB). Schwager und Schwägerin, Schwiegereltern und Stiefkinder sind verschwägert, nicht verwandt. Die Schwägerschaft bleibt nach einer Scheidung bestehen.",
      term: "Schwägerschaft",
    },
    seitenlinie: {
      also: "gerade Linie, Nebenlinie",
      definition:
        "In gerader Linie verwandt ist, wer vom anderen abstammt, etwa Großvater und Enkel. In der Seitenlinie verwandt sind Menschen, die von denselben Vorfahren abstammen, ohne voneinander abzustammen: Geschwister, Onkel, Cousins.",
      example:
        "Gertrud Elsa Brandt, die Schwester von Sabines Großvater, gehört zu Sabines Seitenlinie.",
      term: "Seitenlinie",
    },
    stammbaum: {
      also: "Familienstammbaum",
      definition:
        "Im Alltag heißt jede Darstellung einer Familie Stammbaum. Genau genommen zeigt ein Stammbaum Nachkommen und wächst nach unten, wie ein Baum mit dem ältesten Paar als Stamm. Die Darstellung der Vorfahren heißt Ahnentafel.",
      inUrahn:
        "Der „Baum“ zeigt eine Person mit Vorfahren, Partnern und Nachkommen, „Fächer“ und „Ahnentafel“ zeigen nur Vorfahren.",
      fact: "Das Bild geht auf die mittelalterliche Wurzel Jesse zurück, die die Vorfahren Jesu als Baum zeigt.",
      term: "Stammbaum",
    },
    stammtafel: {
      also: "Stammliste",
      definition:
        "Eine Stammtafel zeigt die Nachkommen eines Mannes, die seinen Familiennamen tragen, also nur über die Söhne. Die Kinder der Töchter fehlen, sie stehen in der Nachfahrentafel. Die Töchter fallen wegen des Namens heraus, nicht weil sie weniger verwandt wären. Mit ihren Kindern sind sie so eng verwandt wie die Söhne mit ihren.",
      term: "Stammtafel",
    },
    stiefeltern: {
      also: "Stiefvater, Stiefmutter, Stiefgeschwister",
      definition:
        "Stiefeltern sind die Ehepartner deiner Eltern, die nicht selbst deine Eltern sind. Stiefgeschwister haben keinen Elternteil gemeinsam, ihre Eltern sind miteinander verheiratet. In der Forschung tauchen sie ständig auf, weil früher so oft wieder geheiratet wurde. Ein Kind wuchs dann beim Stiefvater auf, trug manchmal seinen Namen und steht in Volkszählungen und Adressbüchern in seinem Haushalt. Wer den Haushalt für die Familie hält, sucht den leiblichen Vater am falschen Ort.",
      example:
        "Jürgen Peschel heiratete 1975 Sabines Mutter Renate und ist Sabines Stiefvater.",
      inUrahn:
        "Die Verwandtschaft kennt Stiefeltern, Stiefkinder und Stiefgeschwister, ohne dass sie eigens eingetragen werden.",
      term: "Stiefeltern",
    },
    suetterlin: {
      also: "Sütterlinschrift",
      definition:
        "Sütterlin ist eine Schulschrift, die Ludwig Sütterlin 1911 für Preußen entwarf, eine vereinfachte Form der Kurrent. Ab 1915 lernten Kinder sie in preußischen Schulen, 1941 schaffte das NS-Regime sie per Erlass ab. Im Alltag heißt oft jede alte deutsche Schrift Sütterlin.",
      fact: "Ludwig Sütterlin war Grafiker in Berlin. Von ihm stammt auch das Plakat der Berliner Gewerbeausstellung von 1896.",
      term: "Sütterlin",
    },
    taufe: {
      also: "Taufeintrag",
      definition:
        "Bis ins 19. Jahrhundert wurden Kinder meist wenige Tage nach der Geburt getauft, und das Kirchenbuch nennt oft nur das Taufdatum. Taufe und Geburt sind deshalb zwei Ereignisse mit eigenem Datum. Ist nur die Taufe bekannt, liegt die Geburt kurz davor.",
      example:
        "Johann Gottlieb Lindner kam am 12. März 1758 zur Welt und wurde zwei Tage später getauft.",
      term: "Taufe",
    },
    toterPunkt: {
      also: "Sackgasse",
      definition:
        "Ein toter Punkt ist ein Vorfahr, über den du nicht hinauskommst, weil keine Quelle seine Eltern nennt. Oft helfen dann Namensvarianten, die Nachbargemeinden, die Paten und Zeugen oder ein DNA-Test.",
      example:
        "Die Linie Lindner endet bei Johann Christoph Lindner, geboren um 1702. Seine Eltern sind nicht bekannt.",
      term: "Toter Punkt",
    },
    transkription: {
      also: "Abschrift",
      definition:
        "Eine Transkription ist eine buchstabengetreue Abschrift eines alten Textes in heutiger Schrift. Sie behält Schreibweisen und Abkürzungen bei, eine Übersetzung oder Zusammenfassung kommt getrennt dazu.",
      example:
        "Der Brief von Alfred Kunze beginnt in der Abschrift mit „Liebe Frau Lindner, schweren Herzens muss ich Ihnen schreiben …“.",
      inUrahn: "Eine Fundstelle kann die Abschrift des Eintrags enthalten.",
      term: "Transkription",
    },
    trauzeuge: {
      also: "Trauzeugin",
      definition:
        "Trauzeugen bestätigen eine Eheschließung und stehen im Kirchenbuch oder in der Heiratsurkunde. Früher waren es oft Verwandte oder Nachbarn, manchmal mit Beruf und Wohnort.",
      example:
        "Bei der Hochzeit von Johann Gottlieb Lindner 1785 war Carl Friedrich Lindner Trauzeuge des Bräutigams, dazu der Nachbar Johann Samuel Krause, von dem nur der Name bekannt ist.",
      inUrahn:
        "Zeugen stehen unter der Heirat als Beteiligte, auch wenn nur ihr Name bekannt ist.",
      term: "Trauzeuge",
    },
    unehelich: {
      also: "illegitim, legitimiert",
      definition:
        "Ein uneheliches Kind wurde geboren, ohne dass die Eltern verheiratet waren. Kirchenbücher vermerken das mit „unehelich“, „illeg.“ oder „spurius“, oft ohne den Vater zu nennen. Heirateten die Eltern später, galt das Kind als legitimiert und trug dann oft den Namen des Vaters.",
      term: "Uneheliches Kind",
    },
    unsicheresDatum: {
      also: "um, vor, nach, zwischen, ca.",
      definition:
        "Oft ist ein Datum nur ungefähr bekannt: um 1702, vor 1768, zwischen 1740 und 1742. Ein ungefähres Datum ist besser als keines, solange es als ungefähr erkennbar bleibt. GEDCOM schreibt dafür ABT, BEF, AFT und BET … AND.",
      example:
        "Johann Christoph Lindner wurde um 1702 geboren und starb vor dem 3. Mai 1768.",
      inUrahn:
        "Jedes Datum kann ungefähr, vor, nach, zwischen oder geschätzt sein und wird trotzdem richtig einsortiert.",
      term: "Unsicheres Datum",
    },
    urahn: {
      also: "Urahne, Urahnin",
      definition:
        "Ein Urahn ist ein Vorfahr aus früher Zeit, regional auch der Urgroßvater. Die Vorsilbe Ur- steht für den Anfang, wie in Urgroßvater oder Ursprung.",
      fact: "Nach diesem Wort heißt das Programm Urahn.",
      term: "Urahn",
    },
    verwandtschaftsgrad: {
      also: "Grad der Verwandtschaft",
      definition:
        "Den Verwandtschaftsgrad bestimmst du, indem du die Geburten zählst, die zwei Menschen verbinden (§\u00A01589 BGB). Eltern und Kinder sind im ersten Grad verwandt, Geschwister im zweiten, Cousins im vierten.",
      inUrahn:
        "Die „Verwandtschaft“ nennt für zwei beliebige Personen die Bezeichnung, den Weg und den Grad.",
      fact: "Verwandte in gerader Linie und Geschwister dürfen einander nicht heiraten (§\u00A01307 BGB), Cousins schon.",
      term: "Verwandtschaftsgrad",
    },
    volkszaehlung: {
      also: "Zensus",
      definition:
        "Bei einer Volkszählung wurden alle Bewohner eines Hauses mit Alter, Beruf und Herkunft erfasst. In Deutschland sind die Namenslisten meist vernichtet, erhalten sind etwa die von Mecklenburg-Schwerin aus 1819, 1867, 1890 und 1900. Die Zählungen der USA seit 1790 sind fast vollständig erhalten und eine wichtige Quelle für Ausgewanderte.",
      example:
        "Emilie Auguste Lindner wanderte 1848 über Hamburg nach New York aus und steht 1850 im Zensus der USA.",
      fact: "Die Volkszählung der USA von 1890 verbrannte 1921 fast vollständig.",
      term: "Volkszählung",
    },
    vorfahren: {
      also: "Ahnen, Aszendenz",
      definition:
        "Vorfahren sind die Menschen, von denen du abstammst: Eltern, Großeltern, Urgroßeltern und weiter zurück. Mit jeder Generation verdoppelt sich ihre Zahl, bis der Ahnenschwund sie bremst. Zehn Generationen zurück sind es schon bis zu 1024 Menschen, Frauen und Männer zu gleichen Teilen. Kein Stammbaum findet sie alle, und darum heißt Ahnenforschung vor allem, sich zu entscheiden, welcher Spur man folgt.",
      inUrahn: "„Fächer“ und „Ahnentafel“ zeigen die Vorfahren einer Person.",
      term: "Vorfahren",
    },
  },
  title: "Begriffe der Ahnenforschung von A bis Z",
  tryIt: {
    link: "Urahn im Browser öffnen",
    text: "Die Beispielfamilie Lindner mit allen Beispielen dieser Seite lädst du in Urahn mit einem Klick.",
  },
};
