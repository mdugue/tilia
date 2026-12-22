import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio";
import type { ReactNode } from "react";

import { CELL, KEPT, LABEL, ROW, STACKED_ROW } from "./grid";

export const Nothing = () => <span className="text-muted-foreground">–</span>;

export interface ComparisonCell {
  id: string;
  /** Empty where the record says nothing. */
  content: ReactNode;
  /** What a screen reader calls the choice. */
  name: string;
}

interface ComparisonRowProps {
  label: string;
  cells: readonly ComparisonCell[];
  /** The one that leads; `null` where there is nothing to choose. */
  chosen: string | null;
  onChoose: (id: string) => void;
  /** More than two records: what they say stands below each other. */
  stacked?: boolean;
}

/** What the records say about one thing; where they differ, one leads. */
export const ComparisonRow = ({
  label,
  cells,
  chosen,
  onChoose,
  stacked = false,
}: ComparisonRowProps) => {
  const row = stacked ? STACKED_ROW : ROW;
  const texts = cells.map(({ content, id, name }) => {
    const text = (
      <span className="min-w-0 break-words hyphens-auto">
        {content || <Nothing />}
      </span>
    );
    return chosen === null || !content ? (
      <span className={CELL} key={id}>
        {text}
      </span>
    ) : (
      // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the radio inside is the control
      <label className={`${CELL} ${id === chosen ? KEPT : ""}`} key={id}>
        <Radio aria-label={name} className="mt-0.5" value={id}>
          <RadioIndicator />
        </Radio>
        {text}
      </label>
    );
  });
  const content = (
    <>
      <span className={LABEL}>{label}</span>
      {stacked ? <div className="flex flex-col gap-1">{texts}</div> : texts}
    </>
  );
  return chosen === null ? (
    <div className={row}>{content}</div>
  ) : (
    <RadioGroup
      aria-label={label}
      className={row}
      onValueChange={(next: string | null) => {
        if (next) {
          onChoose(next);
        }
      }}
      value={chosen}
    >
      {content}
    </RadioGroup>
  );
};
