import type { TermPage, TermPageId } from "./types";

/**
 * The terms with a page of their own, in German. Facts checked in
 * December 2026; sources are named in the text where a reader may want them.
 */
export const termPagesDe: Readonly<Record<TermPageId, TermPage>> = {
  ahnenpass: {
    description:
      "Was ein Ahnenpass ist, wer ihn in der NS-Zeit brauchte und wie du die Angaben im Ahnenpass deiner Familie heute für die Ahnenforschung nutzt.",
    lead: "Der Ahnenpass ist ein Heft aus der NS-Zeit. Mit ihm wiesen Menschen ihre „arische Abstammung“ nach, und wer das nicht konnte, wurde ausgegrenzt und verfolgt, viele wurden ermordet. Wer heute einen in der Familie findet, hält deshalb mehr in der Hand als eine Liste von Vorfahren. Für die Ahnenforschung ist er trotzdem ein guter Anfang, weil Standes- und Pfarrämter die Angaben darin beglaubigt haben und er nennt, wo die Urkunden liegen.",
    sections: [
      {
        paragraphs: [
          "Mit dem Gesetz zur Wiederherstellung des Berufsbeamtentums vom 7. April 1933 mussten Beamte ihre „arische Abstammung“ nachweisen. Bald galt das auch für Ärzte, Anwälte und viele andere Berufe, nach den Nürnberger Gesetzen von 1935 für fast alle im Deutschen Reich.",
          "Der Nachweis reichte meist bis zu den Großeltern, für Mitglieder der NSDAP bis 1800. Man konnte ihn mit den einzelnen Urkunden führen, mit einer beglaubigten Ahnentafel oder mit einem Ahnenpass, den verschiedene Verlage als Formularheft druckten.",
          "Wer keine „arische“ Abstammung nachweisen konnte, verlor seine Stelle, wurde ausgegrenzt und verfolgt, viele wurden ermordet. Jeder Ahnenpass erinnert auch an sie.",
        ],
        title: "Wofür brauchte man einen Ahnenpass?",
      },
      {
        paragraphs: [
          "Ein Ahnenpass nennt für jeden Vorfahren Geburt oder Taufe, Heirat und Tod mit Ort, oft dazu die Pfarrei oder das Standesamt und die Nummer des Eintrags. Damit weißt du, wo du die Urkunde bestellst und in welchem Kirchenbuch du nachschlägst.",
          "Die Angaben sind abgeschrieben, und beim Abschreiben passierten Fehler. Prüfe jede Angabe an der Urkunde, bevor du sie übernimmst, und nenne den Ahnenpass in deinem Stammbaum als Quelle.",
          "Ist ein Kirchenbuch inzwischen verloren, bleibt der beglaubigte Eintrag im Ahnenpass ein Beleg dafür, was darin stand.",
        ],
        title: "Wie nutzt man einen Ahnenpass für die Ahnenforschung?",
      },
      {
        paragraphs: [
          "Ein Ahnenpass in der eigenen Familie wirft Fragen auf, und es ist gut, sie zu stellen. Er zeigt zuerst nur, dass jemand den Nachweis führen musste, wie Millionen andere auch. Über die Haltung eines Menschen sagt er wenig. Was er oder sie in diesen Jahren tat, erzählen andere Quellen, etwa Briefe, Personalakten, die Mitgliederkartei der NSDAP im Bundesarchiv oder die Entnazifizierungsakten in den Landesarchiven.",
          "Manchmal führt die Forschung zu Vorfahren, die den Nachweis nicht erbringen konnten. Ihre Spuren finden sich in den Arolsen Archives, im Gedenkbuch des Bundesarchivs und in der Namensdatenbank von Yad Vashem, alle drei online frei durchsuchbar. Ein Stammbaum ist ein guter Ort, an sie zu erinnern.",
        ],
        title: "Was, wenn der Ahnenpass Fragen aufwirft?",
      },
      {
        paragraphs: [
          "Scanne alle Seiten, auch die mit Stempeln und die leeren Rückseiten mit Vermerken. Das Papier aus den 1930er Jahren ist oft brüchig; ein Umschlag aus säurefreiem Papier schützt es besser als eine Klarsichthülle.",
        ],
        title: "Wie bewahrt man einen Ahnenpass auf?",
      },
    ],
    title: "Ahnenpass",
  },
  dnaTest: {
    description:
      "Welcher DNA-Test zur Ahnenforschung passt: autosomale DNA, Y-DNA und mtDNA erklärt, wie viel Centimorgan Verwandte teilen und was du vor dem Test bedenken solltest.",
    lead: "Für die Ahnenforschung ist meist ein autosomaler DNA-Test richtig, weil er Verwandte von beiden Eltern über etwa fünf Generationen findet. Y-DNA und mtDNA folgen nur der reinen Vater- oder Mutterlinie, dafür viel weiter zurück.",
    sections: [
      {
        paragraphs: [
          "Y-DNA haben nur Männer. Eine Frau, die ihre Vaterlinie testen will, bittet ihren Vater, einen Bruder oder einen Cousin aus derselben Linie um den Test.",
        ],
        table: {
          caption: "Die drei Arten von DNA-Tests",
          head: ["Test", "Vererbt", "Reicht etwa", "Hilft bei"],
          rows: [
            [
              "Autosomale DNA",
              "von beiden Eltern, jedes Mal neu gemischt",
              "fünf bis sechs Generationen",
              "Cousins finden, Eltern und Großeltern bestätigen",
            ],
            [
              "Y-DNA",
              "vom Vater auf den Sohn",
              "viele Jahrhunderte",
              "Mannesstamm, Familien gleichen Namens",
            ],
            [
              "mtDNA",
              "von der Mutter auf alle Kinder",
              "viele Jahrhunderte",
              "reine Mutterlinie",
            ],
          ],
        },
        title: "Welche DNA-Tests gibt es?",
      },
      {
        paragraphs: [
          "Ein Test misst, wie viel DNA du mit einem Treffer teilst, in Centimorgan (cM). Die Werte stammen aus dem Shared cM Project von Blaine Bettinger, in dem Tausende ihre Ergebnisse mit bekannten Verwandten gesammelt haben (Stand 2020).",
          "Die Spanne zeigt, warum ein Wert allein selten eine Verwandtschaft beweist. 250 cM passen zu einem Cousin 2. Grades, ebenso zu einem Halbcousin oder einem Cousin 1. Grades zweimal entfernt. Erst der Stammbaum des Treffers zeigt, welcher Weg stimmt.",
        ],
        table: {
          caption: "Gemeinsame DNA nach dem Shared cM Project",
          head: ["Verwandtschaft", "Mittelwert", "Spanne"],
          rows: [
            ["Eltern und Kind", "3.485 cM", "2.376 bis 3.720 cM"],
            ["Geschwister", "2.613 cM", "1.613 bis 3.488 cM"],
            ["Cousin 1. Grades", "866 cM", "396 bis 1.397 cM"],
            ["Cousin 2. Grades", "229 cM", "41 bis 592 cM"],
            ["Cousin 3. Grades", "73 cM", "0 bis 234 cM"],
            ["Cousin 4. Grades", "35 cM", "0 bis 139 cM"],
          ],
        },
        title: "Wie viel DNA teilen Verwandte?",
      },
      {
        paragraphs: [
          "Die großen Anbieter sind AncestryDNA, MyHeritage DNA und FamilyTreeDNA. Wichtiger als der Test ist die Datenbank, denn du findest nur Verwandte, die beim selben Anbieter getestet haben.",
          "Bei den meisten Anbietern kannst du deine Rohdaten herunterladen. Einige nehmen Rohdaten anderer Anbieter an, so erscheinst du ohne zweiten Test in mehreren Datenbanken.",
        ],
        title: "Welcher Anbieter ist der richtige?",
      },
      {
        paragraphs: [
          "Ein DNA-Test kann zeigen, dass jemand nicht der Vater ist, für den er galt, oder Halbgeschwister finden, von denen niemand wusste. Überleg dir vorher, ob du das wissen willst.",
          "Deine DNA sagt auch etwas über Verwandte, die nicht gefragt wurden. Lies vor dem Test, was der Anbieter mit den Daten tut und wie du sie wieder löschst.",
          "Urahn speichert keine DNA. Was ein Test über eine Verwandtschaft ergibt, hältst du als Quelle bei den Personen fest.",
        ],
        title: "Was solltest du vor dem Test bedenken?",
      },
    ],
    title: "DNA-Test für die Ahnenforschung",
  },
  familienstammbuch: {
    description:
      "Was ein Familienstammbuch ist, was drinsteht, wie du eines bekommst oder ein verlorenes ersetzt und was es vom Familienbuch des Standesamts unterscheidet.",
    lead: "Das Familienstammbuch ist eine Mappe, in der eine Familie ihre Urkunden sammelt: die Heirat, die Geburten der Kinder, Sterbefälle. Es ist freiwillig und privat; das Standesamt bietet es zur Hochzeit an.",
    sections: [
      {
        paragraphs: [
          "Hinein gehören die Urkunden der Familie: Eheurkunde, Geburtsurkunden der Kinder und später Sterbeurkunden. Viele Mappen haben dazu Seiten für Taufe, Konfirmation oder Kommunion und eine kleine Ahnentafel.",
          "Ältere Stammbücher, etwa aus den 1930er Jahren, enthalten oft Vermerke der Pfarrei und Angaben zu den Eltern des Paares. Für die Ahnenforschung sind sie meist der erste Fund im eigenen Haus, mit Daten, Orten und den Namen der Standesämter.",
        ],
        title: "Was steht im Familienstammbuch?",
      },
      {
        paragraphs: [
          "Die meisten Paare bekommen es beim Standesamt, wenn sie die Ehe anmelden oder heiraten. Die Mappen kosten je nach Ausführung etwa 20 bis 50 Euro, im Handel gibt es sie auch.",
          "Pflicht ist ein Familienstammbuch nicht. Behörden wollen die Urkunden sehen, nicht die Mappe.",
        ],
        title: "Wie bekommt man ein Familienstammbuch?",
      },
      {
        paragraphs: [
          "Kauf eine neue Mappe und bestelle die Urkunden bei den Standesämtern, die sie ausgestellt haben: die Eheurkunde beim Standesamt der Heirat, eine Geburtsurkunde beim Standesamt des Geburtsorts. In Berlin kostet eine Urkunde 12 Euro, jede weitere gleichzeitig bestellte 6 Euro (Stand Dezember 2026).",
        ],
        title: "Was tun, wenn das Familienstammbuch verloren ist?",
      },
      {
        paragraphs: [
          "Das Familienbuch war ein Register des Standesamts, das bis Ende 2008 zu jeder Ehe geführt wurde. Seit dem 1. Januar 2009 legen Standesämter keine neuen Familienbücher mehr an, die Register werden elektronisch geführt.",
          "Das Familienstammbuch ist die Mappe, die die Familie selbst behält. Es gab und gibt es unabhängig davon.",
        ],
        title:
          "Was ist der Unterschied zwischen Familienstammbuch und Familienbuch?",
      },
    ],
    title: "Familienstammbuch",
  },
  kalender: {
    description:
      "Julianisches Datum in ein gregorianisches umrechnen: wann Deutschland den Kalender wechselte, wie viele Tage dazwischen liegen und was „3./13. Februar“ im Kirchenbuch heißt.",
    lead: "Der gregorianische Kalender ersetzte den julianischen 1582 in katholischen Ländern und 1700 in den evangelischen Gebieten Deutschlands. Wer ein Datum aus dieser Zeit umrechnet, zählt je nach Jahrhundert 10 bis 13 Tage dazu.",
    sections: [
      {
        paragraphs: [
          "Papst Gregor XIII. führte den neuen Kalender 1582 ein. In Rom folgte auf Donnerstag, den 4. Oktober, Freitag, der 15. Oktober. Die katholischen Gebiete des Reichs zogen in den Jahren bis 1585 nach.",
          "Die evangelischen Länder blieben beim julianischen Kalender bis 1700. Dort folgte auf den 18. Februar 1700 der 1. März. Großbritannien wechselte 1752, Russland erst 1918.",
        ],
        title: "Wann wechselte Deutschland den Kalender?",
      },
      {
        paragraphs: [
          "Der Abstand wächst, weil der julianische Kalender jedes vierte Jahr einen Schalttag hat, der gregorianische aber nicht in vollen Jahrhunderten, die nicht durch 400 teilbar sind. So waren 1700, 1800 und 1900 im gregorianischen Kalender keine Schaltjahre, 2000 dagegen schon.",
        ],
        table: {
          caption: "Abstand zwischen julianischem und gregorianischem Datum",
          head: ["Julianisches Datum", "Gregorianisch später um"],
          rows: [
            ["5. Oktober 1582 bis 28. Februar 1700", "10 Tage"],
            ["29. Februar 1700 bis 28. Februar 1800", "11 Tage"],
            ["29. Februar 1800 bis 28. Februar 1900", "12 Tage"],
            ["29. Februar 1900 bis 28. Februar 2100", "13 Tage"],
          ],
        },
        title: "Wie viele Tage liegen zwischen den Kalendern?",
      },
      {
        paragraphs: [
          "Wo beide Kalender nebeneinander galten, schrieben manche Pfarrer beide Daten, erst das julianische, dann das gregorianische. „3./13. Februar 1690“ ist also ein einziger Tag, nach altem Stil der 3., nach neuem Stil der 13. Februar.",
          "Englische und amerikanische Quellen vor 1752 zeigen oft Doppeljahre wie „1731/32“. Dort begann das Jahr bis 1752 am 25. März, ein Tag im Januar gehörte also noch zum alten Jahr.",
        ],
        title: "Was heißt „3./13. Februar“ im Kirchenbuch?",
      },
      {
        paragraphs: [
          "Schreib das Datum so ab, wie es in der Quelle steht, und vermerke den Kalender. Eine stillschweigende Umrechnung erkennt später niemand mehr.",
          "GEDCOM schreibt dafür @#DJULIAN@ (Version 5.5.1) oder JULIAN (Version 7) vor das Datum. Urahn übernimmt solche Daten und ordnet sie richtig in die Zeit ein.",
        ],
        title: "Welches Datum gehört in den Stammbaum?",
      },
    ],
    title: "Julianischer und gregorianischer Kalender",
  },
  kirchenbuch: {
    description:
      "Kirchenbücher online einsehen: Matricula für katholische, Archion für evangelische Bücher, FamilySearch, die Preise (Stand Dezember 2026) und die lateinischen Wörter, die du dort liest.",
    lead: "Viele katholische Kirchenbücher stehen kostenlos auf Matricula, evangelische auf Archion, das ab 19,90 Euro für 30 Tage kostet. Was dort fehlt, liegt im Archiv des Bistums oder der Landeskirche.",
    sections: [
      {
        paragraphs: [
          "Matricula (data.matricula-online.eu) zeigt Kirchenbücher katholischer Bistümer aus Deutschland, Österreich, Polen und weiteren Ländern. Das Blättern ist kostenlos.",
          "Archion (archion.de) ist das Portal der evangelischen Kirchenarchive in Deutschland. Die Seiten siehst du mit einem Pass: 19,90 Euro für 30 Tage, 52,20 Euro für 90 Tage oder 178,80 Euro für ein Jahr (Stand Dezember 2026).",
          "FamilySearch hat seit den 1950er Jahren viele Kirchenbücher verfilmt. Manche sind online frei zu sehen, andere nur in einer Forschungsstelle von FamilySearch; ein kostenloses Konto brauchst du für beides.",
        ],
        title: "Wo findet man Kirchenbücher online?",
      },
      {
        paragraphs: [
          "Dann frag beim Archiv des Bistums (katholisch) oder der Landeskirche (evangelisch). Ältere Bücher liegen meist dort, jüngere oft noch im Pfarramt.",
          "Ab 1874 in Preußen und 1876 im übrigen Reich sind die Register der Standesämter oft der leichtere Weg. Sie sind auf Deutsch geschrieben und liegen nach Ablauf ihrer Fristen in den Stadt- und Kreisarchiven.",
        ],
        title: "Was tun, wenn das Kirchenbuch nicht online ist?",
      },
      {
        paragraphs: [
          "Katholische Bücher sind oft auf Latein geführt, mit immer denselben Wörtern. Wer die folgenden kennt, liest die meisten Einträge.",
        ],
        table: {
          caption: "Häufige lateinische Wörter im Kirchenbuch",
          head: ["Latein", "Deutsch"],
          rows: [
            ["natus, nata", "geboren"],
            ["baptizatus, baptizata", "getauft"],
            ["copulati", "getraut"],
            ["obiit, denatus", "gestorben"],
            ["sepultus, sepulta", "begraben"],
            ["filius, filia", "Sohn, Tochter"],
            ["legitimus, illegitimus", "ehelich, unehelich"],
            ["viduus, vidua", "Witwer, Witwe"],
            ["patrini", "Paten"],
            ["testes", "Zeugen"],
            [
              "7bris, 8bris, 9bris, Xbris",
              "September, Oktober, November, Dezember",
            ],
          ],
        },
        title: "Welche lateinischen Wörter stehen im Kirchenbuch?",
      },
      {
        paragraphs: [
          "Für katholische Pfarreien schrieb das Konzil von Trient 1563 Tauf- und Traubücher vor. Evangelische Kirchenordnungen verlangten sie ebenfalls seit dem 16. Jahrhundert.",
          "Viele Bücher beginnen trotzdem erst nach dem Dreißigjährigen Krieg (1618 bis 1648), weil ältere verbrannten oder verloren gingen.",
        ],
        title: "Seit wann gibt es Kirchenbücher?",
      },
    ],
    title: "Kirchenbücher online",
  },
  kurrent: {
    description:
      "Kurrentschrift lesen lernen: das Alphabet der alten deutschen Schreibschrift, die Buchstaben, die man leicht verwechselt, der Unterschied zu Sütterlin und dein Name in Kurrent.",
    lead: "Kurrent ist die deutsche Schreibschrift, in der Kirchenbücher, Urkunden und Briefe bis 1941 geschrieben sind. Lesen lernst du sie am schnellsten mit dem Alphabet und an Namen, die du schon kennst.",
    sections: [
      {
        paragraphs: [
          "Fang mit einem Namen an, den du kennst. Schreib ihn oben in Kurrent und such die Buchstaben dann in einem Eintrag, dessen Inhalt du ahnst, etwa der Taufe eines Großelternteils.",
          "Schreib unsichere Buchstaben ab, statt zu raten, und vergleiche sie mit anderen Stellen derselben Seite. Jeder Pfarrer hatte seine eigene Hand, und nach ein, zwei Seiten liest sie sich deutlich leichter.",
          "Einträge folgen festen Formeln. Wer weiß, dass nach dem Datum meist der Vater, dann die Mutter und dann die Paten kommen, liest ein schlecht geschriebenes Wort aus dem Zusammenhang.",
        ],
        title: "Wie lernt man Kurrent lesen?",
      },
      {
        paragraphs: [
          "Die meisten Lesefehler entstehen bei wenigen Buchstaben. Das e besteht aus zwei kurzen Strichen und sieht aus wie ein heutiges n. Das n wiederum gleicht dem u, deshalb trägt das u einen Bogen.",
          "Das h und das lange s reichen weit unter die Zeile. Das lange s steht am Anfang und in der Mitte einer Silbe, am Ende steht das runde.",
        ],
        title: "Welche Buchstaben verwechselt man leicht?",
      },
      {
        paragraphs: [
          "Sütterlin ist eine Schulschrift, die der Berliner Grafiker Ludwig Sütterlin 1911 im Auftrag des preußischen Kultusministeriums entwarf. Sie ist eine vereinfachte Kurrent, steil statt schräg und mit runden Bögen statt spitzer Winkel. Preußische Schulen führten sie 1915 ein, ab 1935 war sie die deutsche Schrift im Unterricht.",
          "Im Alltag heißt oft jede alte deutsche Schrift Sütterlin. In Kirchenbüchern vor 1915 steht aber Kurrent, und auch danach schrieben die meisten Erwachsenen weiter so, wie sie es gelernt hatten.",
        ],
        title: "Was ist der Unterschied zwischen Kurrent und Sütterlin?",
      },
      {
        paragraphs: [
          "1941 verboten die Nationalsozialisten die deutschen Schriften. Ab dem Schuljahr 1941/42 lernten Kinder nur noch die lateinische „Normalschrift“.",
          "Viele Ältere schrieben noch Jahrzehnte in Kurrent oder Sütterlin weiter. Auch Briefe aus den 1950er Jahren sind deshalb oft so geschrieben.",
        ],
        title: "Wann wurde die deutsche Schrift abgeschafft?",
      },
    ],
    title: "Kurrentschrift lesen",
  },
  ortsfamilienbuch: {
    description:
      "Was ein Ortsfamilienbuch ist, wie du es liest, wo du es online und gedruckt findest und warum du seine Angaben am Kirchenbuch prüfen solltest.",
    lead: "Ein Ortsfamilienbuch fasst die Kirchenbücher eines Ortes nach Familien zusammen, oft auch die Register des Standesamts. Viele stehen kostenlos online beim Verein für Computergenealogie, viele weitere gibt es gedruckt.",
    sections: [
      {
        paragraphs: [
          "Jede Familie hat eine Nummer. Unter ihr stehen Mann und Frau mit Geburt, Heirat und Tod, darunter die Kinder. Heiratet ein Kind im Ort, verweist eine Nummer auf die Familie, die es gründet, und von dort zurück auf die Eltern.",
          "So folgst du einer Linie über Generationen, ohne im Kirchenbuch Jahr für Jahr zu blättern. Die Zeichen sind dieselben wie im Stammbaum: * geboren, ~ getauft, ⚭ verheiratet, † gestorben.",
        ],
        title: "Wie ist ein Ortsfamilienbuch aufgebaut?",
      },
      {
        paragraphs: [
          "Der Verein für Computergenealogie (CompGen) stellt viele Ortsfamilienbücher kostenlos auf online-ofb.de, mit einer Suche über alle Bücher zugleich.",
          "Gedruckte Ortsfamilienbücher haben genealogische Vereine, die Deutsche Nationalbibliothek und oft die Bibliotheken der Kreise. Im GenWiki steht für viele Orte, ob es ein Ortsfamilienbuch gibt.",
        ],
        title: "Wo findet man Ortsfamilienbücher?",
      },
      {
        paragraphs: [
          "Ein Ortsfamilienbuch ist eine abgeleitete Quelle. Jemand hat die Kirchenbücher gelesen, abgeschrieben und die Einträge Familien zugeordnet, und dabei können Lesefehler und falsche Zuordnungen entstehen, etwa wenn zwei Männer gleichen Namens im Ort lebten.",
          "Nutze es als Wegweiser, prüfe jede Angabe am Kirchenbuch und nenne beide als Quelle. Ältere Bücher heißen Ortssippenbuch; der Name stammt aus den 1930er Jahren.",
        ],
        title: "Ist ein Ortsfamilienbuch eine gute Quelle?",
      },
    ],
    title: "Ortsfamilienbuch",
  },
  passagierliste: {
    description:
      "Wo du Passagierlisten deutscher Auswanderer findest: die Hamburger Listen von 1850 bis 1934, was von den Bremer Listen erhalten ist und die Ankunftslisten in New York.",
    lead: "Die Hamburger Passagierlisten von 1850 bis 1934 sind erhalten, die Bremer zum größten Teil verloren. Wer über Bremen auswanderte, findet sich oft in den Ankunftslisten der USA, die FamilySearch kostenlos zeigt.",
    sections: [
      {
        paragraphs: [
          "Das Staatsarchiv Hamburg verwahrt die Listen der Auswandererschiffe von 1850 bis 1934. Sie nennen Name, Alter, Beruf, Herkunftsort und Ziel. Durchsuchen kannst du sie bei Ancestry (kostenpflichtig) und bei FamilySearch.",
        ],
        title: "Wo findet man die Hamburger Passagierlisten?",
      },
      {
        paragraphs: [
          "Bremen schrieb Passagierlisten seit 1832 vor. Die Listen vor 1907 wurden aus Platzmangel nach wenigen Jahren vernichtet, die von 1898 bis 1919 verbrannten im Zweiten Weltkrieg bei einem Bombenangriff. Vollständig erhalten sind nur die Jahrgänge 1907/08, 1913/14 und 1920 bis 1939.",
          "Alle erhaltenen Listen sind auf passagierlisten.de durchsuchbar. Die Originale von 1920 bis 1939 liegen im Archiv der Handelskammer Bremen.",
        ],
        title: "Was ist von den Bremer Listen erhalten?",
      },
      {
        paragraphs: [
          "Schiffe, die in New York ankamen, mussten eine Liste ihrer Passagiere abgeben. FamilySearch zeigt sie kostenlos, von 1820 bis 1891 (Castle Garden), von 1892 bis 1924 (Ellis Island) und von 1925 bis 1957.",
          "Die Ankunftsliste ersetzt oft eine verlorene Bremer Liste. Ab 1907 nennt sie auch einen nahen Verwandten in der Heimat, oft mit Wohnort.",
        ],
        title: "Wo stehen Auswanderer in den Ankunftslisten der USA?",
      },
      {
        paragraphs: [
          "Emilie Auguste Lindner aus der Beispielfamilie von Urahn wanderte 1848 über Hamburg aus, zwei Jahre bevor die Hamburger Listen beginnen. Sie findet sich 1850 im Zensus der USA.",
          "Fehlt eine Liste, helfen die Auswanderungsakten im Archiv des Heimatorts, Anzeigen in Zeitungen und die Volkszählungen im neuen Land.",
        ],
        title: "Was tun, wenn die Passagierliste fehlt?",
      },
    ],
    title: "Passagierlisten von Auswanderern",
  },
  personenstandsregister: {
    description:
      "Wie du Geburts-, Heirats- und Sterbeurkunden deiner Vorfahren bekommst: die Fristen nach § 5 PStG, wer Urkunden erhält, was sie kosten und wo ältere Register liegen.",
    lead: "Geburten-, Ehe- und Sterberegister bleiben 110, 80 und 30 Jahre beim Standesamt und gehen dann an ein Archiv. Urkunden aus dem Standesamt bekommen die Person selbst, ihr Ehegatte, ihre Vorfahren und ihre Nachkommen.",
    sections: [
      {
        paragraphs: [
          "In Preußen tragen Standesämter seit dem 1. Oktober 1874 Geburten, Ehen und Sterbefälle ein, im übrigen Deutschen Reich seit dem 1. Januar 1876. Links des Rheins gab es Zivilregister schon seit der französischen Zeit um 1800.",
        ],
        title: "Seit wann gibt es Standesämter?",
      },
      {
        paragraphs: [
          "Solange ein Eintrag beim Standesamt liegt, gilt § 62 des Personenstandsgesetzes. Urkunden bekommen die Person, um die es geht, ihr Ehegatte oder Lebenspartner, ihre Vorfahren und ihre Nachkommen. Andere müssen ein rechtliches Interesse glaubhaft machen.",
          "Den Antrag stellst du bei dem Standesamt, das den Fall beurkundet hat, also am Ort der Geburt, der Heirat oder des Todes. Eine Urkunde kostet in Berlin 12 Euro, jede weitere gleichzeitig bestellte 6 Euro (Stand Dezember 2026); andere Länder haben eigene Gebühren.",
        ],
        title: "Wer bekommt eine Urkunde vom Standesamt?",
      },
      {
        paragraphs: [
          "Nach § 5 Abs. 5 des Personenstandsgesetzes bewahrt das Standesamt die Register eine feste Zeit auf und bietet sie danach dem zuständigen Archiv an, meist dem Stadt- oder Kreisarchiv. Dort gilt das Archivrecht, und in der Regel darf jeder sie für seine Forschung einsehen.",
        ],
        table: {
          caption: "Wie lange die Register beim Standesamt bleiben",
          head: ["Register", "Frist", "Im Archiv (Stand 2026)"],
          rows: [
            ["Geburtenregister", "110 Jahre", "Geburten bis 1916"],
            ["Eheregister", "80 Jahre", "Ehen bis 1946"],
            ["Sterberegister", "30 Jahre", "Sterbefälle bis 1996"],
          ],
        },
        title: "Wann gehen die Register ins Archiv?",
      },
      {
        paragraphs: [
          "Register aus Schlesien, Pommern, Ost- und Westpreußen liegen heute meist in polnischen oder russischen Archiven. Was 1945 in den Westen kam, verwahrt das Standesamt I in Berlin.",
          "Die Geburtsurkunde von Kurt Wolf aus der Beispielfamilie, ausgestellt 1907 vom Standesamt Breslau III, kam 2009 als Abschrift aus dem Staatsarchiv Wrocław.",
        ],
        title: "Wo liegen die Register der früheren Ostgebiete?",
      },
    ],
    title: "Personenstandsregister einsehen",
  },
  stammbaum: {
    description:
      "Was ein Stammbaum ist und wie er sich von Ahnentafel, Nachfahrentafel und Stammtafel unterscheidet, mit einer Zeichnung der Formen und den ersten Schritten zum eigenen Stammbaum.",
    lead: "Ein Stammbaum zeigt im engen Sinn die Nachkommen eines Paares, eine Ahnentafel die Vorfahren einer Person. Im Alltag heißt jede Darstellung einer Familie Stammbaum.",
    sections: [
      {
        paragraphs: [
          "Wer genau sein will, unterscheidet nach der Richtung. Die Ahnentafel geht von einer Person nach oben zu ihren Eltern, Großeltern und weiter, Nachfahren- und Stammtafel gehen von einem Paar nach unten.",
        ],
        table: {
          caption: "Formen der Familiendarstellung",
          head: ["Form", "Geht aus von", "Zeigt"],
          rows: [
            [
              "Stammbaum (im Alltag)",
              "einer Person oder einem Paar",
              "Vorfahren und Nachkommen zusammen",
            ],
            ["Ahnentafel", "einer Person", "alle Vorfahren"],
            [
              "Nachfahrentafel",
              "einem Paar",
              "alle Nachkommen, auch über die Töchter",
            ],
            [
              "Stammtafel",
              "einem Paar",
              "die Nachkommen über die Söhne, eine Namenslinie",
            ],
          ],
        },
        title: "Was ist der Unterschied zwischen Stammbaum und Ahnentafel?",
      },
      {
        paragraphs: [
          "Das Bild geht auf die Wurzel Jesse zurück, eine Darstellung des Mittelalters. Aus dem schlafenden Jesse wächst ein Baum, der die Vorfahren Jesu trägt.",
          "Adelsfamilien übernahmen das Bild für ihre Stammbäume, mit dem ältesten Paar am Stamm und den Nachkommen in den Ästen.",
        ],
        title: "Woher kommt das Bild vom Baum?",
      },
      {
        paragraphs: [
          "Fang bei dir an und geh Generation für Generation zurück, zu Eltern, Großeltern und Urgroßeltern. Schreib zu jeder Angabe auf, woher sie stammt, ob aus einer Urkunde, dem Familienstammbuch oder einer Erzählung.",
          "Ab vier Generationen wird Papier eng. Ein Programm zeichnet dieselbe Familie als Baum, Ahnentafel oder Fächer und hält die Quellen bei den Personen. In Urahn zeigt der „Baum“ eine Person mit Vorfahren, Partnern und Nachkommen, „Fächer“ und „Ahnentafel“ zeigen nur die Vorfahren.",
        ],
        title: "Wie fängt man einen Stammbaum an?",
      },
      {
        paragraphs: [
          "Jede Generation verdoppelt die Zahl: 2 Eltern, 4 Großeltern, 8 Urgroßeltern, in der zehnten Generation 1.024 Vorfahren. Weil Verwandte untereinander heirateten, kommen manche Vorfahren mehrfach vor, das heißt Ahnenschwund.",
        ],
        title: "Wie viele Vorfahren hat man?",
      },
    ],
    title: "Stammbaum, Ahnentafel und Stammtafel",
  },
  toterPunkt: {
    description:
      "Was du tun kannst, wenn deine Ahnenforschung an einem toten Punkt hängt: Namensvarianten, Nachbarorte, Paten und Zeugen, Ortsfamilienbücher, Auswanderung und DNA.",
    lead: "Ein toter Punkt ist ein Vorfahr, dessen Eltern keine Quelle nennt. Oft hilft es, weiter um ihn herum zu suchen, in anderen Schreibweisen, in Nachbarorten, bei den Paten und Zeugen oder mit einem DNA-Test.",
    sections: [
      {
        paragraphs: [
          "Oft ist das Kirchenbuch verbrannt, der Name anders geschrieben, oder die Familie zog zu und ließ ihre Kinder anderswo taufen. Bei Frauen fehlt oft der Geburtsname, bei unehelich Geborenen der Vater.",
        ],
        title: "Warum endet eine Linie?",
      },
      {
        paragraphs: [
          "In den USA heißt die Suche über Freunde, Bekannte und Nachbarn „FAN Club“ (friends, associates, neighbors), nach der Genealogin Elizabeth Shown Mills. Wer mit einem Vorfahren Pate stand, mit ihm zog oder neben ihm wohnte, kam oft aus demselben Ort.",
        ],
        table: {
          caption: "Wege an einem toten Punkt vorbei",
          head: ["Weg", "Wonach du suchst"],
          rows: [
            [
              "Namensvarianten",
              "Schreibweisen nach Gehör, lateinische Formen, Lindner und Lintner",
            ],
            [
              "Heirat und Tod",
              "Der Heiratseintrag nennt oft Eltern und Herkunftsort, der Sterbeeintrag das Alter",
            ],
            ["Nachbarorte", "Kirchenbücher der umliegenden Pfarreien"],
            [
              "Paten und Zeugen",
              "Verwandte, die zur Herkunft der Familie führen",
            ],
            ["Ortsfamilienbuch", "Familien gleichen Namens im ganzen Ort"],
            [
              "Auswanderung",
              "Passagierlisten und Volkszählungen im neuen Land",
            ],
            ["DNA-Test", "Nachkommen der unbekannten Eltern"],
          ],
        },
        title: "Was hilft bei einem toten Punkt?",
      },
      {
        paragraphs: [
          "Die Linie Lindner in der Beispielfamilie von Urahn endet bei Johann Christoph Lindner, geboren um 1702. Seine Eltern sind nicht bekannt. Die nächsten Schritte wären die Kirchenbücher der Nachbarorte und die Paten seiner Kinder.",
        ],
        title: "Wie sieht ein toter Punkt aus?",
      },
      {
        paragraphs: [
          "Schreib auf, wo du schon gesucht hast und mit welchem Ergebnis, auch wenn es keines gab. Eine Notiz wie „Taufbuch 1695 bis 1710 durchgesehen, kein Johann Christoph“ erspart dir und anderen Jahre später dieselbe Suche.",
        ],
        title: "Wie hält man einen toten Punkt fest?",
      },
    ],
    title: "Toter Punkt in der Ahnenforschung",
  },
  volkszaehlung: {
    description:
      "Was die Volkszählung vom 17. Mai 1939 erfasste, was davon erhalten ist, wo die Ergänzungskarten liegen und wie du darin nach jüdischen Vorfahren suchst.",
    lead: "Bei der Volkszählung vom 17. Mai 1939 füllte jeder Haushalt eine Ergänzungskarte über die Abstammung aus. Das NS-Regime wollte damit jüdische Menschen erfassen, und für viele von ihnen ist die Karte heute eine der letzten Spuren vor Deportation und Mord. Erhalten sind die Karten der jüdischen Menschen, im Bundesarchiv im Bestand R 1509.",
    sections: [
      {
        paragraphs: [
          "Jede Person gab an, ob einer ihrer vier Großeltern Jude war, und dazu ihre Schul- und Berufsausbildung. Daher heißt die Karte „Ergänzungskarte für Angaben über Abstammung und Vorbildung“.",
        ],
        title: "Was fragte die Ergänzungskarte?",
      },
      {
        paragraphs: [
          "Im Bundesarchiv liegen Karten von etwa 130.000 Haushalten mit 277.531 jüdischen Menschen, rund 87 Prozent der damals 318.320 erfassten. Es fehlen Thüringen, die Rheinprovinz, die Regierungsbezirke Erfurt und Minden und einige bayerische Bezirke.",
        ],
        title: "Was ist von der Volkszählung 1939 erhalten?",
      },
      {
        paragraphs: [
          "Seit 2001 kannst du die Daten auf Antrag im Lesesaal des Bundesarchivs in Berlin-Lichterfelde einsehen; die Originalkarten werden nicht mehr vorgelegt.",
          "Online zeigt die Datenbank Mapping the Lives (mappingthelives.org) über 406.000 Menschen aus dieser Zählung und weiteren Quellen, mit ihren Adressen von 1939. Wer ermordet wurde, steht oft auch im Gedenkbuch des Bundesarchivs, das online frei durchsuchbar ist.",
          "Hinter jeder Karte steht ein Mensch mit Adresse, Beruf und Familie. Wer hier einen Vorfahren findet, kann ihm im Stammbaum seinen Platz zurückgeben, mit Namen, Daten und der Karte als Quelle.",
        ],
        title: "Wie sucht man in der Volkszählung 1939?",
      },
      {
        paragraphs: [
          "In Deutschland sind die Namenslisten der Volkszählungen meist vernichtet. Erhalten sind etwa die von Mecklenburg-Schwerin aus 1819, 1867, 1890 und 1900.",
          "Die Zählungen der USA seit 1790 sind fast vollständig erhalten, nur die von 1890 verbrannte 1921 fast ganz. Freigegeben werden sie nach 72 Jahren, die jüngste ist die von 1950.",
        ],
        title: "Gibt es Namenslisten anderer Volkszählungen?",
      },
    ],
    title: "Volkszählung 1939",
  },
};
