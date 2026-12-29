/**
 * The stories of the versions, newest first. A new one is a file in
 * `stories/` named by its version and a line here.
 */
import type { Story } from "../stories";
import { STORY_0_2_0 } from "./stories/0.2.0";
import { STORY_0_3_0 } from "./stories/0.3.0";
import { STORY_0_4_0 } from "./stories/0.4.0";
import { STORY_0_4_1 } from "./stories/0.4.1";
import { STORY_0_4_2 } from "./stories/0.4.2";
import { STORY_0_5_0 } from "./stories/0.5.0";
import { STORY_0_6_0 } from "./stories/0.6.0";
import { STORY_0_7_0 } from "./stories/0.7.0";

export const STORIES: readonly Story[] = [
  STORY_0_7_0,
  STORY_0_6_0,
  STORY_0_5_0,
  STORY_0_4_2,
  STORY_0_4_1,
  STORY_0_4_0,
  STORY_0_3_0,
  STORY_0_2_0,
];
