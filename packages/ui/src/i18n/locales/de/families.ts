export default {
  detail: {
    addChild: "Kind hinzufügen",
    addEvent: "Ereignis",
    addPartner: "Hinzufügen",
    children: "Kinder",
    delete: {
      action: "Familie löschen",
      description:
        "Die Ereignisse der Familie werden mitgelöscht. Die Personen bleiben erhalten.",
      title: "Diese Familie löschen?",
    },
    events: "Ereignisse der Familie",
    label: "Familie",
    media: "Medien",
    moveDown: "{{name}} nach unten verschieben",
    moveUp: "{{name}} nach oben verschieben",
    noChildren: "Noch keine Kinder.",
    noEvents: "Noch keine Ereignisse – zum Beispiel Heirat oder Aufgebot.",
    notFound: "Diese Familie gibt es nicht mehr",
    notes: "Notizen",
    partnerActions: "Aktionen für {{name}}",
    partners: "Partner",
    relationTo: "Verhältnis von {{child}} zu {{parent}}",
    removeChild: {
      description:
        "Die Person bleibt erhalten, nur ihre Verbindung zu dieser Familie wird gelöst.",
      label: "{{name}} aus der Familie entfernen",
      title: "{{name}} aus dieser Familie entfernen?",
    },
    removePartner: {
      description:
        "Die Person bleibt erhalten, ihr Platz in dieser Familie wird frei.",
      title: "{{name}} aus dieser Familie entfernen?",
    },
    replacePartner: "Durch andere Person ersetzen",
    sources: "Belege",
    swapPartners: "Plätze tauschen",
    type: "Art der Partnerschaft",
  },
  edit: {
    childrenHint:
      "Die Reihenfolge legst du mit den Pfeilen fest. Jede Änderung ist sofort gespeichert.",
    partnersHint:
      "Wer hier entfernt wird, bleibt als Person erhalten; nur der Platz in dieser Familie wird frei.",
  },
  link: {
    description: "Wähle eine Person, die schon im Projekt ist.",
    existingPerson: "Vorhandene Person verknüpfen …",
    newPerson: "Neue Person …",
    person: "Person",
    placeholder: "Person suchen …",
    refused: {
      "already-linked": "Die beiden sind schon verknüpft.",
      "family-full": "Diese Familie hat schon zwei Partner.",
      self: "Eine Person kann nicht mit sich selbst verknüpft werden.",
    },
    submit: "Verknüpfen",
    title: {
      child: "Kind verknüpfen",
      parent: "Elternteil verknüpfen",
      partner: "Partner verknüpfen",
    },
  },
  new: {
    action: "Neue Familie",
    description:
      "Wähle die Partner aus, die es schon gibt. Wer fehlt, lässt sich danach direkt in der Familie hinzufügen.",
    partner1: "Erste Person",
    partner2: "Zweite Person",
    title: "Neue Familie",
  },
  page: {
    figures: {
      ages: "Alter bei der Heirat",
      and: "und",
      children_one: "{{count}} Kind",
      children_other: "{{count}} Kinder",
      diedYoung_one: "eines starb als Kind",
      diedYoung_other: "{{count}} starben als Kind",
      inFamily: "in dieser Familie",
      span: "zwischen erstem und letztem Kind",
      untilDeath: "verheiratet, bis {{name}} starb",
      untilDivorce: "verheiratet bis zur Scheidung",
      years_one: "{{count}} Jahr",
      years_other: "{{count}} Jahre",
    },
    generations: {
      openFamily: "Familie öffnen",
      title: "Drei Generationen",
      unknownParents: "Eltern unbekannt",
    },
    otherUnions: "Weitere Verbindungen",
    showInTree: "Im Stammbaum zeigen",
    story: {
      child_birth: "{{name}} wird geboren",
      child_death: "{{name}} stirbt",
      empty:
        "Noch nichts zu erzählen. Mit einer Heirat oder den Geburten der Kinder entsteht hier der Lauf der gemeinsamen Jahre.",
      partner_death: "{{name}} stirbt",
      title: "Gemeinsame Zeit",
      yearsIn_one: "nach {{count}} Jahr",
      yearsIn_other: "nach {{count}} Jahren",
    },
  },
  register: {
    children: "Kinder",
    empty: "Noch keine Familien",
    emptyHint:
      "Familien entstehen von selbst, sobald du Eltern, Partner oder Kinder verknüpfst. Du kannst auch hier eine neue beginnen.",
    marriage: "Heirat",
    noMatch: "Keine Familie passt zu deiner Suche.",
    partners: "Partner",
    place: "Ort",
    search: "Familien suchen",
    type: "Art",
  },
  title: "Familien",
  unknownPartner: "unbekannt",
} as const;
