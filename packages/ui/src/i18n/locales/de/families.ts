export default {
  detail: {
    addChild: "Kind hinzufügen",
    addEvent: "Ereignis hinzufügen",
    children: "Kinder",
    delete: {
      description:
        "Die Ereignisse der Familie werden mitgelöscht. Die Personen bleiben erhalten.",
      title: "Diese Familie löschen?",
    },
    frame: {
      addEnd: "Ende eintragen",
      addStart: "Beginn eintragen",
      death: "Tod von {{name}}",
      end: "Ende",
      start: "Beginn",
      title: "Beginn und Ende",
    },
    move: "{{name}} verschieben",
    relationTo: "Verhältnis von {{child}} zu {{parent}}",
    removeChild: {
      label: "{{name}} aus der Familie entfernen",
    },
    swapPartners: "Plätze tauschen",
    type: "Art der Partnerschaft",
  },
  link: {
    description:
      "Suche die Person im Projekt oder lege sie mit ihrem Namen neu an.",
    person: "Person",
    placeholder: "Person suchen …",
    merged:
      "{{first}} und {{second}} hatten schon eine gemeinsame Familie. Alle Kinder stehen jetzt dort.",
    refused: {
      "couple-exists": "Die beiden haben schon eine gemeinsame Familie.",
      "already-linked": "Die beiden sind schon verknüpft.",
      "family-full": "Diese Familie hat schon zwei Partner.",
      self: "Eine Person kann nicht mit sich selbst verknüpft werden.",
    },
    submit: "Verknüpfen",
    title: {
      child: "Kind hinzufügen",
      parent: "Elternteil hinzufügen",
      partner: "Partner hinzufügen",
      sibling: "Geschwister hinzufügen",
    },
  },
  new: {
    coupleExists:
      "{{first}} und {{second}} haben schon eine gemeinsame Familie. Hier ist sie.",
    action: "Neue Familie",
    description:
      "Wähle die Partner aus, die es schon gibt. Wer fehlt, lässt sich danach direkt in der Familie hinzufügen.",
    partner1: "Erste Person",
    partner2: "Zweite Person",
    title: "Neue Familie",
  },
  page: {
    elsewhere: "Das änderst du auf der Seite der jeweiligen Familie.",
    figures: {
      ages: "Alter bei der Heirat",
      and: "und",
      children_one: "{{count}} Kind",
      children_other: "{{count}} Kinder",
      diedYoung_one: "eines starb als Kind",
      diedYoung_other: "{{count}} starben als Kind",
      inFamily: "in dieser Familie",
      span: "zwischen erstem und letztem Kind",
      until: {
        civil: {
          annulment: "verpartnert bis zur Annullierung",
          death: "verpartnert, bis {{name}} starb",
          divorce: "verpartnert bis zur Aufhebung",
          separation: "verpartnert bis zur Trennung",
        },
        married: {
          annulment: "verheiratet bis zur Annullierung",
          death: "verheiratet, bis {{name}} starb",
          divorce: "verheiratet bis zur Scheidung",
          separation: "verheiratet bis zur Trennung",
        },
        together: {
          annulment: "zusammen bis zur Annullierung",
          death: "zusammen, bis {{name}} starb",
          divorce: "zusammen bis zur Scheidung",
          separation: "zusammen bis zur Trennung",
        },
      },
      years_one: "{{count}} Jahr",
      years_other: "{{count}} Jahre",
    },
    generations: {
      openFamily: "Familie anzeigen",
      title: "Eltern",
      unknownParents: "Eltern unbekannt",
    },
    otherUnions: "Weitere Verbindungen",
    showInTree: "Im Stammbaum zeigen",
    story: {
      foreign:
        "Ausgegraute Einträge gehören zu einer Person. Du änderst sie auf deren Seite.",
      child_birth: "{{name}} wird geboren",
      child_death: "{{name}} stirbt",
      empty:
        "Noch keine Ereignisse. Trage eine Heirat oder die Geburten der Kinder ein, dann erscheinen hier die gemeinsamen Jahre.",
      partner_death: "{{name}} stirbt",
      title: "Gemeinsame Zeit",
      yearsIn_one: "nach {{count}} Jahr",
      yearsIn_other: "nach {{count}} Jahren",
    },
    ways: {
      birth: "Geburt von {{name}}",
      label: "Die Wege von {{names}}",
      play: "Beide Wege abspielen",
      title: "Zwei Wege, die sich treffen",
    },
  },
  register: {
    children: "Kinder",
    empty: "Noch keine Familien",
    emptyHint:
      "Familien entstehen von selbst, sobald du Eltern, Partner oder Kinder verknüpfst. Du kannst hier auch eine neue anlegen.",
    marriage: "Heirat",
    noMatch: "Keine Familie passt zu deiner Suche.",
    partners: "Partner",
    place: "Ort",
    search: "Familien suchen",
    type: "Art",
  },
  ties: {
    action: "Zusammenführen",
    description:
      "Über diese Kinder sagen die beiden Einträge der Familie Verschiedenes. Es gilt, was du auswählst.",
    inMerge: "Über diese Kinder sagen die Einträge Verschiedenes",
    question: "{{child}} als Kind von {{parent}}",
    title: "Was stimmt?",
  },
  title: "Familien",
  unknownPartner: "unbekannt",
} as const;
