import { Button } from "@ui-sdk/react/button";
import { ChevronRightIcon, UserRoundSearchIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";
import type { CSSProperties } from "react";

import { ActionLabel } from "../../components/page";
import { PersonPickerDialog } from "../../components/person-picker/dialog";
import { useTranslation } from "../../i18n";
import { CommandButton } from "../../keys/command-button";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import type { FoundPlace } from "./find";

/** Whom the search led to, and at which of their places the view is. */
export interface Found {
  personId: string;
  /** Counts on past the last place, which leads back to the first. */
  at: number;
}

/**
 * Finds a person on the poster: Cmd/Ctrl+F or a press opens the person
 * search among those who stand on it. The browser's own find has nothing
 * to look in, since the names are painted.
 */
export const FindPerson = ({
  named,
  onFind,
  shown,
}: {
  /** Everyone whose name stands on the poster now. */
  named: ReadonlySet<string>;
  onFind: (personId: string) => void;
  /** Not while the back of a folded plan is looked at. */
  shown: boolean;
}) => {
  const { t } = useTranslation("poster");
  const snapshot = useSnapshot();
  const [open, setOpen] = useState(false);
  const missing = useMemo(
    () =>
      open ? [...snapshot.persons.keys()].filter((id) => !named.has(id)) : [],
    [open, snapshot, named]
  );
  if (!shown) {
    return null;
  }
  const nobody = named.size === 0;
  return (
    <>
      <CommandButton
        aria-haspopup="dialog"
        command="list.find"
        data-variant="ghost"
        disabled={nobody}
        label={t("find.action")}
        run={() => {
          setOpen(true);
        }}
        when={() => !nobody}
      >
        <UserRoundSearchIcon aria-hidden="true" />
        <ActionLabel>{t("find.action")}</ActionLabel>
      </CommandButton>
      <PersonPickerDialog
        description={t("find.among")}
        exclude={missing}
        onOpenChange={setOpen}
        onPick={onFind}
        open={open}
        title={t("find.action")}
      />
    </>
  );
};

/** Takes a mark off the poster; on a phone only its icon shows. */
export const ClearMark = ({ onClear }: { onClear: () => void }) => {
  const { t } = useTranslation("poster");
  return (
    <Button data-variant="ghost" onClick={onClear}>
      <XIcon aria-hidden="true" />
      <span className="max-md:sr-only">{t("mark.clear")}</span>
    </Button>
  );
};

/** Said over the poster: who is framed, and the way to their next place. */
export const FoundNotice = ({
  found,
  places,
  onNext,
  onClear,
  shown,
}: {
  found: Found | null;
  /** At how many places they stand. */
  places: number;
  onNext: () => void;
  onClear: () => void;
  /** Not while the back of a folded plan is looked at. */
  shown: boolean;
}) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  if (!(shown && found) || places === 0) {
    return null;
  }
  const name = labels.person(found.personId);
  return (
    <output data-slot="poster-notice">
      {places === 1
        ? name
        : t("find.place", {
            name,
            position: (found.at % places) + 1,
            total: places,
          })}
      {places === 1 ? null : (
        <Button data-variant="ghost" onClick={onNext}>
          {t("find.next")}
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      )}
      <ClearMark onClear={onClear} />
    </output>
  );
};

/** The frame around the person found, in the sheet's millimetres. */
export const FoundFrame = ({
  place: { outline },
  colour,
}: {
  place: FoundPlace;
  /** The paper's: it keeps the frame apart from what it lies on. */
  colour: string;
}) => {
  const { d, matrix } = outline;
  // The frame is as wide on screen at every zoom and scale of the drawing.
  const style: CSSProperties & Record<"--drawn-at", number> = {
    "--drawn-at": Math.hypot(matrix[0], matrix[1]) || 1,
  };
  return (
    <g
      data-slot="poster-found"
      style={style}
      transform={`matrix(${matrix.join(" ")})`}
    >
      <path d={d} stroke={colour} />
      <path d={d} />
    </g>
  );
};
