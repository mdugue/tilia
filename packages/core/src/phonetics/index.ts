import { colognePhonetic } from "./cologne";
import { soundex } from "./soundex";

export { colognePhonetic } from "./cologne";
export { normalizeName } from "./normalize";
export { soundex } from "./soundex";

/** Both phonetic codes of a name; `null` where the name has no letters. */
export const phoneticKeys = (
  name: string | null | undefined
): { soundex: string | null; cologne: string | null } => ({
  cologne: colognePhonetic(name ?? "") || null,
  soundex: soundex(name ?? "") || null,
});
export { editDistance } from "./edit-distance";
