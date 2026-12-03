import { ChevronRightIcon } from "lucide-react";
import { useId, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { FamilyLinkDialog } from "../../../components/editors/family-link-dialog";
import type { LinkRequest } from "../../../components/editors/family-plan";
import { RelationSelect } from "../../../components/editors/relation-select";
import { markMorph, Morph } from "../../../components/morph";
import type { MorphAt } from "../../../components/morph";
import { PersonChip } from "../../../components/person-chip";
import {
  Add,
  RemoveButton,
  RestoreButton,
} from "../../../components/record-field";
import type { RowState } from "../../../components/record-field";
import { RecordSection, useEditing } from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { formatRoute, recordRoute } from "../../../state/router";
import { relationKey } from "../edit/draft";
import type { PersonDraft } from "../edit/draft";
import { parentFamiliesOf, siblingGroupsOf, unionsOf } from "../relatives";
import type { HalfSibling, ParentFamily, Union } from "../relatives";

export interface DraftProps {
  draft: PersonDraft;
  patch: (changes: Partial<PersonDraft>) => void;
}

type Ask = (request: LinkRequest) => void;

const toggled = (ids: readonly string[], id: string): string[] =>
  ids.includes(id) ? ids.filter((entry) => entry !== id) : [...ids, id];

/** A family as a profile shows it: the block its page opens from. */
const KIN_SLOT = "kin";

const kinMorph = (familyId: string): MorphAt => ({
  id: familyId,
  section: "families",
  slot: KIN_SLOT,
});

const FamilyLink = ({ familyId }: { familyId: string }) => {
  const { t } = useTranslation("persons");
  return (
    <a
      className="text-muted-foreground hover:text-foreground -me-1 flex h-(--tilia-control-height) shrink-0 items-center gap-0.5 rounded-md px-1 text-xs hover:underline hover:underline-offset-2"
      href={formatRoute(recordRoute("families", familyId))}
      onClick={() => {
        markMorph("families", familyId, KIN_SLOT);
      }}
    >
      {t("family.openFamily")}
      <ChevronRightIcon aria-hidden="true" className="size-3.5" />
    </a>
  );
};

interface StagedProps {
  removed: boolean;
  removeLabel: string;
  restoreLabel: string;
  onToggle: () => void;
}

const StageButton = ({
  removed,
  removeLabel,
  restoreLabel,
  onToggle,
}: StagedProps) =>
  removed ? (
    <RestoreButton label={restoreLabel} onClick={onToggle} />
  ) : (
    <RemoveButton label={removeLabel} onClick={onToggle} />
  );

interface KinRowProps {
  personId: string;
  detail?: string;
  morphSlot: string;
  removed?: boolean;
  /** How the open draft differs in this row, see `useRowState`. */
  state?: RowState;
  /** What stands after the person while editing: a select, a button. */
  children?: ReactNode;
  /** A second line that belongs to the person, e.g. how they are related. */
  below?: ReactNode;
}

export const KinRow = ({
  personId,
  detail,
  morphSlot,
  removed = false,
  state,
  children,
  below,
}: KinRowProps) => (
  <li className="flex min-w-0 flex-col" data-row={removed ? "gone" : state}>
    <div className="flex min-w-0 items-center gap-1">
      <span
        className={`-ms-2 min-w-0 flex-1 ${removed ? "line-through opacity-50" : ""}`}
      >
        <PersonChip
          className="w-full"
          detail={detail}
          morphSlot={morphSlot}
          personId={personId}
        />
      </span>
      {children}
    </div>
    {below}
  </li>
);

interface GroupProps {
  title: string;
  children: ReactNode;
}

export const Group = ({ title, children }: GroupProps) => {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col">
      <h3
        className="record-label text-muted-foreground m-0 font-normal"
        id={id}
      >
        {title}
      </h3>
      {children}
    </section>
  );
};

interface FamilyColumnProps {
  familyId: string;
  /** What the family is to the person: "Eltern", "Ehe". */
  title: string;
  /** A few quiet words after the title, e.g. when the wedding was. */
  facts?: string;
  /** What ends the head of the column while editing. */
  action?: ReactNode;
  children: ReactNode;
}

/**
 * One family of the person, as a column: the head names it and leads to
 * its page, the persons stand below. It is the place the family's page
 * opens out of.
 */
const FamilyColumn = ({
  familyId,
  title,
  facts,
  action,
  children,
}: FamilyColumnProps) => {
  const id = useId();
  const editing = useEditing();
  return (
    <Morph at={kinMorph(familyId)} part="surface">
      <section aria-labelledby={id} className="flex min-w-0 flex-col">
        <div className="border-border mb-1 flex min-w-0 items-center gap-2 border-b pb-1">
          <p className="m-0 flex min-w-0 flex-1 items-baseline gap-2">
            <span className="text-sm font-semibold" id={id}>
              {title}
            </span>
            {facts ? (
              <span className="text-muted-foreground min-w-0 truncate text-xs">
                {facts}
              </span>
            ) : null}
          </p>
          {editing ? action : <FamilyLink familyId={familyId} />}
        </div>
        {children}
      </section>
    </Morph>
  );
};

/** A quiet label over a list inside a column. */
const Label = ({ children }: { children: ReactNode }) => (
  <p className="record-label text-muted-foreground m-0 mt-1">{children}</p>
);

const LIST = "m-0 flex list-none flex-col p-0";

interface ParentsProps extends DraftProps {
  family: ParentFamily;
  /** The other children of this family. */
  siblings: readonly string[];
  /** Children of a parent's other unions; listed with the first family. */
  half: readonly HalfSibling[];
}

const ParentsOf = ({ family, siblings, half, draft, patch }: ParentsProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const labels = useLabels();
  const removed = draft.removedChildLinks.includes(family.link.id);
  const names = family.parents
    .map((parent) => labels.person(parent.personId, "short"))
    .join(" & ");
  return (
    <FamilyColumn
      action={
        <StageButton
          onToggle={() => {
            patch({
              removedChildLinks: toggled(
                draft.removedChildLinks,
                family.link.id
              ),
            });
          }}
          removed={removed}
          removeLabel={t("edit.family.leaveParents", { names })}
          restoreLabel={t("edit.family.restore", { name: names })}
        />
      }
      familyId={family.familyId}
      title={t("family.parents")}
    >
      <ul className={LIST}>
        {family.parents.map((parent) => {
          const key = relationKey(family.link.id, parent.slot);
          const relation = draft.relations[key] ?? parent.relation;
          return (
            <KinRow
              detail={
                editing || relation === "biological"
                  ? undefined
                  : t(`domain:parentRelation.${relation}`)
              }
              key={parent.personId}
              morphSlot={`parents:${family.familyId}`}
              personId={parent.personId}
              removed={removed}
            >
              {editing && !removed ? (
                <RelationSelect
                  label={t("family.relationTo", {
                    name: labels.person(parent.personId),
                  })}
                  onChange={(next) => {
                    patch({ relations: { ...draft.relations, [key]: next } });
                  }}
                  value={relation}
                />
              ) : null}
            </KinRow>
          );
        })}
        {family.parents.length === 0 ? (
          <li className="record-label text-muted-foreground">
            {t("edit.family.noParentsInFamily")}
          </li>
        ) : null}
      </ul>
      {siblings.length > 0 || half.length > 0 ? (
        <>
          <Label>{t("family.siblings")}</Label>
          <ul className={LIST}>
            {siblings.map((siblingId) => (
              <KinRow
                key={siblingId}
                morphSlot={`siblings:${family.familyId}`}
                personId={siblingId}
              />
            ))}
            {half.map((sibling) => (
              <KinRow
                below={
                  <p className="text-muted-foreground m-0 -mt-1 ps-8 pb-1 text-xs">
                    {t("family.halfVia", {
                      name: sibling.sharedParentIds
                        .map((parentId) => labels.person(parentId, "short"))
                        .join(", "),
                    })}
                  </p>
                }
                key={sibling.personId}
                morphSlot={`siblings:${family.familyId}`}
                personId={sibling.personId}
              />
            ))}
          </ul>
        </>
      ) : null}
    </FamilyColumn>
  );
};

interface UnionProps extends DraftProps {
  personId: string;
  union: Union;
  ask: Ask;
}

const UnionOf = ({ personId, union, draft, patch, ask }: UnionProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const labels = useLabels();
  const rowId = union.partnerRowId ?? "";
  const left = draft.removedPartnerRows.includes(rowId);
  const partner = union.partnerId
    ? labels.person(union.partnerId, "short")
    : t("family.unknownPartner");
  const { marriage } = union;
  const facts = [
    marriage ? `∞ ${labels.date(marriage.dateValue)}`.trim() : "",
    marriage ? labels.place(marriage.placeId, 1) : "",
  ].filter(Boolean);
  return (
    <FamilyColumn
      action={
        rowId ? (
          <StageButton
            onToggle={() => {
              patch({
                removedPartnerRows: toggled(draft.removedPartnerRows, rowId),
              });
            }}
            removed={left}
            removeLabel={t("edit.family.leaveUnion", { name: partner })}
            restoreLabel={t("edit.family.restore", { name: partner })}
          />
        ) : null
      }
      facts={facts.join(", ")}
      familyId={union.familyId}
      title={t(`domain:familyType.${union.type}`)}
    >
      <ul className={LIST}>
        {union.partnerId ? (
          <KinRow
            morphSlot={`partner:${union.familyId}`}
            personId={union.partnerId}
            removed={left}
          />
        ) : (
          <li className="record-label text-muted-foreground">{partner}</li>
        )}
      </ul>
      {union.children.length > 0 ? (
        <>
          <Label>{t("family.children")}</Label>
          <ul className={LIST}>
            {union.children.map((child) => {
              const gone = draft.removedChildLinks.includes(child.id);
              const name = labels.person(child.childId);
              return (
                <KinRow
                  key={child.id}
                  morphSlot={`children:${union.familyId}`}
                  personId={child.childId}
                  removed={gone}
                >
                  {editing ? (
                    <StageButton
                      onToggle={() => {
                        patch({
                          removedChildLinks: toggled(
                            draft.removedChildLinks,
                            child.id
                          ),
                        });
                      }}
                      removed={gone}
                      removeLabel={t("family.removeChild.label", { name })}
                      restoreLabel={t("edit.family.restore", { name })}
                    />
                  ) : null}
                </KinRow>
              );
            })}
          </ul>
        </>
      ) : null}
      {editing && !left ? (
        <div className="flex flex-wrap gap-x-3">
          <Add
            label={t("family.addChild")}
            onAdd={() => {
              ask({ familyId: union.familyId, kind: "child", personId });
            }}
          />
          {union.partnerId ? null : (
            <Add
              label={t("edit.links.partnerInUnion")}
              onAdd={() => {
                ask({ familyId: union.familyId, kind: "partner", personId });
              }}
            />
          )}
        </div>
      ) : null}
    </FamilyColumn>
  );
};

/**
 * The families of a person, side by side: the one they come from, with
 * parents and siblings, and each union with its children. While editing,
 * links are taken off here and relatives are added through the person
 * search; what adds one stands in one line below.
 */
export const PersonKin = ({
  personId,
  draft,
  patch,
}: DraftProps & { personId: string }) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const [request, setRequest] = useState<LinkRequest | null>(null);
  const families = useMemo(
    () => parentFamiliesOf(snapshot, personId),
    [snapshot, personId]
  );
  const siblings = useMemo(
    () => siblingGroupsOf(snapshot, personId),
    [snapshot, personId]
  );
  const unions = useMemo(
    () => unionsOf(snapshot, personId),
    [snapshot, personId]
  );
  const isEmpty = families.length === 0 && unions.length === 0;
  if (isEmpty && !editing) {
    return null;
  }
  return (
    <RecordSection title={t("family.title")}>
      {isEmpty ? null : (
        <div className="grid gap-x-10 gap-y-6 @2xl:grid-cols-2">
          {families.map((family, index) => {
            const inFamily = new Set(
              (snapshot.childrenByFamily.get(family.familyId) ?? []).map(
                (child) => child.childId
              )
            );
            return (
              <ParentsOf
                draft={draft}
                family={family}
                half={index === 0 ? siblings.half : []}
                key={family.familyId}
                patch={patch}
                siblings={siblings.full.filter((id) => inFamily.has(id))}
              />
            );
          })}
          {unions.map((union) => (
            <UnionOf
              ask={setRequest}
              draft={draft}
              key={union.familyId}
              patch={patch}
              personId={personId}
              union={union}
            />
          ))}
        </div>
      )}
      {editing ? (
        <div className="flex flex-wrap gap-x-3">
          <Add
            label={t("family.addParent")}
            onAdd={() => {
              setRequest({ kind: "parent", personId });
            }}
            short={t("family.addShort.parent")}
          />
          <Add
            label={t("family.addPartner")}
            onAdd={() => {
              setRequest({ kind: "partner", personId });
            }}
            short={t("family.addShort.partner")}
          />
          {unions.length === 0 ? (
            <Add
              label={t("family.addChild")}
              onAdd={() => {
                setRequest({ kind: "child", personId });
              }}
              short={t("family.addShort.child")}
            />
          ) : null}
        </div>
      ) : null}
      <FamilyLinkDialog
        onClose={() => {
          setRequest(null);
        }}
        request={request}
      />
    </RecordSection>
  );
};
