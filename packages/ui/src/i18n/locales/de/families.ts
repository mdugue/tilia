export default {
  detail: {
    addChild: "Kind hinzufügen",
    addEvent: "Ereignis",
    addPartner: "Hinzufügen",
    children: "Kinder",
    delete: {
      action: "Familie löschen",
      description:
        "Die Verbindung wird mit ihren Ereignissen und Verknüpfungen entfernt. Die Personen selbst bleiben erhalten.",
      title: "Diese Familie löschen?",
    },
    events: "Ereignisse der Familie",
    label: "Familie",
    media: "Medien",
    moveDown: "{{name}} nach unten verschieben",
    moveUp: "{{name}} nach oben verschieben",
    noChildren: "Keine Kinder erfasst.",
    noEvents: "Noch keine Ereignisse, z. B. Heirat oder Aufgebot.",
    notFound: "Familie nicht gefunden",
    notes: "Notizen",
    partnerActions: "Aktionen für {{name}}",
    partners: "Partner",
    relationTo: "Verhältnis von {{child}} zu {{parent}}",
    removeChild: {
      description:
        "Das Kind wird nur aus dieser Familie gelöst, die Person bleibt erhalten.",
      label: "{{name}} aus der Familie lösen",
      title: "{{name}} aus dieser Familie lösen?",
    },
    removePartner: {
      description:
        "Die Person bleibt erhalten, ihr Platz in dieser Familie wird frei.",
      title: "{{name}} aus dieser Familie lösen?",
    },
    replacePartner: "Durch andere Person ersetzen",
    sources: "Quellen",
    swapPartners: "Plätze tauschen",
    tasks: "Aufgaben",
    type: "Art der Verbindung",
  },
  link: {
    description: "Wähle eine Person, die bereits im Baum erfasst ist.",
    existingPerson: "Vorhandene Person verknüpfen …",
    newPerson: "Neue Person …",
    person: "Person",
    placeholder: "Person suchen …",
    refused: {
      "already-linked": "Diese Verknüpfung besteht bereits.",
      "family-full": "Diese Familie hat bereits zwei Partner.",
      self: "Eine Person kann nicht mit sich selbst verknüpft werden.",
    },
    submit: "Verknüpfen",
    title: {
      child: "Kind verknüpfen",
      parent: "Elternteil verknüpfen",
      partner: "Partner(in) verknüpfen",
    },
  },
  new: {
    action: "Neue Familie",
    description:
      "Wähle die Partner, soweit sie schon erfasst sind. Fehlende Personen kannst du danach direkt in der Familie anlegen.",
    partner1: "Erste Person",
    partner2: "Zweite Person",
    title: "Neue Familie",
  },
  register: {
    children: "Kinder",
    empty: "Noch keine Familien",
    emptyHint:
      "Familien entstehen, sobald du Eltern, Partner oder Kinder verknüpfst – oder du legst hier eine an.",
    marriage: "Heirat",
    noMatch: "Keine Familie passt zur Suche.",
    partners: "Partner",
    place: "Ort",
    search: "Familien durchsuchen",
    type: "Art",
  },
  title: "Familien",
  unknownPartner: "unbekannt",
} as const;
