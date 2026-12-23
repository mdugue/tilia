import type { TargetKind } from "@urahn/core";

/** The record a citation, a note or a medium is attached to. */
export interface Target {
  kind: TargetKind;
  id: string;
}
