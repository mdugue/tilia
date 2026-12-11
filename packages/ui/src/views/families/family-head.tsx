import { Button } from "@ui-sdk/react/button";
import {
  familyChildren,
  familyPartners,
  families,
  birthOrderKey,
  relationIn,
} from "@urahn/core";
import type { FamilyChild, FamilyPartner } from "@urahn/core";
import { ArrowUpDownIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { FamilyLinkDialog } from "../../components/editors/family-link-dialog";
import {
  orderChildren,
  swapPartners,
} from "../../components/editors/family-plan";
import type { LinkRequest } from "../../components/editors/family-plan";
import { RelationSelect } from "../../components/editors/relation-select";
import { Morph, MorphLink } from "../../components/morph";
import type { MorphAt } from "../../components/morph";
import { PersonAvatar } from "../../components/person-avatar";
import { PlaceLine } from "../../components/place-link";
import {
  Add,
  ChoiceValue,
  Fact,
  Facts,
  RemoveButton,
  RestoreButton,
  useGone,
  useRowState,
  Value,
} from "../../components/record-field";
import type { Gone } from "../../components/record-field";
import {
  RecordBlock,
  RecordSection,
  useEditing,
} from "../../components/record-page";
import { SortableHandle, SortableList } from "../../components/sortable-list";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { change } from "../../lib/run";
import { useSnapshot, useStoredSnapshot } from "../../state/app";
import { kinListClass, KinRow } from "../person/record/kin";
import { useFamilyTypeOptions } from "./new-family-dialog";
import type { FamilyStory } from "./story";

const SLOTS = [1, 2] as const;
type Slot = (typeof SLOTS)[number];

const slotOf = (partner: Pick<FamilyPartner, "slot">): Slot =>
  partner.slot === 1 ? 1 : 2;

const FACE = "size-24 max-md:size-16";
/** The place a partner's profile opens from: their name in the head. */
const PARTNER_SLOT = "family-partner";
/** Below the names from md up: two faces, their overlap and the gap. */
const UNDER_NAMES = "md:ps-[11.75rem]";

const Faces = ({ story }: { story: FamilyStory }) => (
  <div className="flex shrink-0 -space-x-7 max-md:-space-x-5">
    {story.partnerIds.map((personId, slot) =>
      personId ? (
        <PersonAvatar
          className="ring-background ring-4 max-md:size-16 max-md:text-xl"
          key={personId}
          morph={{ slot: PARTNER_SLOT }}
          personId={personId}
          size="xl"
        />
      ) : (
        <span
          aria-hidden="true"
          className={`${FACE} bg-muted text-muted-foreground ring-background font-display inline-flex items-center justify-center rounded-full text-3xl ring-4 max-md:text-xl`}
          // oxlint-disable-next-line react/no-array-index-key -- the two partner slots are positional
          key={slot}
        >
          ?
        </span>
      )
    )}
  </div>
);

interface PartnerLineProps {
  slot: Slot;
  partner: FamilyPartner | undefined;
  /** The partner the open draft took out of this place. */
  gone: Gone<FamilyPartner> | undefined;
}

/** One of the two names the family is known by. */
const PartnerLine = ({ slot, partner, gone }: PartnerLineProps) => {
  const { t } = useTranslation("families");
  const editing = useEditing();
  const labels = useLabels();
  const state = useRowState(partner?.id ?? "");
  const shown = partner ?? gone?.row;
  const name = shown ? labels.person(shown.personId) : t("unknownPartner");
  let after = null;
  if (editing && partner) {
    after = (
      <RemoveButton
        label={t("detail.removeChild.label", { name })}
        onClick={() => {
          void change((tx) => {
            tx.remove(familyPartners, partner.id);
          });
        }}
      />
    );
  } else if (editing && gone) {
    after = (
      <RestoreButton
        label={t("persons:edit.family.restore", { name })}
        onClick={() => {
          gone.restore();
        }}
      />
    );
  }
  return (
    <span
      className="flex min-w-0 items-start gap-1"
      data-row={gone && !partner ? "gone" : state}
    >
      <Value look="title">
        <span className="flex min-w-0 items-baseline gap-2">
          {slot === 2 ? (
            <span aria-hidden="true" className="text-muted-foreground">
              ∞
            </span>
          ) : null}
          {partner ? (
            <MorphLink
              className="text-foreground block min-w-0 text-balance no-underline hover:underline"
              id={partner.personId}
              section="persons"
              slot={PARTNER_SLOT}
            >
              <Morph
                at={{
                  id: partner.personId,
                  section: "persons",
                  slot: PARTNER_SLOT,
                }}
                part="same-title"
              >
                <span className="block">{name}</span>
              </Morph>
            </MorphLink>
          ) : (
            <span
              className={`text-muted-foreground min-w-0 ${gone ? "line-through" : ""}`}
            >
              {name}
            </span>
          )}
        </span>
      </Value>
      {after ? <span className="flex shrink-0 pt-1">{after}</span> : null}
    </span>
  );
};

interface HeadProps {
  familyId: string;
  story: FamilyStory;
}

interface CoupleProps extends HeadProps {
  ask: (request: LinkRequest) => void;
}

/** Both faces and both names: the couple is what the page is known by. */
const Couple = ({ familyId, story, ask }: CoupleProps) => {
  const { t } = useTranslation("families");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const stored = useStoredSnapshot();
  const labels = useLabels();
  const types = useFamilyTypeOptions();
  const partners = snapshot.partnersByFamily.get(familyId) ?? [];
  const gone = useGone("familyPartners", (row) => row.familyId === familyId);
  const type = snapshot.families.get(familyId)?.type ?? "unknown";
  const { marriage } = story;
  const hero: MorphAt = { hero: true, id: familyId, section: "families" };
  const facts = [
    type === "unknown" ? null : t(`domain:familyType.${type}`),
    labels.date(marriage?.dateValue),
    { levels: 2, placeId: marriage?.placeId },
  ];
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {/* A phone gives both names the whole line, the faces stand above. */}
      <div className="flex min-w-0 items-start gap-6 max-md:flex-col max-md:gap-4">
        <Morph at={hero} part="figure">
          <Faces story={story} />
        </Morph>
        <Morph at={hero} part="title">
          <div className="flex min-w-0 flex-1 flex-col max-md:self-stretch">
            {SLOTS.map((slot) => (
              <PartnerLine
                gone={gone.find((entry) => slotOf(entry.row) === slot)}
                key={slot}
                partner={partners.find((entry) => slotOf(entry) === slot)}
                slot={slot}
              />
            ))}
          </div>
        </Morph>
      </div>
      <div className={`flex min-w-0 flex-col gap-2 ${UNDER_NAMES}`}>
        {editing ? (
          <>
            <Facts>
              <Fact label={t("register.type")}>
                <ChoiceValue
                  label={t("detail.type")}
                  onChange={(next) => {
                    void change((tx) => {
                      tx.update(families, familyId, { type: next });
                    });
                  }}
                  options={types}
                  saved={stored.families.get(familyId)?.type}
                  value={type}
                />
              </Fact>
            </Facts>
            {partners.length < SLOTS.length ? (
              <Add
                label={t("link.title.partner")}
                onAdd={() => {
                  ask({ familyId, kind: "family-partner" });
                }}
              />
            ) : null}
            {partners.length > 0 && gone.length === 0 ? (
              <div>
                <Button
                  className="-ms-2"
                  data-variant="ghost"
                  onClick={() => {
                    void change((tx) => {
                      swapPartners(tx, snapshot, familyId);
                    });
                  }}
                >
                  <ArrowUpDownIcon aria-hidden="true" />
                  {t("detail.swapPartners")}
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-muted-foreground m-0 text-sm">
            <PlaceLine parts={facts} slot="family-head" />
          </p>
        )}
      </div>
    </div>
  );
};

interface ChildRowProps {
  child: FamilyChild;
  partners: readonly FamilyPartner[];
  /** The child's place is not set by its birth, so a hand may move it. */
  movable: boolean;
}

const ChildRow = ({ child, partners, movable }: ChildRowProps) => {
  const { t } = useTranslation("families");
  const editing = useEditing();
  const labels = useLabels();
  const state = useRowState(child.id);
  const name = labels.person(child.childId);
  const special = [
    ...new Set(
      partners
        .map((partner) => relationIn(child, slotOf(partner)))
        .filter((relation) => relation !== "biological")
    ),
  ].map((relation) => t(`domain:parentRelation.${relation}`));
  const relations =
    editing && partners.length > 0 ? (
      <span className="flex flex-wrap items-center gap-x-3">
        {partners.map((partner) => (
          <span className="flex items-center gap-1" key={partner.id}>
            {labels.person(partner.personId, "short")}
            <RelationSelect
              label={t("detail.relationTo", {
                child: name,
                parent: labels.person(partner.personId),
              })}
              onChange={(relation) => {
                void change((tx) => {
                  tx.update(
                    familyChildren,
                    child.id,
                    slotOf(partner) === 1
                      ? { relationToPartner1: relation }
                      : { relationToPartner2: relation }
                  );
                });
              }}
              value={relationIn(child, slotOf(partner))}
            />
          </span>
        ))}
      </span>
    ) : null;
  return (
    <KinRow
      below={relations}
      detail={editing || special.length === 0 ? undefined : special.join(", ")}
      morphSlot="family-children"
      personId={child.childId}
      end={
        editing ? (
          <RemoveButton
            label={t("detail.removeChild.label", { name })}
            onClick={() => {
              void change((tx) => {
                tx.remove(familyChildren, child.id);
                tx.removeLinksTo("family_child", child.id);
              });
            }}
          />
        ) : undefined
      }
      handle={
        editing && movable ? (
          <SortableHandle label={t("detail.move", { name })} value={child.id} />
        ) : undefined
      }
      sortKey={child.id}
      state={state}
    />
  );
};

/**
 * The children of the family, in their order. Reading: two side by side
 * where there is room. Editing: one per line, with what moves and removes
 * them and how each is related to the parents.
 */
export const FamilyChildren = ({ familyId }: { familyId: string }) => {
  const [request, setRequest] = useState<LinkRequest | null>(null);
  const { t } = useTranslation("families");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const labels = useLabels();
  const stored = snapshot.childrenByFamily.get(familyId);
  const children = stored ?? [];
  const partners = snapshot.partnersByFamily.get(familyId) ?? [];
  const gone = useGone("familyChildren", (row) => row.familyId === familyId);
  const byId = new Map(children.map((child) => [child.id, child]));
  const childIds = useMemo(
    () => (stored ?? []).map((child) => child.id),
    [stored]
  );
  // Children stand in the order of their births (D-108): only those whose
  // birth does not decide their place can be moved, the undated ones and
  // those born the same day.
  const keys = new Map(
    children.map((child) => [child.id, birthOrderKey(snapshot, child.childId)])
  );
  const movable = (id: string): boolean => {
    const key = keys.get(id) ?? null;
    return (
      key === null ||
      children.some((other) => other.id !== id && keys.get(other.id) === key)
    );
  };
  const reorder = (next: readonly string[]) => {
    const changes = orderChildren(children, next);
    if (changes.length > 0) {
      void change((tx) => {
        for (const step of changes) {
          tx.update(familyChildren, step.id, { sortOrder: step.sortOrder });
        }
      });
    }
  };
  const isEmpty = children.length === 0 && gone.length === 0;
  if (isEmpty && !editing) {
    return null;
  }
  return (
    <RecordSection
      count={children.length || undefined}
      title={t("detail.children")}
    >
      {isEmpty ? null : (
        <SortableList
          after={gone.map(({ row, restore }) => (
            <KinRow
              key={row.id}
              morphSlot="family-children"
              personId={row.childId}
              removed
            >
              <RestoreButton
                label={t("persons:edit.family.restore", {
                  name: labels.person(row.childId),
                })}
                onClick={restore}
              />
            </KinRow>
          ))}
          className={kinListClass(editing)}
          itemLabel={(id) => labels.person(byId.get(id)?.childId ?? "")}
          onOrderChange={reorder}
          order={childIds}
        >
          {(order) =>
            order.map((id) => {
              const child = byId.get(id);
              return child ? (
                <ChildRow
                  child={child}
                  key={id}
                  movable={movable(id)}
                  partners={partners}
                />
              ) : null;
            })
          }
        </SortableList>
      )}
      {editing ? (
        <Add
          label={t("detail.addChild")}
          onAdd={() => {
            setRequest({ familyId, kind: "family-child" });
          }}
        />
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

/**
 * What a family is known by: the couple.
 * While editing, people are taken out of their places here and others are
 * found or created through the person search.
 */
export const FamilyHead = ({ familyId, story }: HeadProps) => {
  const [request, setRequest] = useState<LinkRequest | null>(null);
  return (
    <RecordBlock>
      <div className="pb-4">
        <Couple ask={setRequest} familyId={familyId} story={story} />
        <FamilyLinkDialog
          onClose={() => {
            setRequest(null);
          }}
          request={request}
        />
      </div>
    </RecordBlock>
  );
};
