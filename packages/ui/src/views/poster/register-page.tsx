import { collatorFor } from "@urahn/core";
import { useMemo } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { tellsDates } from "./cast";
import type { PosterLayout } from "./layout";
import type { PaperFit } from "./paper";
import { registerOf } from "./register";

interface Line {
  personId: string;
  name: string;
  years: string;
  squares: string;
}

export interface Letter {
  letter: string;
  lines: Line[];
}

/**
 * The register of the poster as it stands on its paper, by surname. The
 * years of the living are left out where the poster leaves them out.
 */
export const useRegister = (
  layout: PosterLayout | null,
  fit: PaperFit | undefined,
  livingYears: boolean
): Letter[] => {
  const labels = useLabels();
  const locale = useLocale();
  const snapshot = useSnapshot();
  return useMemo(() => {
    if (!(layout && fit)) {
      return [];
    }
    const collator = collatorFor(locale);
    const lines = registerOf(layout, fit.width, fit.height, fit.scale)
      .map(({ personId, squares }) => ({
        name: labels.person(personId, "surname-first"),
        personId,
        squares: squares.join(", "),
        years: tellsDates(snapshot, personId, livingYears)
          ? labels.lifespan(personId)
          : "",
      }))
      .toSorted((a, b) => collator.compare(a.name, b.name));
    const letters: Letter[] = [];
    for (const line of lines) {
      // A whole sign: some Chinese and Japanese names begin with two code units.
      const [first = ""] = line.name;
      const letter = first.toLocaleUpperCase(locale);
      const last = letters.at(-1);
      if (last && collator.compare(last.letter, letter) === 0) {
        last.lines.push(line);
      } else {
        letters.push({ letter, lines: [line] });
      }
    }
    return letters;
  }, [layout, fit, labels, livingYears, locale, snapshot]);
};

/**
 * The name register as a document: every name with its lifespan and the
 * squares of the poster where it stands, under the letter it begins with.
 * The same markup is shown on the page and printed on A4.
 */
export const RegisterDocument = ({
  letters,
  title,
}: {
  letters: readonly Letter[];
  title: string;
}) => {
  const { t } = useTranslation("poster");
  const count = letters.reduce((sum, letter) => sum + letter.lines.length, 0);
  return (
    <article className="mx-auto flex max-w-4xl flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h2 className="m-0 font-serif text-2xl font-medium">{title}</h2>
        <p className="text-muted-foreground m-0 text-sm">
          {t("register.subtitle", { count })}
        </p>
        <p className="text-muted-foreground m-0 text-sm">
          {t("register.howTo")}
        </p>
      </header>
      <div className="columns-1 gap-8 text-sm sm:columns-2 lg:columns-3 print:columns-2 print:text-[9pt]">
        {letters.map(({ letter, lines }) => (
          <section className="mb-3" key={letter}>
            <h3 className="m-0 mb-1 break-after-avoid text-base font-semibold">
              {letter}
            </h3>
            <ul className="m-0 list-none p-0">
              {lines.map((line) => (
                <li
                  className="flex break-inside-avoid items-baseline gap-2 py-0.5 print:py-0 print:leading-snug"
                  key={line.personId}
                >
                  <span className="min-w-0 flex-1">
                    {line.name}
                    {line.years ? (
                      <span className="text-muted-foreground">
                        {" "}
                        {line.years}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {line.squares}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </article>
  );
};
