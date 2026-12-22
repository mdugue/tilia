import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { linkCitation } from "@urahn/core";
import type { Citation } from "@urahn/core";
import { ChevronRightIcon, ListChecksIcon } from "lucide-react";
import { memo, useCallback, useId, useMemo, useState } from "react";

import { useFamilyLabel } from "../../components/editors/family-label";
import { PersonAvatar } from "../../components/person-avatar";
import { PersonPickerDialog } from "../../components/person-picker/dialog";
import { PersonText } from "../../components/person-text";
import {
  ChoiceControl,
  FACT_COLUMNS,
  RemoveButton,
} from "../../components/record-field";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { change } from "../../lib/run";
import { useSnapshot } from "../../state/app";
import { PROVE_SCOPES, proveCandidates } from "./prove";
import type { ClaimGroup, ProveItem, ProveScope } from "./prove";

interface PanelProps {
  citation: Citation;
  personId: string;
  onDone: () => void;
}

/** Whose statement an item is, in the words of a row under its kind. */
const ItemLabel = ({ item }: { item: ProveItem }) => {
  const labels = useLabels();
  const familyLabel = useFamilyLabel();
  const who =
    item.target.kind === "family"
      ? familyLabel(item.target.id)
      : labels.person(item.personId);
  const when = item.event ? labels.date(item.event.dateValue) : "";
  return (
    <>
      <span className="min-w-0 flex-1 truncate">{who}</span>
      {when ? (
        <span className="text-muted-foreground shrink-0 tabular-nums">
          {when}
        </span>
      ) : null}
    </>
  );
};

interface ItemProps {
  item: ProveItem;
  checked: boolean;
  onTick: (items: readonly ProveItem[], on: boolean) => void;
}

/** One statement, ticked alone; redrawn only when its own tick changes. */
const ProveItemRowView = ({ item, checked, onTick }: ItemProps) => (
  <li>
    <label className="flex items-center gap-2 text-sm">
      <Checkbox
        checked={checked}
        onCheckedChange={(next: boolean | "indeterminate") => {
          onTick([item], next === true);
        }}
      >
        <CheckboxIndicator />
      </Checkbox>
      <ItemLabel item={item} />
    </label>
  </li>
);
const ProveItemRow = memo(ProveItemRowView);

interface GroupProps {
  group: ClaimGroup;
  label: string;
  left: ReadonlySet<string>;
  number: Intl.NumberFormat;
  onTick: (items: readonly ProveItem[], on: boolean) => void;
}

/**
 * One kind of statement with its number: ticked as a whole, and unfolded
 * by its number into the statements one by one, so one that the source
 * does not say (a birthplace it contradicts) can be left out alone.
 */
const ProveGroup = ({ group, label, left, number, onTick }: GroupProps) => {
  const { t } = useTranslation("sources");
  const total = group.items.length;
  const taken = group.items.filter((item) => !left.has(item.key)).length;
  const partly = taken > 0 && taken < total;
  const checked = partly ? "indeterminate" : taken === total;
  const shownCount =
    taken === total
      ? number.format(total)
      : t("prove.someOf", {
          taken: number.format(taken),
          total: number.format(total),
        });
  return (
    <Collapsible
      // As wide as the row for as long as the panel is there, so also on
      // its way out.
      className="has-[>[data-slot=collapsible-panel]]:col-span-full"
      render={<li />}
    >
      <div className="flex items-center gap-2 text-sm">
        <label className="flex min-w-0 flex-1 items-center gap-2">
          <Checkbox
            aria-label={`${label} (${shownCount})`}
            checked={checked}
            onCheckedChange={(next: boolean | "indeterminate") => {
              onTick(group.items, next === true);
            }}
          >
            <CheckboxIndicator />
          </Checkbox>
          <span aria-hidden="true" className="min-w-0 flex-1 truncate">
            {label}
          </span>
        </label>
        <CollapsibleTrigger
          aria-label={t("prove.each", { kind: label, count: total })}
          className="text-muted-foreground hover:text-foreground -me-1 inline-flex items-center gap-0.5 rounded-sm px-1 tabular-nums"
        >
          {shownCount}
          <ChevronRightIcon
            aria-hidden="true"
            className="urahn-disclosure size-3.5"
          />
        </CollapsibleTrigger>
      </div>
      <CollapsiblePanel>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-x-4 gap-y-0.5 py-1 ps-6">
          {group.items.map((item) => (
            <ProveItemRow
              checked={!left.has(item.key)}
              item={item}
              key={item.key}
              onTick={onTick}
            />
          ))}
        </ul>
      </CollapsiblePanel>
    </Collapsible>
  );
};

/**
 * The statements of one person, or of their line, that one citation is
 * to prove: ticked by kind, all of them to begin with, and linked in one
 * step that joins the page's draft.
 */
const ProvePanel = ({ citation, personId, onDone }: PanelProps) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const locale = useLocale();
  const [scope, setScope] = useState<ProveScope>("person");
  // What is left out, statement by statement, so that what the scope
  // brings in starts ticked.
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const open = useMemo(
    () => proveCandidates(snapshot, citation.id, personId, scope),
    [snapshot, citation.id, personId, scope]
  );
  // Once linked, the statements are no longer open; the panel goes on
  // showing them while it closes, or it would shrink before that.
  const [linked, setLinked] = useState<typeof open | null>(null);
  const candidates = linked ?? open;
  const number = new Intl.NumberFormat(locale);
  const chosen = candidates.groups.flatMap((group) =>
    group.items.filter((item) => !left.has(item.key))
  );
  const count = chosen.length;
  const name = labels.person(personId);
  const labelOf = (group: ClaimGroup): string =>
    group.event ? labels.event(group.event) : t(`prove.kind.${group.kind}`);
  const tick = useCallback((items: readonly ProveItem[], on: boolean) => {
    setLeft((now) => {
      const next = new Set(now);
      for (const item of items) {
        if (on) {
          next.delete(item.key);
        } else {
          next.add(item.key);
        }
      }
      return next;
    });
  }, []);
  const prove = async () => {
    setLinked(candidates);
    try {
      await change((tx) => {
        for (const item of chosen) {
          linkCitation(tx, citation.id, item.target);
        }
      });
    } catch (error) {
      setLinked(null);
      throw error;
    }
    onDone();
  };

  return (
    <fieldset
      aria-label={t("prove.panel", { name })}
      className="border-border m-0 flex min-w-0 flex-col gap-3 rounded-(--ui-radius) border p-3 [--record-bleed:0px]"
    >
      <div className="flex items-center gap-2">
        <PersonAvatar personId={personId} size="sm" />
        <PersonText
          className="min-w-0 flex-1 font-medium"
          personId={personId}
        />
        <RemoveButton label={t("prove.close")} onClick={onDone} />
      </div>
      <ChoiceControl
        label={t("prove.scopeLabel")}
        onChange={setScope}
        options={PROVE_SCOPES.map((option) => ({
          label: t(`prove.scope.${option}`),
          value: option,
        }))}
        value={scope}
      />
      <p className="text-muted-foreground m-0 text-sm">
        {[
          t("prove.persons", {
            count: candidates.persons,
            formatted: number.format(candidates.persons),
          }) + (scope === "descendants" ? `, ${t("prove.partners")}` : ""),
          candidates.cited > 0
            ? t("prove.cited", {
                count: candidates.cited,
                formatted: number.format(candidates.cited),
              })
            : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {candidates.groups.length > 0 ? (
        <>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-x-4 gap-y-1 p-0">
            {candidates.groups.map((group) => (
              <ProveGroup
                group={group}
                key={group.key}
                label={labelOf(group)}
                left={left}
                number={number}
                onTick={tick}
              />
            ))}
          </ul>
          <div>
            <Button
              data-variant="solid"
              disabled={count === 0}
              onClick={() => {
                void prove();
              }}
            >
              {t("prove.action", { count, formatted: number.format(count) })}
            </Button>
          </div>
        </>
      ) : (
        <p className="m-0 text-sm">
          {t(candidates.cited > 0 ? "prove.nothing" : "prove.empty")}
        </p>
      )}
    </fieldset>
  );
};

/**
 * The way to let one citation prove what a person's page says, from the
 * source's side: a person is chosen, and their statements, or those of
 * their whole line, unfold under the citation to be ticked (D-121).
 */
export const ProveFromPerson = ({ citation }: { citation: Citation }) => {
  const { t } = useTranslation("sources");
  const id = useId();
  const [picking, setPicking] = useState(false);
  /** Stays after `open` is over: the panel shows it while it closes. */
  const [personId, setPersonId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <div className={`${FACT_COLUMNS} gap-y-2`}>
      <div className="col-start-2 @max-md:col-start-1">
        <Button
          aria-controls={id}
          aria-expanded={open}
          className="-ms-2"
          data-variant="ghost"
          onClick={() => {
            setPicking(true);
          }}
        >
          <ListChecksIcon aria-hidden="true" />
          {t("prove.start")}
        </Button>
      </div>
      <Collapsible className="col-span-full" open={open}>
        <CollapsiblePanel id={id}>
          {personId ? (
            <ProvePanel
              citation={citation}
              key={personId}
              onDone={() => {
                setOpen(false);
              }}
              personId={personId}
            />
          ) : null}
        </CollapsiblePanel>
      </Collapsible>
      <PersonPickerDialog
        onOpenChange={setPicking}
        onPick={(picked) => {
          setPersonId(picked);
          setOpen(true);
        }}
        open={picking}
        title={t("prove.pick")}
      />
    </div>
  );
};
