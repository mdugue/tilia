import { familyChildren, familyPartners, families } from "@tilia/core";
import type { FamilyChild, FamilyPartner, ParentRelation } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { useState } from "react";

import { FamilyLinkDialog } from "../../components/editors/family-link-dialog";
import {
  reorderChildren,
  swapPartners,
} from "../../components/editors/family-plan";
import type { LinkRequest } from "../../components/editors/family-plan";
import { RelationSelect } from "../../components/editors/relation-select";
import { Morph, MorphLink } from "../../components/morph";
import type { MorphAt } from "../../components/morph";
import { PersonAvatar } from "../../components/person-avatar";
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
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { change } from "../../lib/run";
import { useSnapshot, useStoredSnapshot } from "../../state/app";
import { KinRow } from "../person/record/kin";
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
    t(`domain:familyType.${type}`),
    labels.date(marriage?.dateValue),
    labels.place(marriage?.placeId, 2),
  ].filter(Boolean);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 items-start gap-6 max-md:gap-4">
        <Morph at={hero} part="figure">
          <Faces story={story} />
        </Morph>
        <Morph at={hero} part="title">
          <div className="flex min-w-0 flex-1 flex-col">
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
            {facts.join(", ")}
          </p>
        )}
      </div>
    </div>
  );
};

interface ChildRowProps {
  child: FamilyChild;
  partners: readonly FamilyPartner[];
  onMove: ((direction: -1 | 1) => void) | null;
  isFirst: boolean;
  isLast: boolean;
}

const relationOf = (child: FamilyChild, slot: Slot): ParentRelation =>
  slot === 1 ? child.relationToPartner1 : child.relationToPartner2;

const ChildRow = ({
  child,
  partners,
  onMove,
  isFirst,
  isLast,
}: ChildRowProps) => {
  const { t } = useTranslation("families");
  const editing = useEditing();
  const labels = useLabels();
  const state = useRowState(child.id);
  const name = labels.person(child.childId);
  const special = [
    ...new Set(
      partners
        .map((partner) => relationOf(child, slotOf(partner)))
        .filter((relation) => relation !== "biological")
    ),
  ].map((relation) => t(`domain:parentRelation.${relation}`));
  const relations =
    editing && partners.length > 0 ? (
      <span className="text-muted-foreground flex flex-wrap items-center gap-x-3 ps-9 pb-1 text-xs">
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
              value={relationOf(child, slotOf(partner))}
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
      state={state}
    >
      {editing && onMove ? (
        <>
          <Button
            aria-label={t("detail.moveUp", { name })}
            className="shrink-0"
            data-variant="ghost"
            disabled={isFirst}
            onClick={() => {
              onMove(-1);
            }}
          >
            <ArrowUpIcon aria-hidden="true" />
          </Button>
          <Button
            aria-label={t("detail.moveDown", { name })}
            className="shrink-0"
            data-variant="ghost"
            disabled={isLast}
            onClick={() => {
              onMove(1);
            }}
          >
            <ArrowDownIcon aria-hidden="true" />
          </Button>
          <RemoveButton
            label={t("detail.removeChild.label", { name })}
            onClick={() => {
              void change((tx) => {
                tx.remove(familyChildren, child.id);
              });
            }}
          />
        </>
      ) : null}
    </KinRow>
  );
};

/** The children in the order the family keeps them. */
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
  const children = snapshot.childrenByFamily.get(familyId) ?? [];
  const partners = snapshot.partnersByFamily.get(familyId) ?? [];
  const gone = useGone("familyChildren", (row) => row.familyId === familyId);
  const move = (childId: string, direction: -1 | 1) => {
    const changes = reorderChildren(children, childId, direction);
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
        <ol
          className={`m-0 grid min-w-0 list-none gap-x-6 p-0 ${editing ? "" : "@2xl:grid-cols-2"}`}
        >
          {children.map((child, index) => (
            <ChildRow
              child={child}
              isFirst={index === 0}
              isLast={index === children.length - 1}
              key={child.id}
              onMove={(direction) => {
                move(child.childId, direction);
              }}
              partners={partners}
            />
          ))}
          {gone.map(({ row, restore }) => (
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
        </ol>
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
