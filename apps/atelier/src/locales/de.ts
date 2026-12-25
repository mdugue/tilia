import type { Messages } from "@urahn/ui/extension";

export const de: Messages = {
  account: {
    as: "Angemeldet als {{email}}",
    section: "Konto",
    signOut: "Abmelden",
  },
  find: {
    adoptLabel: "{{name}} übernehmen",
    adopted: "{{name}} übernommen",
    again: "Noch einmal suchen",
    agrees: "Was übereinstimmt",
    clues: {
      hint: "Hier passt nur ein Teil. Es kann auch jemand mit demselben Namen sein.",
      title: "Spuren zum Nachprüfen",
    },
    complete: "Alle Verwandten aus diesem Eintrag stehen schon im Baum.",
    confidence: {
      likely: "Wahrscheinlich dieselbe Person bei {{site}}",
      possible: "Vielleicht dieselbe Person bei {{site}}",
    },
    differs: "Was abweicht",
    doubt: {
      apart: "Die beiden haben nicht zur selben Zeit gelebt.",
      parent_age:
        "Der Elternteil wäre bei der Geburt des Kindes zu jung gewesen.",
      parent_dead: "Das Kind wäre nach dem Tod des Elternteils geboren.",
    },
    failed:
      "Die Suche ist gerade nicht möglich. Versuch es später noch einmal.",
    intro:
      "Vergleicht den Baum mit WikiTree, mit alten Zeitungen im Deutschen Zeitungsportal und mit Akten deutscher Archive in der Deutschen Digitalen Bibliothek. Name, Lebensdaten und nächste Verwandte gehen dafür an ein Sprachmodell, die Suchwörter auch an diese Seiten.",
    key: {
      hint: "Deine Suchen laufen über deinen eigenen Schlüssel und werden dir dort berechnet. Er bleibt in diesem Browser und geht nur bei einer Suche an den Server von Atelier, der ihn nicht speichert.",
      label: "Dein Schlüssel fürs Vercel AI Gateway",
      noCredit: "Das Guthaben deines Schlüssels reicht nicht für die Suche.",
      refused:
        "Der Schlüssel wurde nicht angenommen. Entferne ihn und trag einen anderen ein.",
      remove: "Schlüssel entfernen",
      save: "Schlüssel merken",
      where: "Woher bekomme ich einen?",
    },
    missing: "Verwandte, die hier fehlen",
    noRelatives: "Der Eintrag nennt keine Verwandten.",
    nothing: "Nichts Passendes gefunden.",
    notice: {
      adopt: "Als Fundstelle angeben",
      adoptLabel: "{{issue}} als Fundstelle angeben",
      adopted: "Fundstelle angegeben",
      archive: {
        likely: "Wahrscheinlich diese Person in einer Archivakte",
        possible: "Vielleicht diese Person in einer Archivakte",
        wording:
          "So beschreibt das Archiv die Akte ({{site}}). Was darin steht, zeigt erst die Akte selbst.",
      },
      check: "Was es klären würde",
      cited: "Steht als Fundstelle an dieser Person.",
      contradicts: "Was Zeitungen und Akten anders sagen",
      newspaper: {
        likely: "Wahrscheinlich diese Person in der Zeitung",
        possible: "Vielleicht diese Person in der Zeitung",
        wording:
          "Maschinell gelesener Text ({{site}}). Prüf den Wortlaut am Bild der Seite.",
      },
      next: "Das würde es klären: {{check}}",
      page: "S. {{page}}",
      relative: {
        adopt: "Bei {{name}} als Fundstelle angeben",
        cited: "Steht als Fundstelle bei {{name}}.",
        likely: "Wahrscheinlich {{name}} ({{relation}})",
        possible: "Vielleicht {{name}} ({{relation}})",
      },
      supports: "Was Zeitungen und Akten bestätigen",
      unsettled: "Noch nicht gesichert, ob es dieselbe Person ist.",
    },
    objections: "Einwände der Gegenprüfung",
    relation: {
      child: "Kind",
      child_F: "Tochter",
      child_M: "Sohn",
      parent: "Elternteil",
      parent_F: "Mutter",
      parent_M: "Vater",
      partner: "Partner",
      partner_F: "Partnerin",
      partner_M: "Partner",
      sibling: "Geschwister",
      sibling_F: "Schwester",
      sibling_M: "Bruder",
    },
    searching: "Sucht … Das kann ein paar Minuten dauern.",
    start: "Verwandte suchen",
    state: {
      contradicts: "Im Baum steht hier",
      elsewhere: "Vielleicht schon im Baum",
    },
    steps: {
      read: "Liest {{what}} bei {{site}}",
      review: "Prüft die Treffer gegen",
      search: "Sucht bei {{site}} nach {{what}}",
    },
    title: "Verwandte finden",
    unreachable: "{{site}}: keine Antwort. Dort kann es trotzdem etwas geben.",
  },
  leads: {
    columns: {
      clues: "Bekannt",
      missing: "Es fehlt",
      name: "Person",
      search: "Suche",
    },
    empty: {
      description:
        "Hier stehen verstorbene Personen, denen Eltern fehlen und über die genug bekannt ist.",
      title: "Keine lohnende Suche",
    },
    intro:
      "Geschätzt nur aus deinem Baum. Ob WikiTree die Person kennt, zeigt erst die Suche.",
    missing: {
      both: "Beide Eltern",
      father: "Vater",
      mother: "Mutter",
      one: "Ein Elternteil",
    },
    relatives_one: "{{count}} Verwandte",
    relatives_other: "{{count}} Verwandte",
    search: {
      failed: "Nicht möglich",
      found_one: "{{count}} Fund",
      found_other: "{{count}} Funde",
      nothing: "Nichts gefunden",
      searching: "Sucht …",
    },
    title: "Lohnende Suchen",
  },
};
