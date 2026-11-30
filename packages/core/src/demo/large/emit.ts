import type { HistoricalDate } from "../../dates";
import type { ParticipantInput } from "../../store/commands";
import type { DemoBuilder } from "../kit/builder";
import {
  aboutYear,
  afterYear,
  ageAt,
  betweenYears,
  beforeYear,
  calculatedYear,
  estimatedYear,
  exactDay,
  jdnOf,
  monthOnly,
  periodOfYears,
  yearOfJdn,
  yearOnly,
  yearsToDays,
} from "../kit/dates";
import type { Rng } from "../kit/prng";
import type { Culture, DemoCatalog, PersonInfo } from "../model";
import { anglicise, angliciseGiven, latinise, pickOccupation } from "./names";
import { placeIdOf } from "./places";
import type { PlaceIds } from "./places";
import { DEMO_TODAY } from "./simulate";
import type { SimFamily, SimPerson, SimResult } from "./simulate";
import { findVillage, usesJulian } from "./villages";

const cultureAt = (settlement: string): Culture =>
  findVillage(settlement)?.culture ?? "de";

/*
 * Turns the simulated persons and families into rows: names, vital events
 * with realistic register habits (baptism days after the birth, burial days
 * after the death), occupations, military service, emigration, censuses and
 * the roles other people play in those events.
 */

export interface EmitContext {
  builder: DemoBuilder;
  rng: Rng;
  places: PlaceIds;
  catalog: DemoCatalog;
  sim: SimResult;
  /** Simulated persons by id (showcase seeds included). */
  byId: Map<string, SimPerson>;
  /** Adults per village, for godparents and witnesses. */
  neighbours: Map<string, SimPerson[]>;
}

const labelOf = (person: SimPerson): string =>
  `${person.given} ${person.surname}`.trim();

const churchOf = (settlement: string): string => {
  const village = findVillage(settlement);
  return village && village.key === settlement ? village.church : settlement;
};

const exact = (person: SimPerson, jdn: number): HistoricalDate =>
  exactDay(jdn, usesJulian(person.village, jdn) ? "JULIAN" : "GREGORIAN");

// --- Recorded dates --------------------------------------------------------------

interface Recorded {
  date: HistoricalDate;
  /** The register names the day, so a baptism or burial can follow. */
  isExact: boolean;
}

const vague = (date: HistoricalDate): Recorded => ({ date, isExact: false });

const VAGUE_BIRTH_CHANCE = 0.07;
const ROOTLESS_EXACT_CHANCE = 0.15;
/** From the civil registers on, a spouse's birth date is simply known. */
const VAGUE_ORIGIN_UNTIL = 1876;

const rootlessBirth = (rng: Rng, person: SimPerson): Recorded => {
  const roll = rng.next();
  const isModern = yearOfJdn(person.birth) >= VAGUE_ORIGIN_UNTIL;
  if (isModern || roll < ROOTLESS_EXACT_CHANCE) {
    return { date: exact(person, person.birth), isExact: true };
  }
  if (roll < 0.65) {
    return vague(aboutYear(person.birth));
  }
  if (roll < 0.9) {
    return vague(calculatedYear(person.birth));
  }
  return vague(estimatedYear(person.birth));
};

const recordedBirth = (rng: Rng, person: SimPerson): Recorded => {
  if (person.rootless) {
    return rootlessBirth(rng, person);
  }
  if (!rng.chance(VAGUE_BIRTH_CHANCE)) {
    return { date: exact(person, person.birth), isExact: true };
  }
  const roll = rng.next();
  if (roll < 0.4) {
    return vague(yearOnly(person.birth));
  }
  return vague(roll < 0.7 ? monthOnly(person.birth) : aboutYear(person.birth));
};

const VAGUE_DEATH_CHANCE = 0.09;
const OLD_REGISTER_UNTIL = 1800;

const recordedDeath = (
  rng: Rng,
  person: SimPerson,
  death: number
): Recorded => {
  if (!rng.chance(VAGUE_DEATH_CHANCE)) {
    return { date: exact(person, death), isExact: true };
  }
  const roll = rng.next();
  const isOld = yearOfJdn(death) < OLD_REGISTER_UNTIL;
  if (isOld && roll < 0.25) {
    return vague(beforeYear(death, rng.int(1, 3)));
  }
  if (isOld && roll < 0.4) {
    return vague(afterYear(death, 1));
  }
  if (roll < 0.6) {
    return vague(betweenYears(death, rng.int(0, 2), rng.int(1, 2)));
  }
  return vague(yearOnly(death));
};

// --- Names -----------------------------------------------------------------------

const LATIN_UNTIL = 1800;
const LATIN_CHANCE = 0.35;
const MARRIED_NAME_FROM = 1800;
const MARRIED_NAME_CHANCE = 0.5;

const addExtraNames = (context: EmitContext, person: SimPerson): void => {
  const { builder, rng } = context;
  const { village } = person;
  const year = yearOfJdn(person.birth);
  const isOldCatholic =
    village.confession === "catholic" &&
    village.culture === "de" &&
    year < LATIN_UNTIL;
  if (isOldCatholic && rng.chance(LATIN_CHANCE)) {
    builder.addName(person.id, {
      given: latinise(person.given),
      language: "la",
      sortOrder: 1,
      surname: person.surname,
      type: "variant",
    });
  }
  const english = anglicise(person.surname);
  const isImmigrant =
    person.emigrated !== undefined &&
    village.culture === "us" &&
    ageAt(person.birth, person.emigrated) >= 16;
  if (isImmigrant) {
    builder.addName(person.id, {
      given: angliciseGiven(person.given),
      language: "en",
      sortOrder: 2,
      surname: english,
      type: "immigrant",
    });
  }
};

const addMarriedName = (context: EmitContext, family: SimFamily): void => {
  const { builder, rng } = context;
  const { husband, wife } = family;
  const isModern = yearOfJdn(family.marriage) >= MARRIED_NAME_FROM;
  if (wife.showcase || !isModern || !rng.chance(MARRIED_NAME_CHANCE)) {
    return;
  }
  builder.addName(wife.id, {
    date: {
      date: { calendar: "GREGORIAN", year: yearOfJdn(family.marriage) },
      kind: "after",
    },
    given: wife.given,
    sortOrder: 3,
    surname: husband.surname,
    type: "married",
  });
};

// --- Roles -----------------------------------------------------------------------

const GODPARENT_UNTIL = 1930;
const GODPARENT_CHANCE = 0.32;
const PHRASE_CHANCE = 0.3;
const MIDWIFE_CHANCE = 0.08;
const PROBES = 8;
const MIN_SPONSOR_AGE = 17;
const MAX_SPONSOR_AGE = 62;

const PHRASES = [
  "Meister Gottlieb Zschoche, Bäcker allhier",
  "Jungfer Anna Rosina Teichmannin",
  "Herr Pfarrer M. Christian Wünsche",
  "des Schulmeisters Eheweib Maria Elisabeth",
  "Hans Georg Voigt, Erbrichter",
  "Frau Müllerin Sophia Graupnerin",
  "der hiesige Förster Johann Köhler",
  "Jungfer Christiana Hänelin, des Schmieds Tochter",
] as const;

const MIDWIVES = [
  "Hebamme Maria Schreiberin",
  "die Wehmutter Anna Kretzschmarin",
  "Hebamme Rosina Thalheimin",
] as const;

const isSponsorAt = (person: SimPerson, day: number): boolean => {
  const age = ageAt(person.birth, day);
  const alive = person.death === null || person.death > day;
  return alive && age >= MIN_SPONSOR_AGE && age <= MAX_SPONSOR_AGE;
};

/** Adults of the village at that day, relatives of the parents first. */
const pickSponsors = (
  context: EmitContext,
  child: SimPerson,
  day: number
): SimPerson[] => {
  const { rng } = context;
  const result = new Map<string, SimPerson>();
  const father = context.byId.get(child.fatherId ?? "");
  const relatives = [
    ...(father?.origin?.children ?? []),
    ...(context.byId.get(child.motherId ?? "")?.origin?.children ?? []),
  ].filter(
    (person) => person.id !== child.fatherId && person.id !== child.motherId
  );
  const pool = context.neighbours.get(child.birthPlace) ?? [];
  for (let probe = 0; probe < PROBES && result.size < 2; probe += 1) {
    const fromFamily = relatives.length > 0 && rng.chance(0.5);
    const source = fromFamily ? relatives : pool;
    if (source.length > 0) {
      const person = rng.pick(source);
      if (isSponsorAt(person, day)) {
        result.set(person.id, person);
      }
    }
  }
  return [...result.values()];
};

const baptismRoles = (
  context: EmitContext,
  child: SimPerson,
  day: number
): { participants: ParticipantInput[]; sponsors: SimPerson[] } => {
  const { rng } = context;
  const participants: ParticipantInput[] = [];
  const isOld = yearOfJdn(day) < GODPARENT_UNTIL;
  if (!isOld || !rng.chance(GODPARENT_CHANCE)) {
    return { participants, sponsors: [] };
  }
  const sponsors = pickSponsors(context, child, day);
  for (const sponsor of sponsors) {
    participants.push({ personId: sponsor.id, role: "godparent" });
  }
  if (rng.chance(PHRASE_CHANCE)) {
    participants.push({
      personId: null,
      personPhrase: rng.pick(PHRASES),
      role: "godparent",
    });
  }
  if (rng.chance(MIDWIFE_CHANCE)) {
    participants.push({
      personId: null,
      personPhrase: rng.pick(MIDWIVES),
      role: "midwife",
    });
  }
  return { participants, sponsors };
};

// --- Vital events ------------------------------------------------------------------

const BAPTISM_UNTIL = 1960;
const QUICK_BAPTISM_UNTIL = 1900;
const BURIAL_UNTIL = 1950;
const BURIAL_CHANCE = 0.7;

const CAUSES_OLD = [
  "Blattern",
  "Schwindsucht",
  "hitziges Fieber",
  "Auszehrung",
  "Stickfluss",
  "Altersschwäche",
  "Ruhr",
  "Wassersucht",
] as const;
const CAUSES_INFANT = ["Krämpfe", "Zahnen", "Schwäche", "Blattern"] as const;
const CAUSE_CHANCE = 0.14;
const CAUSE_UNTIL = 1900;
const INFANT_YEARS = 3;

const WAR_PLACES: Record<string, readonly string[]> = {
  ww1: ["verdun", "somme"],
  ww2: ["wolgograd"],
};

const causeOf = (rng: Rng, person: SimPerson, death: number): string | null => {
  if (person.fallen) {
    return "gefallen";
  }
  if (yearOfJdn(death) >= CAUSE_UNTIL || !rng.chance(CAUSE_CHANCE)) {
    return null;
  }
  return ageAt(person.birth, death) < INFANT_YEARS
    ? rng.pick(CAUSES_INFANT)
    : rng.pick(CAUSES_OLD);
};

const emitBirth = (context: EmitContext, person: SimPerson): void => {
  const { builder, catalog, places, rng } = context;
  const recorded = recordedBirth(rng, person);
  const eventIds = [
    builder.addEvent({
      date: recorded.date,
      isPrimary: true,
      placeId: placeIdOf(places, person.birthPlace),
      principalId: person.id,
      type: "birth",
    }),
  ];
  const year = yearOfJdn(person.birth);
  let witnesses: string[] = [];
  if (recorded.isExact && year < BAPTISM_UNTIL && !person.rootless) {
    const delay = year < QUICK_BAPTISM_UNTIL ? rng.int(1, 5) : rng.int(10, 70);
    const day = person.birth + delay;
    const mayBaptise = person.death === null || person.death >= day;
    if (mayBaptise) {
      const roles = baptismRoles(context, person, day);
      witnesses = roles.sponsors.map((sponsor) => sponsor.id);
      eventIds.push(
        builder.addEvent({
          date: exact(person, day),
          participants: roles.participants,
          placeId: placeIdOf(places, churchOf(person.birthPlace)),
          principalId: person.id,
          type: "baptism",
        })
      );
    }
  }
  if (!person.rootless) {
    catalog.records.push({
      culture: cultureAt(person.birthPlace),
      eventIds,
      fatherId: person.fatherId,
      home: person.birthPlace,
      jdn: person.birth,
      kind: "birth",
      motherId: person.motherId,
      personIds: [person.id],
      witnesses,
    });
  }
};

const emitDeath = (context: EmitContext, person: SimPerson): void => {
  const { builder, catalog, places, rng } = context;
  const { death } = person;
  if (death === null) {
    return;
  }
  const recorded = recordedDeath(rng, person, death);
  const warPlaces = person.fallen ? WAR_PLACES[person.fallen] : undefined;
  const place = warPlaces ? rng.pick(warPlaces) : person.residence;
  const eventIds = [
    builder.addEvent({
      cause: causeOf(rng, person, death),
      date: recorded.date,
      isPrimary: true,
      placeId: placeIdOf(places, place),
      principalId: person.id,
      type: "death",
    }),
  ];
  const mayBury =
    recorded.isExact &&
    !person.fallen &&
    yearOfJdn(death) < BURIAL_UNTIL &&
    rng.chance(BURIAL_CHANCE);
  if (mayBury) {
    eventIds.push(
      builder.addEvent({
        date: exact(person, death + rng.int(2, 4)),
        placeId: placeIdOf(places, churchOf(person.residence)),
        principalId: person.id,
        type: "burial",
      })
    );
  }
  catalog.deathEvents.set(person.id, eventIds);
  catalog.records.push({
    culture: cultureAt(person.residence),
    eventIds,
    home: person.residence,
    jdn: death,
    kind: "death",
    personIds: [person.id],
  });
};

// --- Life events -------------------------------------------------------------------

const ADULT_YEARS = 20;
const CONFIRMATION_AGE = 14;
const CONFIRMATION_CHANCE = 0.25;
const CONFIRMATION_UNTIL = 1960;
const MODERN_WORK_FROM = 1930;
const RELIGION_CHANCE = 0.04;

const RELIGIONS: Record<string, string> = {
  catholic: "römisch-katholisch",
  lutheran: "evangelisch-lutherisch",
};

const worksChance = (person: SimPerson): number => {
  if (person.sex === "M") {
    return 0.85;
  }
  return yearOfJdn(person.birth) >= MODERN_WORK_FROM ? 0.8 : 0.15;
};

const livedTo = (person: SimPerson, years: number): boolean =>
  (person.death ?? DEMO_TODAY) - person.birth > yearsToDays(years);

const emitOccupation = (
  context: EmitContext,
  person: SimPerson
): string | undefined => {
  const { builder, rng } = context;
  if (!livedTo(person, ADULT_YEARS) || !rng.chance(worksChance(person))) {
    return undefined;
  }
  const value = pickOccupation(
    rng,
    person.village.culture,
    person.sex,
    yearOfJdn(person.birth)
  );
  builder.addEvent({ principalId: person.id, type: "occupation", value });
  return value;
};

const emitConfirmation = (context: EmitContext, person: SimPerson): void => {
  const { builder, places, rng } = context;
  const { village } = person;
  const day = person.birth + yearsToDays(CONFIRMATION_AGE) + rng.int(0, 200);
  const applies =
    village.confession === "lutheran" &&
    !person.rootless &&
    person.emigrated === undefined &&
    yearOfJdn(day) < CONFIRMATION_UNTIL &&
    livedTo(person, CONFIRMATION_AGE + 1);
  if (applies && rng.chance(CONFIRMATION_CHANCE)) {
    builder.addEvent({
      date: yearOnly(day),
      placeId: placeIdOf(places, churchOf(person.birthPlace)),
      principalId: person.id,
      type: "confirmation",
    });
  }
};

interface Campaign {
  from: number;
  to: number;
  chance: number;
  units: readonly string[];
}

const CAMPAIGNS: readonly Campaign[] = [
  {
    chance: 0.12,
    from: 1813,
    to: 1815,
    units: ["Landwehr", "Leichte Infanterie", "Freiwillige Jäger"],
  },
  {
    chance: 0.2,
    from: 1870,
    to: 1871,
    units: ["Infanterie-Regiment Nr. 107", "Jäger-Bataillon Nr. 12"],
  },
  {
    chance: 0.5,
    from: 1914,
    to: 1918,
    units: [
      "Infanterie-Regiment Nr. 102",
      "Reserve-Infanterie-Regiment Nr. 245",
      "Landsturm",
      "Feldartillerie-Regiment Nr. 48",
    ],
  },
  {
    chance: 0.6,
    from: 1939,
    to: 1945,
    units: [
      "Wehrmacht, Infanterie",
      "Wehrmacht, Nachrichtentruppe",
      "Luftwaffe",
    ],
  },
];
const SERVICE_AGES = [18, 42] as const;

const emitMilitary = (context: EmitContext, person: SimPerson): void => {
  const { builder, rng } = context;
  if (person.sex !== "M" || person.village.culture !== "de") {
    return;
  }
  for (const campaign of CAMPAIGNS) {
    const start = jdnOf(campaign.from, 8, 1);
    const age = ageAt(person.birth, start);
    const alive = person.death === null || person.death > start;
    const serves = alive && age >= SERVICE_AGES[0] && age <= SERVICE_AGES[1];
    const forced =
      person.fallen !== undefined &&
      person.death !== null &&
      yearOfJdn(person.death) <= campaign.to &&
      yearOfJdn(person.death) >= campaign.from;
    if (serves && (forced || rng.chance(campaign.chance))) {
      const until =
        person.death === null
          ? campaign.to
          : Math.min(campaign.to, yearOfJdn(person.death));
      builder.addEvent({
        date: periodOfYears(campaign.from, Math.max(campaign.from, until)),
        principalId: person.id,
        type: "military",
        value: rng.pick(campaign.units),
      });
    }
  }
};

const emitReligion = (context: EmitContext, person: SimPerson): void => {
  if (context.rng.chance(RELIGION_CHANCE)) {
    context.builder.addEvent({
      principalId: person.id,
      type: "religion",
      value: RELIGIONS[person.village.confession],
    });
  }
};

const PRIVATE_CHANCE = 0.03;

const emitPerson = (context: EmitContext, person: SimPerson): void => {
  const { builder, catalog, rng } = context;
  const living = person.death === null;
  builder.addPerson({
    id: person.id,
    isLiving: living,
    isPrivate: living && rng.chance(PRIVATE_CHANCE),
    name: {
      callName: person.callName,
      given: person.given,
      surname: person.surname,
    },
    sex: person.sex,
  });
  addExtraNames(context, person);
  emitBirth(context, person);
  emitConfirmation(context, person);
  const occupation = emitOccupation(context, person);
  emitMilitary(context, person);
  emitReligion(context, person);
  emitDeath(context, person);
  const info: PersonInfo = {
    birth: person.birth,
    culture: person.village.culture,
    death: person.death,
    given: person.given,
    home: person.birthPlace,
    id: person.id,
    label: labelOf(person),
    living,
    occupation,
    sex: person.sex,
    showcase: false,
    surname: person.surname,
  };
  catalog.persons.set(person.id, info);
};

// --- Families ----------------------------------------------------------------------

const WITNESS_CHANCE = 0.22;
const VAGUE_MARRIAGE_CHANCE = 0.08;

const fatherWitness = (
  context: EmitContext,
  child: SimPerson,
  day: number,
  detail: string
): ParticipantInput[] => {
  const father = context.byId.get(child.fatherId ?? "");
  const alive = father && (father.death === null || father.death > day);
  return alive
    ? [{ personId: father.id, role: "witness", roleDetail: detail }]
    : [];
};

const marriageWitnesses = (
  context: EmitContext,
  family: SimFamily
): ParticipantInput[] => {
  if (!context.rng.chance(WITNESS_CHANCE)) {
    return [];
  }
  const { husband, marriage, wife } = family;
  const witnesses = [
    ...fatherWitness(context, husband, marriage, "Vater des Bräutigams"),
    ...fatherWitness(context, wife, marriage, "Brautvater"),
  ];
  if (witnesses.length === 0) {
    witnesses.push({
      personId: null,
      personPhrase: context.rng.pick(PHRASES),
      role: "witness",
    });
  }
  return witnesses;
};

const SHIPS = [
  "Borussia",
  "Teutonia",
  "Hammonia",
  "Elbe",
  "Allemannia",
] as const;
const PORTS = ["hamburg", "bremerhaven"] as const;
/** The Hamburg passenger lists start in 1850. */
const HAMBURG_LISTS_FROM = 1850;
const ARRIVAL: Record<string, string> = {
  newLinden: "newYork",
  picada: "portoAlegre",
};
const CROSSING_DAYS = [38, 62] as const;
const NATURALIZATION_CHANCE = 0.5;
const NATURALIZATION_YEARS = [5, 8] as const;
const CENSUS_YEARS = [
  1850, 1860, 1870, 1880, 1900, 1910, 1920, 1930, 1940, 1950,
];
const CENSUS_LIMIT = 3;

const emitEmigration = (context: EmitContext, family: SimFamily): void => {
  const { builder, places, rng } = context;
  const { emigration } = family;
  if (!emigration) {
    return;
  }
  const ship = rng.pick(SHIPS);
  const port =
    yearOfJdn(emigration.jdn) < HAMBURG_LISTS_FROM
      ? "bremerhaven"
      : rng.pick(PORTS);
  const arrival = emigration.jdn + rng.int(CROSSING_DAYS[0], CROSSING_DAYS[1]);
  const travellers = [family.husband, family.wife, ...family.children].filter(
    (person) => person.emigrated === emigration.jdn
  );
  for (const person of travellers) {
    const eventId = builder.addEvent({
      date: exactDay(emigration.jdn),
      description: `Mit dem Schiff »${ship}«`,
      placeId: placeIdOf(places, port),
      principalId: person.id,
      type: "emigration",
    });
    context.catalog.records.push({
      culture: "de",
      eventIds: [eventId],
      home: port,
      jdn: emigration.jdn,
      kind: "passage",
      personIds: [person.id],
    });
  }
  const survives =
    family.husband.death === null || family.husband.death > arrival;
  if (survives) {
    builder.addEvent({
      date: exactDay(arrival),
      placeId: placeIdOf(places, ARRIVAL[emigration.to.key] ?? family.home),
      principalId: family.husband.id,
      type: "immigration",
    });
  }
};

const emitAmericanLife = (context: EmitContext, family: SimFamily): void => {
  const { builder, places, rng } = context;
  const { husband } = family;
  if (
    family.village.culture !== "us" &&
    family.emigration?.to.culture !== "us"
  ) {
    return;
  }
  const from = family.emigration?.jdn ?? family.marriage;
  const naturalized =
    from +
    yearsToDays(rng.int(NATURALIZATION_YEARS[0], NATURALIZATION_YEARS[1]));
  const alive = (day: number): boolean =>
    husband.death === null || husband.death > day;
  if (
    family.emigration &&
    alive(naturalized) &&
    rng.chance(NATURALIZATION_CHANCE)
  ) {
    builder.addEvent({
      date: yearOnly(naturalized),
      placeId: placeIdOf(places, family.home),
      principalId: husband.id,
      type: "naturalization",
    });
  }
  let counted = 0;
  for (const year of CENSUS_YEARS) {
    const day = jdnOf(year, 6, 1);
    if (
      day > from &&
      alive(day) &&
      day < DEMO_TODAY &&
      counted < CENSUS_LIMIT
    ) {
      counted += 1;
      const eventId = builder.addEvent({
        date: yearOnly(day),
        placeId: placeIdOf(places, family.home),
        principalId: husband.id,
        type: "census",
        value: `U.S. Federal Census ${year}`,
      });
      context.catalog.records.push({
        culture: "us",
        eventIds: [eventId],
        home: family.home,
        jdn: day,
        kind: "census",
        personIds: [husband.id],
      });
    }
  }
};

const recordedMarriage = (rng: Rng, family: SimFamily): HistoricalDate => {
  if (!rng.chance(VAGUE_MARRIAGE_CHANCE)) {
    return exact(family.husband, family.marriage);
  }
  return rng.chance(0.5)
    ? yearOnly(family.marriage)
    : aboutYear(family.marriage);
};

const emitFamily = (context: EmitContext, family: SimFamily): void => {
  const { builder, catalog, places, rng } = context;
  const { husband, wife } = family;
  builder.addFamily({
    id: family.id,
    partner1Id: husband.id,
    partner2Id: wife.id,
    type: "marriage",
  });
  const brideHome = wife.rootless ? family.firstHome : wife.birthPlace;
  const marriageEventId = builder.addEvent({
    date: recordedMarriage(rng, family),
    familyId: family.id,
    participants: marriageWitnesses(context, family),
    placeId: placeIdOf(places, churchOf(brideHome)),
    type: "marriage",
  });
  const children = family.children.toSorted((a, b) => a.birth - b.birth);
  for (const [index, child] of children.entries()) {
    builder.addChild(family.id, child.id, { sortOrder: index });
  }
  addMarriedName(context, family);
  emitEmigration(context, family);
  emitAmericanLife(context, family);
  if (family.home !== family.village.key) {
    builder.addEvent({
      date: yearOnly(family.emigration?.jdn ?? family.marriage),
      placeId: placeIdOf(places, family.home),
      principalId: husband.id,
      type: "residence",
    });
  }
  catalog.families.push({
    childIds: children.map((child) => child.id),
    home: family.home,
    id: family.id,
    marriage: family.marriage,
    marriageEventId,
    partnerIds: [husband.id, wife.id],
  });
  catalog.records.push({
    culture: cultureAt(brideHome),
    eventIds: [marriageEventId],
    home: brideHome,
    jdn: family.marriage,
    kind: "marriage",
    personIds: [husband.id, wife.id],
  });
};

const indexNeighbours = (sim: SimResult): Map<string, SimPerson[]> => {
  const result = new Map<string, SimPerson[]>();
  for (const person of sim.persons) {
    const list = result.get(person.birthPlace);
    if (list) {
      list.push(person);
    } else {
      result.set(person.birthPlace, [person]);
    }
  }
  return result;
};

/** Writes all simulated persons and families through the builder. */
export const emitMass = (
  input: Omit<EmitContext, "byId" | "neighbours">,
  seeds: readonly SimPerson[]
): void => {
  const context: EmitContext = {
    ...input,
    byId: new Map(
      [...seeds, ...input.sim.persons].map((person) => [person.id, person])
    ),
    neighbours: indexNeighbours(input.sim),
  };
  for (const person of input.sim.persons) {
    emitPerson(context, person);
  }
  for (const family of input.sim.families) {
    emitFamily(context, family);
  }
};
