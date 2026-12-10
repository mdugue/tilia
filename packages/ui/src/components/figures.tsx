import type { GlossaryTerm } from "../lib/glossary";
import { TermHint } from "./term-hint";

/** One number of a record, with what it counts. */
export interface Figure {
  key: string;
  value: string;
  label: string;
  /** A word of genealogy the label is: its "i" explains it (`TermHint`). */
  term?: GlossaryTerm;
}

/** A row of numbers under a page's head (family page, kinship page). */
export const Figures = ({ figures }: { figures: Figure[] }) => (
  <dl className="border-border m-0 grid grid-cols-2 gap-x-6 gap-y-4 border-y py-5 sm:grid-cols-4">
    {figures.map((figure) => (
      <div
        className="flex flex-col-reverse justify-end gap-0.5"
        key={figure.key}
      >
        <dt className="text-muted-foreground text-xs text-pretty">
          {figure.label}
          {figure.term ? <TermHint term={figure.term} /> : null}
        </dt>
        <dd className="font-display m-0 text-xl leading-tight font-semibold tracking-tight tabular-nums">
          {figure.value}
        </dd>
      </div>
    ))}
  </dl>
);
