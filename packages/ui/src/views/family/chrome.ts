import type { ReactNode } from "react";

/** What every lens shows around its picture: one header, one toolbar. */
export interface LensChrome {
  title: string;
  /** How many the filter lets through; while editing, how many changes wait. */
  subtitle?: string;
  /** The person in the centre. */
  lead: ReactNode;
  actions: ReactNode;
  /** The lenses, the search and the filter: at the same place in each. */
  toolbar: ReactNode;
  stack: boolean;
}
