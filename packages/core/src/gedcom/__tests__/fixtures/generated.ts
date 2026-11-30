const PLACE_COUNT = 60;
const SOURCE_COUNT = 20;
const CHILDREN_PER_FAMILY = 2;
const BASE_YEAR = 1600;
const YEAR_SPAN = 300;
const DEATH_AGE = 70;
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN"] as const;
const SURNAMES = ["Meier", "Schäfer", "Lindner", "Brandt", "Vogel", "Kühn"];
const GIVEN = ["Johann Georg", "Anna Maria", "Karl", "Sophie", "Ernst"];

const pick = <T>(values: readonly T[], index: number): T | undefined =>
  values[index % values.length];

const personLines = (index: number, familyCount: number): string[] => {
  const year = BASE_YEAR + (index % YEAR_SPAN);
  const place = `Dorf ${index % PLACE_COUNT}, Kreis ${index % 7}, Sachsen, Deutschland`;
  const lines = [
    `0 @I${index}@ INDI`,
    `1 NAME ${pick(GIVEN, index)} /${pick(SURNAMES, index)}/`,
    `1 SEX ${index % 2 === 0 ? "M" : "F"}`,
    `1 _UID ${index.toString(16).padStart(32, "0")}`,
    "1 BIRT",
    `2 DATE ${(index % 28) + 1} ${pick(MONTHS, index)} ${year}`,
    `2 PLAC ${place}`,
    `2 SOUR @S${index % SOURCE_COUNT}@`,
    `3 PAGE S. ${index}`,
    "1 DEAT",
    `2 DATE ABT ${year + DEATH_AGE}`,
    `1 OCCU Beruf ${index % 40}`,
    `1 NOTE Notiz zu Person ${index}`,
  ];
  if (index < familyCount * 2) {
    lines.push(`1 FAMS @F${Math.floor(index / 2)}@`);
  } else {
    lines.push(`1 FAMC @F${index % familyCount}@`);
  }
  return lines;
};

const familyLines = (
  index: number,
  personCount: number,
  familyCount: number
): string[] => {
  const lines = [
    `0 @F${index}@ FAM`,
    `1 HUSB @I${index * 2}@`,
    `1 WIFE @I${index * 2 + 1}@`,
  ];
  const firstChild = familyCount * 2;
  for (
    let child = firstChild + index;
    child < personCount;
    child += familyCount
  ) {
    lines.push(`1 CHIL @I${child}@`);
    if (lines.length > CHILDREN_PER_FAMILY + 3) {
      break;
    }
  }
  lines.push(
    "1 MARR",
    `2 DATE ${BASE_YEAR + (index % YEAR_SPAN)}`,
    `2 PLAC Dorf ${index % PLACE_COUNT}, Kreis ${index % 7}, Sachsen, Deutschland`
  );
  return lines;
};

/**
 * A synthetic, internally consistent GEDCOM 5.5.1 file: every person has
 * a name, three events, a citation and a note; the first `2 * families`
 * persons are the partners, all others are children.
 */
export const generateGedcom = (
  personCount: number,
  familyCount: number
): string => {
  const lines = [
    "0 HEAD",
    "1 SOUR GENERATOR",
    "1 GEDC",
    "2 VERS 5.5.1",
    "2 FORM LINEAGE-LINKED",
    "1 CHAR UTF-8",
  ];
  for (let index = 0; index < personCount; index += 1) {
    lines.push(...personLines(index, familyCount));
  }
  for (let index = 0; index < familyCount; index += 1) {
    lines.push(...familyLines(index, personCount, familyCount));
  }
  for (let index = 0; index < SOURCE_COUNT; index += 1) {
    lines.push(`0 @S${index}@ SOUR`, `1 TITL Kirchenbuch Band ${index}`);
  }
  lines.push("0 TRLR", "");
  return lines.join("\n");
};
