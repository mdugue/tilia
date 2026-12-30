import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { collatorFor, placeLabel } from "@urahn/core";
import type { Place, TreeSnapshot } from "@urahn/core";
import { MapPinPlusIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import type { ReactNode } from "react";

import {
  FilterSelect,
  SearchField,
} from "../../../components/data-table/toolbar";
import { VirtualList } from "../../../components/data-table/virtual-list";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "../../../components/empty";
import { EmptyPicture } from "../../../components/empty-picture";
import { Highlight, SearchHighlight } from "../../../components/highlight";
import { Page } from "../../../components/page";
import { SectionCrumb } from "../../../components/record-page";
import { useLocale, useTranslation } from "../../../i18n";
import { yearsText } from "../../../lib/event-year";
import { run } from "../../../lib/run";
import { announceUndoable } from "../../../lib/undo-keys";
import { useRegisterSearch } from "../../../lib/use-register-search";
import { mutateMany, useSnapshot } from "../../../state/app";
import { formatRoute } from "../../../state/router";
import { buildPlaceSearchIndex } from "../search";
import { buildPlaceTree } from "../tree";
import type { PlaceNode } from "../tree";
import { completePlaces } from "./complete";
import type { Candidate, Chosen, Completion } from "./complete";
import { useCompletions } from "./use-completions";

/*
 * "Orte ergänzen": the places that lack something, with what the place
 * directory knows of them. What is certain is ticked from the start, the
 * rest waits for a look; one button takes all that is ticked, as one step
 * to undo.
 */

const GEONAMES = "https://www.geonames.org";
const LEAD_HEIGHT = 110;
const HEADER_HEIGHT = 44;
const ENTRY_HEIGHT = 74;
const CREDIT_HEIGHT = 48;

const GROUPS = ["certain", "choice", "unknown"] as const;
type Group = Completion["group"];

/** What the user said of a place, where it differs from the start. */
interface Choice {
  /** The find picked from several. */
  key: string;
  ticked: boolean;
}

type Choices = ReadonlyMap<string, Choice>;

const pickedOf = (
  { candidates, place }: Completion,
  choices: Choices
): Candidate | undefined => {
  const key = choices.get(place.id)?.key;
  return candidates.find((candidate) => candidate.key === key) ?? candidates[0];
};

const isTicked = (completion: Completion, choices: Choices): boolean =>
  choices.get(completion.place.id)?.ticked ?? completion.group === "certain";

const chosenOf = (
  completions: readonly Completion[],
  choices: Choices
): Chosen[] =>
  completions.flatMap((completion) => {
    const candidate = pickedOf(completion, choices);
    return candidate && isTicked(completion, choices)
      ? [{ candidate, place: completion.place }]
      : [];
  });

type Row =
  | { type: "lead"; key: string }
  | { type: "header"; key: string; group: Group; count: number }
  | { type: "entry"; key: string; completion: Completion }
  | { type: "credit"; key: string };

const HEIGHTS: Record<Row["type"], number> = {
  credit: CREDIT_HEIGHT,
  entry: ENTRY_HEIGHT,
  header: HEADER_HEIGHT,
  lead: LEAD_HEIGHT,
};

const heightOf = ({ type }: Row): number => HEIGHTS[type];

/** What find in page finds of a row that is not drawn. */
const textOf = (row: Row): string =>
  row.type === "entry" ? row.completion.place.name : "";

const rowsOf = (completions: readonly Completion[], locale: string): Row[] => {
  const collator = collatorFor(locale);
  const rows: Row[] = [];
  if (completions.some(({ candidates }) => candidates.length > 0)) {
    rows.push({ key: "lead", type: "lead" });
  }
  for (const group of GROUPS) {
    const entries = completions
      .filter((completion) => completion.group === group)
      .toSorted((a, b) => collator.compare(a.place.name, b.place.name));
    if (entries.length > 0) {
      rows.push({ count: entries.length, group, key: group, type: "header" });
      for (const completion of entries) {
        rows.push({ completion, key: completion.place.id, type: "entry" });
      }
    }
  }
  return [...rows, { key: "credit", type: "credit" }];
};

/** What the button will do, and that nothing leaves the device for it. */
const Lead = ({
  chosen,
  snapshot,
}: {
  chosen: readonly Chosen[];
  snapshot: TreeSnapshot;
}) => {
  const { t } = useTranslation("places");
  const [busy, setBusy] = useState(false);
  const count = chosen.length;
  const take = async () => {
    setBusy(true);
    const done = await run(async () => {
      await mutateMany((tx) => {
        completePlaces(tx, snapshot, chosen);
      });
      return true;
    });
    if (done) {
      announceUndoable(t("complete.done", { count }));
    }
    setBusy(false);
  };
  return (
    <section className="bg-accent-soft mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg p-3">
      <p className="m-0 min-w-0 flex-1 basis-72 text-sm text-pretty">
        {t("complete.text")}
      </p>
      <Button
        data-variant="solid"
        disabled={busy || count === 0}
        onClick={() => {
          void take();
        }}
      >
        <MapPinPlusIcon aria-hidden="true" />
        {count === 0 ? t("complete.title") : t("complete.action", { count })}
      </Button>
    </section>
  );
};

/** Who was at the place and when: what tells one "Neustadt" from another. */
const Facts = ({
  place,
  node,
  snapshot,
}: {
  place: Place;
  node: PlaceNode | undefined;
  snapshot: TreeSnapshot;
}) => {
  const { t } = useTranslation("places");
  const locale = useLocale();
  const facts = [
    place.parentId === null ? "" : placeLabel(snapshot, place.parentId),
    node && node.persons > 0
      ? t("common:count.persons", { count: node.persons })
      : "",
    node ? yearsText(node.years, locale) : "",
  ].filter(Boolean);
  return facts.length > 0 ? (
    <span className="text-muted-foreground text-xs">{facts.join(" · ")}</span>
  ) : null;
};

/** "Freital: Stadt · Sachsen, Deutschland", the name only where it differs. */
const useCandidateWords = () => {
  const { t } = useTranslation("places");
  return ({ found, levels }: Candidate, placeName: string): string => {
    const around = levels.map(({ name }) => name).join(", ");
    const what = [
      found.type === "other" ? "" : t(`domain:placeType.${found.type}`),
      around,
    ]
      .filter(Boolean)
      .join(" · ");
    return found.name === placeName ? what : `${found.name}: ${what}`;
  };
};

interface EntryProps {
  completion: Completion;
  choices: Choices;
  node: PlaceNode | undefined;
  snapshot: TreeSnapshot;
  onChoose: (placeId: string, choice: Choice) => void;
}

const Entry = ({
  completion,
  choices,
  node,
  snapshot,
  onChoose,
}: EntryProps) => {
  const { t } = useTranslation("places");
  const wordsOf = useCandidateWords();
  const { candidates, place } = completion;
  const picked = pickedOf(completion, choices);
  let find: ReactNode = null;
  if (picked) {
    find =
      candidates.length > 1 ? (
        <FilterSelect
          className="max-w-full"
          label={t("complete.choose", { name: place.name })}
          onChange={(key) => {
            onChoose(place.id, { key, ticked: true });
          }}
          options={candidates.map((candidate) => ({
            label: wordsOf(candidate, place.name),
            value: candidate.key,
          }))}
          value={picked.key}
        />
      ) : (
        <span className="text-sm">{wordsOf(picked, place.name)}</span>
      );
  }
  return (
    <div className="border-border flex items-start gap-3 border-b py-2.5">
      {picked ? (
        <Checkbox
          aria-label={t("complete.take", { name: place.name })}
          checked={isTicked(completion, choices)}
          className="mt-0.5"
          onCheckedChange={(next: boolean | "indeterminate") => {
            onChoose(place.id, { key: picked.key, ticked: next === true });
          }}
        >
          <CheckboxIndicator />
        </Checkbox>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <span className="flex max-w-full flex-wrap items-baseline gap-x-2">
          <a
            className="text-sm font-medium"
            href={formatRoute({ id: place.id, view: "places" })}
          >
            <Highlight text={place.name} />
          </a>
          <Facts node={node} place={place} snapshot={snapshot} />
        </span>
        {find}
      </div>
    </div>
  );
};

const Credit = () => {
  const { t } = useTranslation("places");
  return (
    <p className="text-muted-foreground m-0 pt-3 pb-6 text-xs">
      <a
        className="hover:text-foreground"
        href={GEONAMES}
        rel="noopener noreferrer"
        target="_blank"
      >
        {t("complete.credit")}
      </a>{" "}
      (CC BY 4.0)
    </p>
  );
};

const CompletionList = ({
  choices,
  completions,
  onChoose,
  query,
}: {
  choices: Choices;
  completions: readonly Completion[];
  onChoose: EntryProps["onChoose"];
  query: string;
}) => {
  const { t } = useTranslation("places");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const nodes = useMemo(
    () => buildPlaceTree(snapshot, locale).byId,
    [snapshot, locale]
  );
  const rows = useMemo(
    () => rowsOf(completions, locale),
    [completions, locale]
  );
  const chosen = useMemo(
    () => chosenOf(completions, choices),
    [completions, choices]
  );
  const contentOf = (row: Row): ReactNode => {
    switch (row.type) {
      case "lead": {
        return <Lead chosen={chosen} snapshot={snapshot} />;
      }
      case "header": {
        return (
          <>
            <h2 className="flex items-center gap-2 pt-4 pb-1 text-sm font-semibold">
              {t(`complete.groups.${row.group}`)}
              <span className="text-muted-foreground text-xs font-normal tabular-nums">
                {row.count.toLocaleString(locale)}
              </span>
            </h2>
            {row.group === "unknown" ? (
              <p className="text-muted-foreground m-0 pb-1 text-sm text-pretty">
                {t("complete.unknownHint")}
              </p>
            ) : null}
          </>
        );
      }
      case "entry": {
        return (
          <Entry
            choices={choices}
            completion={row.completion}
            node={nodes.get(row.completion.place.id)}
            onChoose={onChoose}
            snapshot={snapshot}
          />
        );
      }
      case "credit": {
        return <Credit />;
      }
      default: {
        return null;
      }
    }
  };
  return (
    <SearchHighlight query={query}>
      <div className="absolute inset-0">
        <VirtualList
          findText={textOf}
          glideKey={snapshot}
          isMeasured
          itemHeight={heightOf}
          itemKey={({ key }) => key}
          items={rows}
          label={t("complete.title")}
          renderItem={(row) => (
            <div className="mx-auto max-w-3xl px-4 md:px-6">
              {contentOf(row)}
            </div>
          )}
          restoreKey="places-complete"
        />
      </div>
    </SearchHighlight>
  );
};

export const CompletePlacesPage = () => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const { completions, failed, retry } = useCompletions(snapshot);
  const [query, setQuery] = useState("");
  // Kept here, so a search that finds nothing does not lose them.
  const [choices, setChoices] = useState<Choices>(new Map());
  const choose = (placeId: string, choice: Choice) => {
    setChoices((before) => new Map(before).set(placeId, choice));
  };
  const searched = useDeferredValue(query);
  const found = useRegisterSearch(snapshot, searched, buildPlaceSearchIndex);
  const listed = useMemo(
    () =>
      found && completions
        ? completions.filter(({ place }) => found.finds.has(place.id))
        : completions,
    [completions, found]
  );
  let body: ReactNode = (
    <output className="text-muted-foreground block px-4 py-12 text-center">
      {t("complete.busy")}
    </output>
  );
  if (failed) {
    body = (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{t("complete.failed.title")}</EmptyTitle>
          <EmptyDescription>{t("complete.failed.text")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={retry}>{t("complete.failed.retry")}</Button>
        </EmptyContent>
      </Empty>
    );
  } else if (completions?.length === 0) {
    body = (
      <Empty>
        <EmptyHeader>
          <EmptyPicture motif="checked" />
          <EmptyTitle>{t("complete.empty")}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  } else if (listed?.length === 0) {
    body = (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{t("noMatch.title")}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  } else if (listed) {
    body = (
      <CompletionList
        choices={choices}
        completions={listed}
        onChoose={choose}
        query={searched}
      />
    );
  }
  const count =
    completions?.filter(({ candidates }) => candidates.length > 0).length ?? 0;
  return (
    <Page
      breadcrumb={<SectionCrumb section="places" />}
      subtitle={count > 0 ? t("complete.ready", { count }) : null}
      title={t("complete.title")}
      toolbar={
        completions && completions.length > 0 ? (
          <SearchField label={t("search")} onChange={setQuery} value={query} />
        ) : null
      }
      variant="flush"
    >
      {body}
    </Page>
  );
};
