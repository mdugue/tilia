import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import type { NewBranch, TreeSnapshot } from "@urahn/core";
import { ChevronRightIcon } from "lucide-react";
import { useId } from "react";

import { MeasuredList } from "../../components/data-table/measured-list";
import { VirtualList } from "../../components/data-table/virtual-list";
import { PersonTextView } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { setLeft } from "../../state/merging";
import type { MergeAnswers } from "../../state/merging";
import { Lead } from "./parts";
import { useMergeWords } from "./words";

const BRANCH_HEIGHT = 96;
const PERSON_HEIGHT = 40;
/** Above this many persons a branch is drawn as far as it is seen. */
const LONG_BRANCH = 100;

interface PersonRowProps {
  personId: string;
  incoming: TreeSnapshot;
  isLeft: boolean;
}

/** A new person, taken or not. */
const PersonRow = ({ personId, incoming, isLeft }: PersonRowProps) => {
  const words = useMergeWords();
  const id = useId();
  const person = incoming.persons.get(personId);
  const xref = person?.gedcomXref;
  return (
    <label className="flex min-h-10 items-center gap-2">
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
      <span className={`min-w-0 ${isLeft ? "opacity-60" : ""}`} id={id}>
        <PersonTextView
          facts={words.lifespan(incoming, personId)}
          name={words.person(incoming, personId)}
          sex={person?.sex}
        />
      </span>
    </label>
  );
};

interface BranchRowProps {
  branch: NewBranch;
  incoming: TreeSnapshot;
  leave: ReadonlySet<string>;
}

/** New persons who belong together, and whom here they belong to. */
const BranchRow = ({ branch, incoming, leave }: BranchRowProps) => {
  const { t } = useTranslation("transfer");
  const words = useMergeWords();
  const { ids, tie } = branch;
  const xrefOf = (id: string) => incoming.persons.get(id)?.gedcomXref ?? "";
  const xrefs = ids.map(xrefOf).filter(Boolean);
  const taken = ids.filter((id) => !leave.has(xrefOf(id))).length;
  const title = t(`merge.branch.${tie?.relation ?? "apart"}`, {
    count: ids.length,
    names: tie ? words.persons(incoming, tie.to) : "",
  });
  const row = (id: string) => (
    <PersonRow
      incoming={incoming}
      isLeft={leave.has(xrefOf(id))}
      personId={id}
    />
  );
  const [first] = ids;
  const isAlone = ids.length === 1 && first !== undefined;
  return (
    <Collapsible
      className="border-border border-b py-3"
      render={<section aria-label={title} />}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex min-w-0 flex-1 flex-col ${taken === 0 ? "opacity-60" : ""}`}
        >
          <span className="font-medium text-pretty">{title}</span>
          {isAlone ? (
            <PersonTextView
              className="min-h-8 text-sm"
              facts={words.lifespan(incoming, first)}
              name={words.person(incoming, first)}
              sex={incoming.persons.get(first)?.sex}
            />
          ) : (
            <CollapsibleTrigger className="hover:bg-muted -mx-1.5 flex min-h-8 min-w-0 items-center gap-1.5 rounded-md px-1.5 text-start text-sm">
              <ChevronRightIcon
                aria-hidden="true"
                className="urahn-disclosure text-muted-foreground size-4 shrink-0"
              />
              <span className="shrink-0 tabular-nums">
                {taken === ids.length || taken === 0
                  ? t("merge.branch.persons", { count: ids.length })
                  : t("merge.branch.taken", { taken, total: ids.length })}
              </span>
              <span className="text-muted-foreground min-w-0 truncate">
                {words.persons(incoming, ids)}
              </span>
            </CollapsibleTrigger>
          )}
        </div>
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
      {isAlone ? null : (
        <CollapsiblePanel>
          {ids.length > LONG_BRANCH ? (
            <div className="h-96 ps-6">
              <VirtualList
                findText={(id: string) => words.person(incoming, id)}
                itemHeight={PERSON_HEIGHT}
                itemKey={(id: string) => id}
                items={ids}
                label={title}
                renderItem={row}
              />
            </div>
          ) : (
            <ul aria-label={title} className="m-0 list-none p-0 ps-6">
              {ids.map((id) => (
                <li key={id}>{row(id)}</li>
              ))}
            </ul>
          )}
        </CollapsiblePanel>
      )}
    </Collapsible>
  );
};

interface BranchesProps {
  branches: readonly NewBranch[];
  incoming: TreeSnapshot;
  answers: MergeAnswers;
}

/** The new persons of the file, by whom here they hang on. */
export const Branches = ({ branches, incoming, answers }: BranchesProps) => {
  const { t } = useTranslation("transfer");
  const words = useMergeWords();
  if (branches.length === 0) {
    return <Lead>{t("merge.branch.none")}</Lead>;
  }
  return (
    <>
      <Lead>{t("merge.branch.lead")}</Lead>
      <div className="min-h-0 flex-1">
        <MeasuredList
          estimate={BRANCH_HEIGHT}
          findText={({ ids }: NewBranch) => words.persons(incoming, ids)}
          itemKey={({ ids }: NewBranch) => ids[0] ?? ""}
          items={branches}
          label={t("merge.tabs.new")}
          renderItem={(branch: NewBranch) => (
            <BranchRow
              branch={branch}
              incoming={incoming}
              leave={answers.leave}
            />
          )}
        />
      </div>
    </>
  );
};
