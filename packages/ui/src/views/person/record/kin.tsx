import { ArrowUpRightIcon } from "lucide-react";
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
import { RecordBlock, useEditing } from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { formatRoute, recordRoute } from "../../../state/router";
import { relationKey } from "../edit/draft";
import type { PersonDraft } from "../edit/draft";
import { parentFamiliesOf, siblingGroupsOf, unionsOf } from "../relatives";
import type { ParentFamily, Union } from "../relatives";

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
      aria-label={t("family.openFamily")}
      className="text-muted-foreground hover:bg-control hover:text-foreground flex size-7 shrink-0 items-center justify-center rounded-md max-md:size-10"
      href={formatRoute(recordRoute("families", familyId))}
      onClick={() => {
        markMorph("families", familyId, KIN_SLOT);
      }}
      title={t("family.openFamily")}
    >
      <ArrowUpRightIcon aria-hidden="true" className="size-4" />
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

interface ParentsProps extends DraftProps {
  family: ParentFamily;
}

const ParentsOf = ({ family, draft, patch }: ParentsProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const labels = useLabels();
  const removed = draft.removedChildLinks.includes(family.link.id);
  const names = family.parents
    .map((parent) => labels.person(parent.personId, "short"))
    .join(" & ");
  return (
    <Morph at={kinMorph(family.familyId)} part="surface">
      <div className="flex min-w-0 items-start gap-1">
        <ul className="m-0 flex min-w-0 flex-1 list-none flex-col p-0">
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
        {editing ? (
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
        ) : (
          <FamilyLink familyId={family.familyId} />
        )}
      </div>
    </Morph>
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
    t(`domain:familyType.${union.type}`),
    marriage ? `∞ ${labels.date(marriage.dateValue, "short")}`.trim() : "",
    marriage ? labels.place(marriage.placeId, 1) : "",
  ].filter(Boolean);
  let after: ReactNode = <FamilyLink familyId={union.familyId} />;
  if (editing) {
    after = rowId ? (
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
    ) : null;
  }
  return (
    <RecordBlock>
      <Morph at={kinMorph(union.familyId)} part="surface">
        <div className="flex min-w-0 flex-col">
          <ul className="m-0 flex list-none flex-col p-0">
            {union.partnerId ? (
              <KinRow
                morphSlot={`partner:${union.familyId}`}
                personId={union.partnerId}
                removed={left}
              >
                {after}
              </KinRow>
            ) : (
              <li className="flex min-w-0 items-center gap-1">
                <span className="record-label text-muted-foreground min-w-0 flex-1">
                  {partner}
                </span>
                {after}
              </li>
            )}
          </ul>
          <p className="text-muted-foreground m-0 text-xs">
            {facts.join(", ")}
          </p>
          {union.children.length > 0 ? (
            <ul className="m-0 mt-1 flex list-none flex-col p-0 ps-4">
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
          ) : null}
          {editing && !left ? (
            <div className="flex flex-wrap ps-4">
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
                    ask({
                      familyId: union.familyId,
                      kind: "partner",
                      personId,
                    });
                  }}
                />
              )}
            </div>
          ) : null}
        </div>
      </Morph>
    </RecordBlock>
  );
};

const Siblings = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const groups = useMemo(
    () => siblingGroupsOf(snapshot, personId),
    [snapshot, personId]
  );
  if (groups.full.length === 0 && groups.half.length === 0) {
    return null;
  }
  return (
    <Group title={t("family.siblings")}>
      <ul className="m-0 flex list-none flex-col p-0">
        {groups.full.map((siblingId) => (
          <KinRow key={siblingId} morphSlot="siblings" personId={siblingId} />
        ))}
        {groups.half.map((sibling) => (
          <KinRow
            detail={t("family.halfVia", {
              name: sibling.sharedParentIds
                .map((parentId) => labels.person(parentId, "short"))
                .join(", "),
            })}
            key={sibling.personId}
            morphSlot="siblings"
            personId={sibling.personId}
          />
        ))}
      </ul>
    </Group>
  );
};

/**
 * The nearest relatives beside the person: parents, siblings, and each
 * union with its children. While editing, links are taken off here and
 * relatives are added through the person search; what adds one stands in
 * one line below, so the column keeps its shape.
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
  const unions = useMemo(
    () => unionsOf(snapshot, personId),
    [snapshot, personId]
  );
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Group title={t("family.parents")}>
        {families.length === 0 ? (
          <p className="record-label text-muted-foreground m-0">
            {t("family.noParents")}
          </p>
        ) : null}
        {families.map((family) => (
          <ParentsOf
            draft={draft}
            family={family}
            key={family.familyId}
            patch={patch}
          />
        ))}
      </Group>
      <Siblings personId={personId} />
      {unions.length > 0 ? (
        <Group title={t("family.unions")}>
          <div className="flex flex-col gap-3">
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
        </Group>
      ) : null}
      {editing ? (
        <RecordBlock>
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
        </RecordBlock>
      ) : null}
      <FamilyLinkDialog
        onClose={() => {
          setRequest(null);
        }}
        request={request}
      />
    </div>
  );
};
