import { births } from "./births";
import { collapse } from "./collapse";
import { couples } from "./couples";
import { dates } from "./dates";
import type { ShowcaseModule } from "./dsl";
import { migration } from "./migration";
import { names } from "./names";
import { parentage } from "./parentage";
import { patchwork } from "./patchwork";
import { problems } from "./problems";
import { roles } from "./roles";

export { HOME_PERSON_KEY } from "./collapse";
export { buildShowcase } from "./dsl";
export type {
  KinshipExpectation,
  SanityExpectation,
  ShowcaseCase,
  ShowcaseIndex,
  ShowcaseModule,
  ShowcaseTopic,
} from "./dsl";

/** All hand-authored modules, in the order their ids are assigned. */
export const SHOWCASE: readonly ShowcaseModule[] = [
  collapse,
  patchwork,
  parentage,
  couples,
  births,
  names,
  dates,
  roles,
  migration,
  problems,
];
