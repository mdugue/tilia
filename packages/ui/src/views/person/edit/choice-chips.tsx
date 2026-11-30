import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Radio, RadioGroup } from "@ui-sdk/react/radio";

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  /** A small symbol before the label, e.g. ♀. */
  glyph?: string;
  glyphClass?: string;
}

interface ChoiceChipsProps<T extends string> {
  label: string;
  value: T;
  options: readonly ChipOption<T>[];
  onChange: (value: T) => void;
}

const CHIP_CLASS =
  "border-border text-foreground hover:bg-muted data-[checked]:border-primary data-[checked]:bg-accent-soft data-[checked]:text-primary h-8 w-auto gap-1.5 rounded-full bg-transparent px-3 text-sm transition-colors max-md:h-10 max-md:px-4";

/** One-of-a-few choice as a row of chips: a radio group, one tab stop. */
export const ChoiceChips = <T extends string>({
  label,
  value,
  options,
  onChange,
}: ChoiceChipsProps<T>) => (
  <Field>
    <FieldLabel>{label}</FieldLabel>
    <RadioGroup
      className="flex-row flex-wrap gap-1.5"
      onValueChange={(next: string | null) => {
        const match = options.find((option) => option.value === next);
        if (match) {
          onChange(match.value);
        }
      }}
      value={value}
    >
      {options.map((option) => (
        <Radio className={CHIP_CLASS} key={option.value} value={option.value}>
          {option.glyph ? (
            <span
              aria-hidden="true"
              className={`text-base leading-none ${option.glyphClass ?? ""}`}
            >
              {option.glyph}
            </span>
          ) : null}
          {option.label}
        </Radio>
      ))}
    </RadioGroup>
  </Field>
);
