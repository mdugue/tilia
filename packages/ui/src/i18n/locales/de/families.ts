export default {
  detail: {
    addChild: "Kind hinzufügen",
    addEvent: "Ereignis",
    addPartner: "Hinzufügen",
    children: "Kinder",
    delete: {
      action: "Familie löschen",
      description:
        "Die Familie wird mit ihren Ereignissen gelöscht. Die Personen selbst bleiben erhalten. Das lässt sich rückgängig machen.",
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
        "Nur die Verknüpfung wird entfernt – die Person bleibt erhalten.",
      label: "{{name}} aus der Familie entfernen",
      title: "{{name}} aus dieser Familie entfernen?",
    },
    removePartner: {
      description:
        "Die Person bleibt erhalten. Ihr Platz in dieser Familie wird frei.",
      title: "{{name}} aus dieser Familie entfernen?",
    },
    replacePartner: "Durch andere Person ersetzen",
    sources: "Belege",
    swapPartners: "Plätze tauschen",
    tasks: "Aufgaben",
    type: "Art der Partnerschaft",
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
