import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import type { TreeSnapshot } from "@urahn/core";
import { ChevronRightIcon, Undo2Icon, UserRoundCheckIcon } from "lucide-react";
import { useCallback, useId, useMemo, useState } from "react";

import { VirtualList } from "../../components/data-table/virtual-list";
import { Highlight } from "../../components/highlight";
import { IconButton } from "../../components/icon-button";
import { PersonPickerDialog } from "../../components/person-picker/dialog";
import { PersonTextView } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { forgetAnswer, setLeft, setSame } from "../../state/merging";
import type { MergeAnswers } from "../../state/merging";
import type { ListedBranch, MergeModel } from "./model";
import { Lead } from "./parts";
import { useMergeWords } from "./words";

const ROW_HEIGHT = 44;

type Assigned = MergeModel["assigned"][number];

/** The rows of the list: one scroll, however long a branch is. */
type Row =
  | { kind: "assigned"; key: string; assigned: Assigned }
  | { kind: "branch"; key: string; branch: ListedBranch; isOpen: boolean }
  | {
      kind: "person";
      key: string;
      personId: string;
      /** The branch of one who is all there is to it. */
      alone: ListedBranch | null;
    };

interface AssignedRowProps {
  assigned: Assigned;
  here: TreeSnapshot;
  incoming: TreeSnapshot;
}

/** A person of the file the user said is someone here, with the way back. */
const AssignedRow = ({ assigned, here, incoming }: AssignedRowProps) => {
  const { t } = useTranslation("transfer");
  const words = useMergeWords();
  const { hereId, incomingId, xref } = assigned;
  const known = [words.person(here, hereId), words.lifespan(here, hereId)];
  return (
    <div className="border-border flex min-h-11 items-center gap-3 border-b py-1">
      <UserRoundCheckIcon
        aria-hidden="true"
        className="text-primary size-4 shrink-0"
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <PersonTextView
          facts={words.lifespan(incoming, incomingId)}
          name={<Highlight text={words.person(incoming, incomingId)} />}
          sex={incoming.persons.get(incomingId)?.sex}
        />
        <span className="text-muted-foreground text-xs text-pretty">
          {t("merge.assign.done", { name: known.filter(Boolean).join(", ") })}
        </span>
      </span>
      <IconButton
        label={t("merge.assign.undo")}
        onClick={() => {
          forgetAnswer(xref);
        }}
      >
        <Undo2Icon aria-hidden="true" />
      </IconButton>
    </div>
  );
};

interface PersonRowProps {
  personId: string;
  incoming: TreeSnapshot;
  leave: ReadonlySet<string>;
  note: string;
  onAssign: (personId: string) => void;
}

/** A new person, taken or not, or someone who is here already. */
const PersonRow = ({
  personId,
  incoming,
  leave,
  note,
  onAssign,
}: PersonRowProps) => {
  const { t } = useTranslation("transfer");
  const words = useMergeWords();
  const id = useId();
  const person = incoming.persons.get(personId);
  const xref = person?.gedcomXref;
  const isLeft = Boolean(xref && leave.has(xref));
  const name = words.person(incoming, personId);
  return (
    <div
      className={`border-border flex min-h-11 items-center gap-2 border-b ${note ? "py-2" : "md:ps-6"}`}
    >
      <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3">
        <Checkbox
          aria-labelledby={id}
          checked={!isLeft}
          disabled={!xref}
          onCheckedChange={(next: boolean | "indeterminate") => {
            if (xref) {
              setLeft([xref], next !== true);
            }
          }}
        >
          <CheckboxIndicator />
        </Checkbox>
        <span className={`flex min-w-0 flex-col ${isLeft ? "opacity-60" : ""}`}>
          <span id={id}>
            <PersonTextView
              facts={words.lifespan(incoming, personId)}
              name={<Highlight text={name} />}
              sex={person?.sex}
            />
          </span>
          {note ? (
            <span className="text-muted-foreground text-xs text-pretty">
              {note}
            </span>
          ) : null}
        </span>
      </label>
      {xref ? (
        <Button
          aria-label={`${t("merge.assign.action")}: ${name}`}
          className="text-muted-foreground"
          data-variant="ghost"
          onClick={() => {
            onAssign(personId);
          }}
        >
          <UserRoundCheckIcon aria-hidden="true" className="md:hidden" />
          <span className="max-md:hidden">{t("merge.assign.action")}</span>
        </Button>
      ) : null}
    </div>
  );
};

interface BranchRowProps {
  branch: ListedBranch;
  incoming: TreeSnapshot;
  leave: ReadonlySet<string>;
  title: string;
  isOpen: boolean;
  /** The branch holds only whom a search found: all there is to act on. */
  isSearched: boolean;
  onToggle: () => void;
}

/** What new persons have in common, over their rows. */
const BranchRow = ({
  branch,
  incoming,
  leave,
  title,
  isOpen,
  isSearched,
  onToggle,
}: BranchRowProps) => {
  const { t } = useTranslation("transfer");
  const words = useMergeWords();
  const { ids } = branch;
  const xrefs = ids.flatMap((id) => incoming.persons.get(id)?.gedcomXref ?? []);
  const taken = ids.length - xrefs.filter((xref) => leave.has(xref)).length;
  const count =
    taken === ids.length || taken === 0
      ? t("merge.branch.persons", { count: ids.length })
      : t("merge.branch.taken", { taken, total: ids.length });
  const text = (
    <span
      className={`flex min-w-0 flex-col ${taken === 0 ? "opacity-60" : ""}`}
    >
      <span className="font-medium text-pretty">{title}</span>
      <span className="text-muted-foreground truncate text-xs tabular-nums">
        {isOpen ? count : `${count}: ${words.persons(incoming, ids)}`}
      </span>
    </span>
  );
  return (
    <div className="border-border flex items-center gap-3 border-b py-1.5">
      {isSearched ? (
        <div className="min-w-0 flex-1 py-1">{text}</div>
      ) : (
        <button
          aria-expanded={isOpen}
          className="hover:bg-muted -ms-1.5 flex min-h-11 min-w-0 flex-1 items-center gap-1.5 rounded-md px-1.5 py-1 text-start"
          onClick={onToggle}
          type="button"
        >
          <ChevronRightIcon
            aria-hidden="true"
            className="urahn-disclosure text-muted-foreground size-4 shrink-0"
          />
          {text}
        </button>
      )}
      {xrefs.length > 0 ? (
        <Button
          data-variant="ghost"
          onClick={() => {
            setLeft(xrefs, taken > 0);
          }}
        >
          {taken > 0 ? t("merge.branch.leave") : t("merge.branch.take")}
        </Button>
      ) : null}
    </div>
  );
};

/** Which branches show their persons; the page keeps it between its tabs. */
export interface Folding {
  /** Several branches are an overview first, a single one is its persons. */
  startsOpen: boolean;
  /** The rows that were folded the other way since. */
  toggled: ReadonlySet<string>;
  toggle: (key: string) => void;
}

export const useFolding = (startsOpen: boolean): Folding => {
  const [folding, setFolding] = useState(() => ({
    startsOpen,
    toggled: new Set<string>(),
  }));
  return {
    ...folding,
    toggle: (key) => {
      setFolding((current) => {
        const toggled = new Set(current.toggled);
        if (!toggled.delete(key)) {
          toggled.add(key);
        }
        return { ...current, toggled };
      });
    },
  };
};

interface BranchesProps {
  branches: readonly ListedBranch[];
  assigned: readonly Assigned[];
  /** Persons here who are someone of the file already. */
  pairedIds: readonly string[];
  here: TreeSnapshot;
  incoming: TreeSnapshot;
  answers: MergeAnswers;
  isSearched: boolean;
  folding: Folding;
}

/** The new persons of the file, by whom here they hang on. */
export const Branches = ({
  branches,
  assigned,
  pairedIds,
  here,
  incoming,
  answers,
  isSearched,
  folding,
}: BranchesProps) => {
  const { t } = useTranslation("transfer");
  const words = useMergeWords();
  const { startsOpen, toggled } = folding;
  const [assigning, setAssigning] = useState<string | null>(null);
  const titleOf = useCallback(
    ({ size, tie }: ListedBranch): string =>
      t(`merge.branch.${tie?.relation ?? "apart"}`, {
        count: size,
        names: tie ? words.persons(incoming, tie.to) : "",
      }),
    [t, words, incoming]
  );
  const rows = useMemo(
    (): Row[] => [
      ...assigned.map((entry): Row => ({
        assigned: entry,
        key: entry.incomingId,
        kind: "assigned",
      })),
      ...branches.flatMap((branch): Row[] => {
        const [first] = branch.ids;
        if (first === undefined) {
          return [];
        }
        if (branch.size === 1) {
          return [
            { alone: branch, key: first, kind: "person", personId: first },
          ];
        }
        const isOpen =
          isSearched || startsOpen !== toggled.has(`branch:${first}`);
        const persons = branch.ids.map((personId): Row => ({
          alone: null,
          key: personId,
          kind: "person",
          personId,
        }));
        return [
          { branch, isOpen, key: `branch:${first}`, kind: "branch" },
          ...(isOpen ? persons : []),
        ];
      }),
    ],
    [assigned, branches, isSearched, startsOpen, toggled]
  );
  const rowOf = (row: Row) => {
    if (row.kind === "assigned") {
      return (
        <AssignedRow assigned={row.assigned} here={here} incoming={incoming} />
      );
    }
    if (row.kind === "branch") {
      return (
        <BranchRow
          branch={row.branch}
          incoming={incoming}
          isOpen={row.isOpen}
          isSearched={isSearched}
          leave={answers.leave}
          onToggle={() => {
            folding.toggle(row.key);
          }}
          title={titleOf(row.branch)}
        />
      );
    }
    return (
      <PersonRow
        incoming={incoming}
        leave={answers.leave}
        note={row.alone ? titleOf(row.alone) : ""}
        onAssign={setAssigning}
        personId={row.personId}
      />
    );
  };
  // Found by the browser's search too, folded or not.
  const findText = useCallback(
    (row: Row): string => {
      if (row.kind === "branch") {
        return row.isOpen
          ? titleOf(row.branch)
          : words.persons(incoming, row.branch.ids);
      }
      return words.person(
        incoming,
        row.kind === "assigned" ? row.assigned.incomingId : row.personId
      );
    },
    [titleOf, words, incoming]
  );
  const nameOf = (personId: string) => words.person(incoming, personId);
  return (
    <>
      <Lead>{t("merge.branch.lead")}</Lead>
      <div className="min-h-0 flex-1">
        <VirtualList
          findText={findText}
          glideKey={toggled}
          isMeasured
          itemHeight={ROW_HEIGHT}
          itemKey={({ key }: Row) => key}
          items={rows}
          label={t("merge.tabs.new")}
          renderItem={rowOf}
          restoreKey={null}
        />
      </div>
      <PersonPickerDialog
        exclude={pairedIds}
        initialQuery={assigning ? nameOf(assigning) : ""}
        onOpenChange={(open) => {
          if (!open) {
            setAssigning(null);
          }
        }}
        onPick={(hereId) => {
          const xref = assigning
            ? incoming.persons.get(assigning)?.gedcomXref
            : null;
          if (xref) {
            setSame([[xref, hereId]]);
          }
        }}
        open={assigning !== null}
        title={t("merge.assign.title", {
          name: assigning ? nameOf(assigning) : "",
        })}
      />
    </>
  );
};
