import { ArrowLeftRightIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { IconButton } from "../../components/icon-button";
import { PersonAvatar } from "../../components/person-avatar";
import { PersonPickerDialog } from "../../components/person-picker/dialog";
import { PersonDates } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useIsMobile } from "../../lib/use-media-query";

interface SlotProps {
  label: string;
  personId: string | null;
  /** The person on the other side, who cannot be chosen here as well. */
  other: string | null;
  onPick: (personId: string) => void;
}

/** One of the two persons, large; choosing another one starts here. */
const Slot = ({ label, personId, other, onPick }: SlotProps) => {
  const { t } = useTranslation("kinship");
  const labels = useLabels();
  const narrow = useIsMobile();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-w-0 flex-col items-center">
      <button
        aria-haspopup="dialog"
        className="hover:bg-control flex w-full max-w-64 min-w-0 flex-col items-center gap-2 rounded-2xl px-2 py-3 text-center transition-[background-color,scale] active:scale-[0.98]"
        onClick={() => {
          setOpen(true);
        }}
        type="button"
      >
        <span className="sr-only">{label}</span>
        {personId ? (
          <>
            <PersonAvatar
              className="max-md:size-16 max-md:text-xl"
              personId={personId}
              size="xl"
            />
            <span className="font-display line-clamp-2 text-lg leading-tight font-semibold tracking-tight text-balance max-md:text-base">
              {labels.person(personId, narrow ? "short" : undefined)}
            </span>
            <PersonDates personId={personId} />
          </>
        ) : (
          <>
            <span className="border-muted-foreground/40 text-muted-foreground flex size-24 items-center justify-center rounded-full border border-dashed max-md:size-16">
              <PlusIcon aria-hidden="true" className="size-6" />
            </span>
            <span className="text-muted-foreground text-base font-medium max-md:text-sm">
              {t("choose")}
            </span>
          </>
        )}
      </button>
      <PersonPickerDialog
        exclude={other ? [other] : undefined}
        onOpenChange={setOpen}
        onPick={onPick}
        open={open}
        title={label}
      />
    </div>
  );
};

export interface StageProps {
  fromId: string | null;
  toId: string | null;
  /** What B is to A; empty while the two are not (yet) related. */
  term: string | null;
  update: (fromId: string | null, toId: string | null) => void;
}

/**
 * A and B facing each other, what B is to A between them. The two persons
 * are where another one is chosen, so the page needs no form above it.
 */
export const Stage = ({ fromId, toId, term, update }: StageProps) => {
  const { t } = useTranslation("kinship");
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2 md:gap-6">
      <Slot
        label={t("personA")}
        onPick={(personId) => {
          update(personId, toId);
        }}
        other={toId}
        personId={fromId}
      />
      {/* Level with the two portraits, whatever the names below them. */}
      <div className="flex flex-col items-center gap-3 pt-[2.875rem] max-md:pt-8">
        {fromId && toId ? (
          <>
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="bg-muted-foreground/35 h-px w-4 md:w-10"
              />
              {term ? (
                <span className="font-display bg-accent-soft text-accent max-w-28 rounded-full px-3 py-1 text-center text-sm leading-tight font-semibold text-balance md:max-w-64 md:px-4 md:text-xl">
                  {term}
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="border-muted-foreground/40 size-2 rounded-full border"
                />
              )}
              <span
                aria-hidden="true"
                className="bg-muted-foreground/35 h-px w-4 md:w-10"
              />
            </span>
            <IconButton
              label={t("swap")}
              onClick={() => {
                update(toId, fromId);
              }}
            >
              <ArrowLeftRightIcon aria-hidden="true" />
            </IconButton>
          </>
        ) : null}
      </div>
      <Slot
        label={t("personB")}
        onPick={(personId) => {
          update(fromId, personId);
        }}
        other={fromId}
        personId={toId}
      />
    </div>
  );
};
