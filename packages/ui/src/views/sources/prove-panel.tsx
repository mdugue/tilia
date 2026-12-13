import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { Collapsible, CollapsiblePanel } from "@ui-sdk/react/collapsible";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { linkCitation } from "@urahn/core";
import type { Citation } from "@urahn/core";
import { ListChecksIcon } from "lucide-react";
import { useId, useMemo, useState } from "react";

import { PersonAvatar } from "../../components/person-avatar";
import { PersonPickerDialog } from "../../components/person-picker/dialog";
import { PersonText } from "../../components/person-text";
import { RemoveButton } from "../../components/record-field";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { change } from "../../lib/run";
import { useSnapshot } from "../../state/app";
import { PROVE_SCOPES, proveCandidates } from "./prove";
import type { ClaimGroup, ProveScope } from "./prove";

const isScope = (value: unknown): value is ProveScope =>
  typeof value === "string" &&
  (PROVE_SCOPES as readonly string[]).includes(value);

interface PanelProps {
  citation: Citation;
  personId: string;
  onDone: () => void;
}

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
  // What is left out, so that a kind the scope brings in starts ticked.
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const candidates = useMemo(
    () => proveCandidates(snapshot, citation.id, personId, scope),
    [snapshot, citation.id, personId, scope]
  );
  const number = new Intl.NumberFormat(locale);
  const chosen = candidates.groups.filter((group) => !left.has(group.key));
  const count = chosen.reduce((sum, group) => sum + group.targets.length, 0);
  const name = labels.person(personId);
  const labelOf = (group: ClaimGroup): string =>
    group.event ? labels.event(group.event) : t(`prove.kind.${group.kind}`);
  const tick = (key: string, on: boolean) => {
    setLeft((now) => {
      const next = new Set(now);
      if (on) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };
  const prove = async () => {
    const targets = chosen.flatMap((group) => group.targets);
    await change((tx) => {
      for (const target of targets) {
        linkCitation(tx, citation.id, target);
      }
    });
    onDone();
  };

  return (
    <fieldset
      aria-label={t("prove.panel", { name })}
      className="border-border m-0 flex min-w-0 flex-col gap-3 rounded-(--ui-radius) border p-3"
    >
      <div className="flex items-center gap-2">
        <PersonAvatar personId={personId} size="sm" />
        <PersonText
          className="min-w-0 flex-1 font-medium"
          personId={personId}
        />
        <RemoveButton label={t("prove.close")} onClick={onDone} />
      </div>
      <SegmentedControl
        aria-label={t("prove.scopeLabel")}
        onValueChange={(next: unknown) => {
          if (isScope(next)) {
            setScope(next);
          }
        }}
        value={scope}
      >
        <SegmentedControlIndicator />
        {PROVE_SCOPES.map((value) => (
          <SegmentedControlItem key={value} value={value}>
            {t(`prove.scope.${value}`)}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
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
              <li key={group.key}>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    aria-label={`${labelOf(group)} (${number.format(group.targets.length)})`}
                    checked={!left.has(group.key)}
                    onCheckedChange={(next: boolean | "indeterminate") => {
                      tick(group.key, next === true);
                    }}
                  >
                    <CheckboxIndicator />
                  </Checkbox>
                  <span aria-hidden="true" className="min-w-0 flex-1 truncate">
                    {labelOf(group)}
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-muted-foreground tabular-nums"
                  >
                    {number.format(group.targets.length)}
                  </span>
                </label>
              </li>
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
  const [personId, setPersonId] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <div>
        <Button
          aria-controls={id}
          aria-expanded={personId !== null}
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
      <Collapsible open={personId !== null}>
        <CollapsiblePanel id={id}>
          {personId ? (
            <ProvePanel
              citation={citation}
              key={personId}
              onDone={() => {
                setPersonId(null);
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
        }}
        open={picking}
        title={t("prove.pick")}
      />
    </div>
  );
};
