import { addPerson, linkMedia, mediaLinks, removeMediaLink } from "@tilia/core";
import type { CropRect, MediaLink, Tx } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { PlusIcon, ScanIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { nameFromText } from "../../components/person-picker/create";
import { PersonPickerDialog } from "../../components/person-picker/dialog";
import { GoneRow, useGone, useRowState } from "../../components/record-field";
import { RecordSection, useEditing } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { change } from "../../lib/run";
import { useSnapshot } from "../../state/app";
import { RecordLink, useRecordWording } from "../sources/record-link";
import { describeRecord } from "../sources/record-ref";
import {
  DEFAULT_REGION,
  parseRegion,
  REGION_FIELDS,
  regionDraftOf,
} from "./logic";
import type { RegionDraft } from "./logic";
import { RegionCropper } from "./region-cropper";

const saveRegion = async (
  linkId: string,
  cropRect: CropRect | null
): Promise<void> => {
  await change((tx) => {
    tx.update(mediaLinks, linkId, { cropRect });
  });
};

const unlink = async (link: MediaLink): Promise<void> => {
  await change((tx) => {
    removeMediaLink(tx, link);
  });
};

const sameDraft = (a: RegionDraft, b: RegionDraft): boolean =>
  REGION_FIELDS.every((field) => a[field].trim() === b[field].trim());

interface RegionEditorProps {
  link: MediaLink;
  /** The stored region, or the suggested one for a link that has none yet. */
  initial: CropRect;
  onClose: () => void;
}

/** Region buttons: remove a stored region or leave, and save. */
const RegionButtons = ({
  link,
  canSave,
  onClose,
}: {
  link: MediaLink;
  canSave: boolean;
  onClose: () => void;
}) => {
  const { t } = useTranslation("media");
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {link.cropRect ? (
        <Button
          onClick={() => {
            void saveRegion(link.id, null);
            onClose();
          }}
        >
          {t("regions.remove")}
        </Button>
      ) : (
        <Button onClick={onClose}>{t("common:actions.cancel")}</Button>
      )}
      <Button data-variant="solid" disabled={!canSave} type="submit">
        {t("regions.save")}
      </Button>
    </div>
  );
};

/** A rendition of the picture to mark regions on, and what it shows. */
export interface RegionImage {
  source: string;
  alt: string;
}

interface RegionDragProps extends RegionEditorProps {
  image: RegionImage;
  /** Called when the picture cannot be shown. */
  onError: () => void;
}

/** The region marked directly on the picture. */
const RegionDrag = ({
  link,
  initial,
  image,
  onClose,
  onError,
}: RegionDragProps) => {
  const { t } = useTranslation("media");
  // `null` until the selection has been moved; a new region can be saved as offered.
  const [region, setRegion] = useState<CropRect | null>(null);
  const canSave = !link.cropRect || region !== null;
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) {
          void saveRegion(link.id, region ?? initial);
        }
      }}
    >
      <RegionCropper
        alt={image.alt}
        initial={initial}
        label={t("regions.add")}
        onCommit={setRegion}
        onError={onError}
        source={image.source}
      />
      <p className="text-muted-foreground text-xs">{t("regions.dragHint")}</p>
      <RegionButtons canSave={canSave} link={link} onClose={onClose} />
    </form>
  );
};

/** The region typed in as percentages, for a picture that cannot be shown. */
const RegionFields = ({ link, initial, onClose }: RegionEditorProps) => {
  const { t } = useTranslation("media");
  const saved = useMemo(() => regionDraftOf(initial), [initial]);
  const [draft, setDraft] = useState(saved);
  const result = parseRegion(draft);
  const invalid = new Set(result.ok ? [] : result.invalid);
  const canSave = result.ok && !(link.cropRect && sameDraft(draft, saved));

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (result.ok && canSave) {
          void saveRegion(link.id, result.rect);
        }
      }}
    >
      <div className="grid grid-cols-4 gap-2">
        {REGION_FIELDS.map((field) => (
          <Field invalid={invalid.has(field) ? true : undefined} key={field}>
            <FieldLabel>{t(`regions.${field}`)}</FieldLabel>
            <Input
              autoComplete="off"
              className="w-full tabular-nums"
              inputMode="decimal"
              onValueChange={(value: string) => {
                setDraft((current) => ({ ...current, [field]: value }));
              }}
              value={draft[field]}
            />
          </Field>
        ))}
      </div>
      <p
        className={`text-xs ${result.ok ? "text-muted-foreground" : "text-destructive"}`}
      >
        {result.ok ? t("regions.hint") : t("regions.invalid")}
      </p>
      <RegionButtons canSave={canSave} link={link} onClose={onClose} />
    </form>
  );
};

/**
 * Drag on the picture when there is one to show. The numbers are for a
 * picture that cannot be shown, and for regions finer than a drag allows.
 */
const RegionEditor = ({
  image,
  ...props
}: RegionEditorProps & { image: RegionImage | null }) => {
  const { t } = useTranslation("media");
  const [mode, setMode] = useState<"drag" | "type" | "failed">(
    image ? "drag" : "failed"
  );
  return (
    <>
      {image && mode === "drag" ? (
        <RegionDrag
          image={image}
          onError={() => {
            setMode("failed");
          }}
          {...props}
        />
      ) : (
        <RegionFields {...props} />
      )}
      {mode === "failed" ? null : (
        <button
          className="text-primary self-start text-xs font-medium hover:underline"
          onClick={() => {
            setMode(mode === "drag" ? "type" : "drag");
          }}
          type="button"
        >
          {t(mode === "drag" ? "regions.typeValues" : "regions.markOnPicture")}
        </button>
      )}
    </>
  );
};

interface LinkRowProps {
  link: MediaLink;
  /** The picture to mark regions on; `null` when it cannot be shown. */
  image: RegionImage | null;
  /** Regions only make sense on images. */
  regions: boolean;
}

const LinkRow = ({ link, image, regions }: LinkRowProps) => {
  const { t } = useTranslation("media");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const wording = useRecordWording();
  const state = useRowState(link.id);
  const [adding, setAdding] = useState(false);
  if (adding && !editing) {
    // The page keeps its rows when it leaves the edit state.
    setAdding(false);
  }
  const target = { id: link.targetId, kind: link.targetKind };
  const showEditor = editing && regions && (link.cropRect !== null || adding);
  const name = describeRecord(snapshot, target, wording).label;
  return (
    <li className="flex flex-col gap-2" data-row={state}>
      <div className="flex min-h-(--tilia-control-height) items-center gap-1">
        <RecordLink className="-ms-2 flex-1 text-sm" target={target} />
        {editing && regions && !showEditor ? (
          <Button
            data-variant="ghost"
            onClick={() => {
              setAdding(true);
            }}
          >
            <ScanIcon aria-hidden="true" />
            {t("regions.add")}
          </Button>
        ) : null}
        {editing ? (
          <Button
            aria-label={t("links.unlinkNamed", { name })}
            data-variant="ghost"
            onClick={() => {
              void unlink(link);
            }}
          >
            <XIcon aria-hidden="true" />
          </Button>
        ) : null}
      </div>
      {showEditor ? (
        <RegionEditor
          image={image}
          initial={link.cropRect ?? DEFAULT_REGION}
          key={`${link.id}:${link.updatedAt}`}
          link={link}
          onClose={() => {
            setAdding(false);
          }}
        />
      ) : null}
    </li>
  );
};

const LinkPerson = ({
  mediaId,
  linked,
}: {
  mediaId: string;
  linked: readonly string[];
}) => {
  const { t } = useTranslation("media");
  const [open, setOpen] = useState(false);
  const link = (personOf: (tx: Tx) => string) => {
    void change((tx) => {
      linkMedia(tx, mediaId, { id: personOf(tx), kind: "person" });
    });
  };
  return (
    <div>
      <Button
        className="-ms-2"
        data-variant="ghost"
        onClick={() => {
          setOpen(true);
        }}
      >
        <PlusIcon aria-hidden="true" />
        {t("links.person")}
      </Button>
      <PersonPickerDialog
        exclude={linked}
        onCreate={(name) => {
          link((tx) => addPerson(tx, { name: nameFromText(name) }));
        }}
        onOpenChange={setOpen}
        onPick={(personId) => {
          link(() => personId);
        }}
        open={open}
        title={t("links.person")}
      />
    </div>
  );
};

interface MediaLinksProps {
  mediaId: string;
  links: readonly MediaLink[];
  regions: boolean;
  /** A rendition of the picture, for marking regions by dragging. */
  image: RegionImage | null;
}

/**
 * The records a media item is attached to. Reading: the way to each of
 * them. Editing: links are taken off, a person is added through the
 * search, and on a picture each link can name the part it shows.
 */
export const MediaLinks = ({
  mediaId,
  links,
  regions,
  image,
}: MediaLinksProps) => {
  const { t } = useTranslation("media");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const wording = useRecordWording();
  const gone = useGone("mediaLinks", (row) => row.mediaId === mediaId);
  const linkedPersons = useMemo(
    () =>
      links
        .filter((link) => link.targetKind === "person")
        .map((link) => link.targetId),
    [links]
  );
  if (!editing && links.length === 0) {
    return null;
  }
  return (
    <RecordSection count={links.length || undefined} title={t("links.title")}>
      {links.length > 0 || gone.length > 0 ? (
        <ul className="m-0 flex list-none flex-col p-0">
          {links.map((link) => (
            <LinkRow
              image={image}
              key={link.id}
              link={link}
              regions={regions}
            />
          ))}
          {gone.map(({ row, restore }) => (
            <GoneRow key={row.id} restore={restore}>
              {
                describeRecord(
                  snapshot,
                  { id: row.targetId, kind: row.targetKind },
                  wording
                ).label
              }
            </GoneRow>
          ))}
        </ul>
      ) : null}
      {editing ? <LinkPerson linked={linkedPersons} mediaId={mediaId} /> : null}
    </RecordSection>
  );
};
