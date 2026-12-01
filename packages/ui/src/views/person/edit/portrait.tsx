import { CameraIcon } from "lucide-react";

import { PersonAvatar } from "../../../components/person-avatar";
import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import { MEDIA_SECTION_ID } from "./media-section";

interface PortraitButtonProps {
  personId: string;
  /** The portrait chosen in the draft, which may not be saved yet. */
  portraitId: string | null;
}

/**
 * The portrait as it will look after saving. It leads to the media section,
 * where a picture is added or chosen as the portrait.
 */
export const PortraitButton = ({
  personId,
  portraitId,
}: PortraitButtonProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const stored = snapshot.persons.get(personId)?.primaryMediaId ?? null;
  const staged =
    portraitId && portraitId !== stored
      ? snapshot.media.get(portraitId)?.thumbnailDataUrl
      : null;
  return (
    <button
      aria-label={t("edit.portrait.change")}
      className="group relative size-14 shrink-0 rounded-full"
      onClick={() => {
        const section = document.querySelector(`#${MEDIA_SECTION_ID}`);
        section?.scrollIntoView({ behavior: "smooth", block: "center" });
        section?.querySelector("button")?.focus({ preventScroll: true });
      }}
      type="button"
    >
      {staged ? (
        <img
          alt=""
          className="size-14 rounded-full object-cover"
          draggable={false}
          src={staged}
        />
      ) : (
        <PersonAvatar morph={{ hero: true }} personId={personId} size="lg" />
      )}
      <span className="bg-elevated border-border text-muted-foreground group-hover:text-foreground absolute -end-1 -bottom-1 flex size-6 items-center justify-center rounded-full border">
        <CameraIcon aria-hidden="true" className="size-3.5" />
      </span>
    </button>
  );
};
