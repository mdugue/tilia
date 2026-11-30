import type { DemoBuilder } from "../kit/builder";
import { yearOfJdn } from "../kit/dates";
import type { Rng } from "../kit/prng";
import type { SimPerson, SimResult } from "./simulate";

/*
 * Research notes and open tasks sprinkled over the mass, the way a working
 * tree accumulates them: doubts about origins, things to look up, leads.
 */

type Template = (person: SimPerson) => string;

const name = (person: SimPerson): string => `${person.given} ${person.surname}`;

const ROOT_NOTES: readonly Template[] = [
  (person) =>
    `Herkunft von ${name(person)} ungeklärt. Im Traueintrag ohne Angabe der Eltern; der Name kommt im Kirchspiel vorher nicht vor.`,
  (person) =>
    `Geburtsjahr ${yearOfJdn(person.birth)} nur aus der Altersangabe beim Tod errechnet.`,
  (person) =>
    `${name(person)} stammt laut Traueintrag „aus der Nachbarpfarre“. Taufbuch dort noch nicht eingesehen.`,
];

const PERSON_NOTES: readonly Template[] = [
  (person) =>
    `Im Seelenregister von ${yearOfJdn(person.birth) + 30} mit Haushalt und Gesinde aufgeführt.`,
  () =>
    "Lesung des Vornamens im Taufbuch unsicher (Tintenfraß); nach dem Konfirmandenverzeichnis ergänzt.",
  () =>
    "Laut mündlicher Überlieferung in der Familie „der Lange“ genannt. Nicht belegt.",
  (person) =>
    `Erbteilung nach dem Tod der Eltern im Gerichtsbuch erwähnt (${yearOfJdn(person.birth) + 35}).`,
];

const TASKS: readonly Template[] = [
  (person) => `Sterbeeintrag von ${name(person)} suchen`,
  (person) => `Taufpaten von ${name(person)} identifizieren`,
  (person) => `Traueintrag ${name(person)} in der Nachbarpfarre prüfen`,
  (person) => `Grundbuch / Kaufbuch zu ${name(person)} einsehen`,
  (person) => `Militärstammrolle nach ${name(person)} durchsehen`,
];

const PRIORITIES = ["low", "normal", "normal", "high"] as const;
const STATUSES = ["open", "open", "open", "in_progress", "done"] as const;
const NOTES_PER_THOUSAND = 22;
const TASKS_PER_THOUSAND = 12;
const THOUSAND = 1000;

export const sprinkleResearch = (
  builder: DemoBuilder,
  rng: Rng,
  sim: SimResult
): void => {
  const persons = sim.persons.filter((person) => person.death !== null);
  if (persons.length === 0) {
    return;
  }
  const notes = Math.ceil((persons.length * NOTES_PER_THOUSAND) / THOUSAND);
  for (let index = 0; index < notes; index += 1) {
    const person = rng.pick(persons);
    const template = rng.pick(person.rootless ? ROOT_NOTES : PERSON_NOTES);
    builder.addNote({ id: person.id, kind: "person" }, template(person));
  }
  const tasks = Math.ceil((persons.length * TASKS_PER_THOUSAND) / THOUSAND);
  for (let index = 0; index < tasks; index += 1) {
    const person = rng.pick(persons);
    const status = rng.pick(STATUSES);
    builder.addTask({
      priority: rng.pick(PRIORITIES),
      status,
      target: { id: person.id, kind: "person" },
      title: rng.pick(TASKS)(person),
    });
  }
};
