import type { DemoCatalog } from "../model";
import type { SimFamily, SimPerson, SimResult } from "./simulate";

/*
 * Ties the showcase into the mass: every showcase person that asked for
 * parents becomes a child of the family the simulation reserved a slot in
 * (see `resolveHooks` in `simulate.ts`).
 */

const stubOf = (
  catalog: DemoCatalog,
  family: SimFamily,
  personId: string,
  birth: number
): SimPerson => {
  const info = catalog.persons.get(personId);
  const isLiving = info?.living ?? false;
  return {
    birth,
    birthPlace: family.firstHome,
    // Unknown death: one day after birth keeps the stub out of every role.
    death: isLiving ? null : (info?.death ?? birth + 1),
    fatherId: family.husband.id,
    given: info?.given ?? "",
    id: personId,
    kin: [],
    married: true,
    motherId: family.wife.id,
    residence: family.firstHome,
    rootless: false,
    sex: info?.sex === "F" ? "F" : "M",
    showcase: true,
    surname: info?.surname ?? "",
    village: family.village,
  };
};

/** Returns the number of showcase persons that found parents. */
export const weave = (sim: SimResult, catalog: DemoCatalog): number => {
  const parents = new Map<string, SimFamily>();
  for (const family of sim.families) {
    for (const hook of family.reserved) {
      family.children.push(stubOf(catalog, family, hook.personId, hook.birth));
      parents.set(hook.personId, family);
    }
  }
  for (const record of catalog.records) {
    const family = parents.get(record.personIds[0] ?? "");
    if (family && record.kind === "birth") {
      record.fatherId = family.husband.id;
      record.motherId = family.wife.id;
    }
  }
  return parents.size;
};
