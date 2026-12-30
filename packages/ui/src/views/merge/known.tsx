import { Button } from "@ui-sdk/react/button";
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio";
import { formatName } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { useCallback } from "react";

import { VirtualList } from "../../components/data-table/virtual-list";
import { Highlight } from "../../components/highlight";
import { PersonTextView } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { setKeep, setLead } from "../../state/merging";
import type { MergeAnswers } from "../../state/merging";
import type { Difference, KnownPerson } from "./model";
import { ApartButton, Lead } from "./parts";
import { useMergeWords } from "./words";

const KNOWN_HEIGHT = 110;

interface DifferenceRowProps {
  difference: Difference;
  name: string;
  here: TreeSnapshot;
  incoming: TreeSnapshot;
  lead: ReadonlySet<string>;
}

/** What both say about one thing; the one chosen comes first. */
const DifferenceRow = ({
  difference,
  name,
  here,
  incoming,
  lead,
}: DifferenceRowProps) => {
  const { t } = useTranslation("transfer");
  const words = useMergeWords();
  const { hereId, incomingId, key, kind } = difference;
  const label =
    kind === "name" ? t("merge.gains.name") : t(`domain:eventType.${kind}`);
  const textOf = (snapshot: TreeSnapshot, id: string): string => {
    const said = snapshot.names.get(id);
    if (said) {
      return formatName(said, "full", snapshot.nameScript);
    }
    const event = snapshot.events.get(id);
    // Of the same day and place, the two differ in one of the details.
    return event
      ? [
          words.when(snapshot, event),
          event.description,
          event.cause,
          event.agency,
          event.address,
        ]
          .filter(Boolean)
          .join(", ") || label
      : label;
  };
  const chosen = lead.has(key) ? "file" : "here";
  const sides = [
    { heading: t("merge.here"), text: textOf(here, hereId), value: "here" },
    {
      heading: t("merge.fromFile"),
      text: textOf(incoming, incomingId),
      value: "file",
    },
  ];
  return (
    <RadioGroup
      aria-label={t("merge.gains.first", { name, value: label })}
      className="grid grid-cols-2 gap-1 sm:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1fr)]"
      onValueChange={(next: string | null) => {
        setLead(key, next === "file");
      }}
      value={chosen}
    >
      <span className="text-muted-foreground py-1 text-sm max-sm:col-span-2">
        {label}
      </span>
      {sides.map(({ heading, text, value }) => (
        // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the radio inside is the control
        <label
          className={`flex min-w-0 items-start gap-2 rounded-md px-2 py-1.5 text-sm ${value === chosen ? "bg-accent-soft" : ""}`}
          key={value}
        >
          <Radio
            aria-label={`${heading}: ${text}`}
            className="mt-0.5"
            value={value}
          >
            <RadioIndicator />
          </Radio>
          <span className="flex min-w-0 flex-col">
            <span className="text-muted-foreground text-xs">{heading}</span>
            <span className="break-words">{text}</span>
          </span>
        </label>
      ))}
    </RadioGroup>
  );
};

interface KnownRowProps {
  known: KnownPerson;
  here: TreeSnapshot;
  incoming: TreeSnapshot;
  answers: MergeAnswers;
}

/** A person here, and what the file brings to them. */
const KnownRow = ({ known, here, incoming, answers }: KnownRowProps) => {
  const { t } = useTranslation("transfer");
  const words = useMergeWords();
  const { change, differences, gains, pair, removals, xref } = known;
  const { basis, hereId } = pair;
  const name = words.person(here, hereId);
  // An answer shows at once, before the rest is worked out anew.
  const isApart = Boolean(xref && answers.apart.has(xref));
  const inDifferences = new Set(differences.map((entry) => entry.incomingId));
  const added = gains
    ? [
        ...words.items(incoming, {
          events: gains.events.filter((id) => !inDifferences.has(id)),
          names: gains.names.filter((id) => !inDifferences.has(id)),
        }),
        ...words.extras(gains),
      ]
    : [];
  const removed = removals ? words.items(here, removals) : [];
  return (
    <section
      aria-label={name}
      className="border-border flex flex-col gap-2 border-b py-4"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3">
        <PersonTextView
          className="max-sm:col-span-2"
          facts={words.lifespan(here, hereId)}
          name={<Highlight text={name} />}
          sex={here.persons.get(hereId)?.sex}
        />
        <span className="text-muted-foreground col-start-1 text-xs">
          {isApart
            ? t("merge.gains.isApart")
            : [
                t(`merge.basis.${basis}`),
                change?.isTaken
                  ? t(
                      change.isOnBoth
                        ? "merge.gains.changedOnBoth"
                        : "merge.gains.changedInFile"
                    )
                  : "",
              ]
                .filter(Boolean)
                .join(" · ")}
        </span>
        <span className="col-start-2 flex flex-wrap justify-end max-sm:row-start-2 sm:row-span-2 sm:row-start-1">
          {change && !isApart ? (
            <Button
              data-variant="ghost"
              onClick={() => {
                setKeep(hereId, change.isTaken);
              }}
            >
              {change.isTaken
                ? t("merge.gains.keepHere")
                : t("merge.gains.takeChange")}
            </Button>
          ) : null}
          <ApartButton isApart={isApart} xref={xref} />
        </span>
      </div>
      {isApart ? null : (
        <>
          {differences.map((difference) => (
            <DifferenceRow
              difference={difference}
              here={here}
              incoming={incoming}
              key={difference.key}
              lead={answers.lead}
              name={name}
            />
          ))}
          {added.length > 0 ? (
            <p className="m-0 text-sm text-pretty">
              {t("merge.gains.added", { items: added.join(" · ") })}
            </p>
          ) : null}
          {gains && gains.relatives.length > 0 ? (
            <p className="m-0 text-sm text-pretty">
              {t("merge.gains.relatives", {
                names: words.persons(here, gains.relatives),
              })}
            </p>
          ) : null}
          {removed.length > 0 ? (
            <p className="m-0 text-sm text-pretty">
              {t("merge.gains.removed", { items: removed.join(" · ") })}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
};

interface KnownProps {
  known: readonly KnownPerson[];
  here: TreeSnapshot;
  incoming: TreeSnapshot;
  answers: MergeAnswers;
}

/** The persons here the file has something new about. */
export const Known = ({ known, here, incoming, answers }: KnownProps) => {
  const { t } = useTranslation("transfer");
  const words = useMergeWords();
  const findText = useCallback(
    ({ pair }: KnownPerson) => words.person(here, pair.hereId),
    [words, here]
  );
  return (
    <>
      <Lead>{t("merge.gains.lead")}</Lead>
      <div className="min-h-0 flex-1">
        <VirtualList
          findText={findText}
          isMeasured
          itemHeight={KNOWN_HEIGHT}
          itemKey={({ pair }: KnownPerson) => pair.incomingId}
          items={known}
          label={t("merge.tabs.changed")}
          restoreKey={null}
          renderItem={(entry: KnownPerson) => (
            <KnownRow
              answers={answers}
              here={here}
              incoming={incoming}
              known={entry}
            />
          )}
        />
      </div>
    </>
  );
};
