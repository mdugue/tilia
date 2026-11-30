import {
  addChild,
  addEvent,
  addFamily,
  addPerson,
  openTreeStore,
  parseDate,
} from "@tilia/core";
import type { EventType, HistoricalDate, TreeStore, Tx } from "@tilia/core";
import { createBunSqliteTestAdapter } from "@tilia/core/testing";

const CLOCK_START = 1_700_000_000_000;
const CLOCK_STEP = 1000;

export const openTestStore = async (): Promise<TreeStore> => {
  let clock = CLOCK_START;
  return await openTreeStore(createBunSqliteTestAdapter(), {
    name: "Test",
    now: () => {
      clock += CLOCK_STEP;
      return clock;
    },
  });
};

export const date = (text: string): HistoricalDate => {
  const parsed = parseDate(text, { locale: "de" });
  if (!parsed) {
    throw new Error(`Unparseable test date: ${text}`);
  }
  return parsed;
};

export const fact = (
  tx: Tx,
  personId: string,
  type: EventType,
  when?: string
): string =>
  addEvent(tx, {
    date: when ? date(when) : null,
    isPrimary: type === "birth" || type === "death",
    principalId: personId,
    type,
  });

export interface Household {
  father: string;
  mother: string;
  anna: string;
  karl: string;
  /** Child of the father's second union. */
  half: string;
  secondWife: string;
  family: string;
  secondFamily: string;
  marriage: string;
}

/**
 * Johann (1700–1760) ∞ 1725 Maria (1702–1740): Anna *1726, Karl *1730.
 * Johann ∞ 1742 Eva: Fritz *1743.
 */
export const seedHousehold = (tx: Tx): Household => {
  const father = addPerson(tx, {
    name: { given: "Johann", surname: "Lindner" },
    sex: "M",
  });
  const mother = addPerson(tx, {
    name: { given: "Maria", surname: "Weber" },
    sex: "F",
  });
  const secondWife = addPerson(tx, {
    name: { given: "Eva", surname: "Koch" },
    sex: "F",
  });
  const anna = addPerson(tx, { name: { given: "Anna" }, sex: "F" });
  const karl = addPerson(tx, { name: { given: "Karl" }, sex: "M" });
  const half = addPerson(tx, { name: { given: "Fritz" }, sex: "M" });
  fact(tx, father, "birth", "12.3.1700");
  fact(tx, father, "death", "4.5.1760");
  fact(tx, mother, "birth", "1702");
  fact(tx, mother, "death", "20.8.1740");
  fact(tx, anna, "birth", "1.2.1726");
  fact(tx, karl, "birth", "um 1730");
  fact(tx, half, "birth", "9.9.1743");
  const family = addFamily(tx, {
    partner1Id: father,
    partner2Id: mother,
    type: "marriage",
  });
  addChild(tx, family, anna, { sortOrder: 0 });
  addChild(tx, family, karl, { sortOrder: 1 });
  const marriage = addEvent(tx, {
    date: date("10.6.1725"),
    familyId: family,
    type: "marriage",
  });
  const secondFamily = addFamily(tx, {
    partner1Id: father,
    partner2Id: secondWife,
  });
  addChild(tx, secondFamily, half);
  return {
    anna,
    family,
    father,
    half,
    karl,
    marriage,
    mother,
    secondFamily,
    secondWife,
  };
};

export const seededStore = async (): Promise<{
  store: TreeStore;
  ids: Household;
}> => {
  const store = await openTestStore();
  const ids = await store.write((tx) => seedHousehold(tx));
  return { ids, store };
};
