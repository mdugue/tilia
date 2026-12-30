import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { addPerson, linkMedia, mediaLinks, removeMediaLink } from "@urahn/core";
import type { CropRect, MediaLink, TreeSnapshot, Tx } from "@urahn/core";
import { PlusIcon, ScanIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { useHandOver } from "../../components/hand-over";
import { namesFromText } from "../../components/person-picker/create";
import { PersonPickerDialog } from "../../components/person-picker/dialog";
import {
  GoneRow,
  RemoveButton,
  useGone,
  useRowState,
} from "../../components/record-field";
import { RecordSection, useEditing } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { change } from "../../lib/run";
import { useSnapshot } from "../../state/app";
import { useSteppedChange } from "../../state/draft-steps";
import { RecordLink, useRecordWording } from "../sources/record-link";
import { describeRecord } from "../sources/record-ref";
import {
  DEFAULT_REGION,
  fitRegion,
  REGION_FIELDS,
  regionDraftOf,
} from "./logic";
import type { RegionDraft } from "./logic";
import { RegionCropper } from "./region-cropper";

const sameDraft = (a: RegionDraft, b: RegionDraft): boolean =>
  REGION_FIELDS.every((field) => a[field].trim() === b[field].trim());

/** What the fields show once the region changed from `before` to `after`. */
const followStored = (
  text: RegionDraft,
  before: RegionDraft,
  after: RegionDraft
): RegionDraft => {
  const next = { ...after };
  for (const field of REGION_FIELDS) {
    if (text[field].trim() !== before[field].trim()) {
      next[field] = text[field];
    }
  }
  return next;
};

/** Sets or clears the region of a link; on the edit page, in its draft. */
const setRegion = async (
  linkId: string,
  cropRect: CropRect | null
): Promise<void> => {
  await change((tx) => {
    tx.update(mediaLinks, linkId, { cropRect });
  });
};

const unlink = async (
  snapshot: TreeSnapshot,
  link: MediaLink
): Promise<void> => {
  await change((tx) => {
    removeMediaLink(tx, snapshot, link);
  });
};

/** A rendition of the picture to mark regions on, and what it shows. */
interface RegionImage {
  source: string;
  alt: string;
}

interface RegionEditorProps {
  linkId: string;
  /** The region as the page holds it, draft included. */
  region: CropRect;
}

/**
 * The region typed in as percentages, for a picture that cannot be shown
 * and for regions finer than a drag allows. Typing is a step of the
 * page's draft; a field hands its numbers over when it is left, made to
 * fit the picture (`fitRegion`), and then shows them as they were taken.
 */
const RegionFields = ({ linkId, region }: RegionEditorProps) => {
  const { t } = useTranslation("media");
  const stored = useMemo(() => regionDraftOf(region), [region]);
  const [text, setText] = useState(stored);
  const type = useSteppedChange(text, setText);
  const [synced, setSynced] = useState(stored);
  if (!sameDraft(stored, synced)) {
    // The region changed in the draft (a field handed over, a step back):
    // fields show it, except one typed into since that has not been left.
    setSynced(stored);
    setText(followStored(text, synced, stored));
  }
  const handOver = useHandOver(async () => {
    const typed = REGION_FIELDS.find((field) => text[field] !== stored[field]);
    if (!typed) {
      return;
    }
    // The fields show at once what is taken, cut to fit where it had to be.
    // Where nothing could be taken they show the region again, and the
    // typing this undoes is no step of its own.
    const next = fitRegion(text, region);
    type(typed, () => regionDraftOf(next));
    if (!sameDraft(regionDraftOf(next), stored)) {
      await setRegion(linkId, next);
    }
  });
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-4 gap-2">
        {REGION_FIELDS.map((field) => (
          <Field key={field}>
            <FieldLabel>{t(`regions.${field}`)}</FieldLabel>
            <Input
              autoComplete="off"
              className="w-full tabular-nums"
              inputMode="decimal"
              onBlur={handOver}
              onValueChange={(value: string) => {
                type(field, (current) => ({ ...current, [field]: value }));
              }}
              value={text[field]}
            />
          </Field>
        ))}
      </div>
      <p className="text-muted-foreground text-xs">{t("regions.hint")}</p>
    </div>
  );
};

/**
 * Drag on the picture when there is one to show. The numbers are for a
 * picture that cannot be shown, and for regions finer than a drag allows.
 * Either way the region is part of the page's draft at once.
 */
const RegionEditor = ({
  image,
  linkId,
  region,
}: RegionEditorProps & { image: RegionImage | null }) => {
  const { t } = useTranslation("media");
  const [mode, setMode] = useState<"drag" | "type" | "failed">(
    image ? "drag" : "failed"
  );
  return (
    <>
      {image && mode === "drag" ? (
        <div className="flex flex-col gap-2">
          <RegionCropper
            alt={image.alt}
            label={t("regions.add")}
            onCommit={(next) => {
              void setRegion(linkId, next);
            }}
            onError={() => {
              setMode("failed");
            }}
            region={region}
            source={image.source}
          />
          <p className="text-muted-foreground text-xs">
            {t("regions.dragHint")}
          </p>
        </div>
      ) : (
        <RegionFields linkId={linkId} region={region} />
      )}
      <div className="flex flex-wrap items-center gap-3">
        {mode === "failed" ? null : (
          <button
            className="text-primary text-xs font-medium hover:underline"
            onClick={() => {
              setMode(mode === "drag" ? "type" : "drag");
            }}
            type="button"
          >
            {t(
              mode === "drag" ? "regions.typeValues" : "regions.markOnPicture"
            )}
          </button>
        )}
        <button
          className="text-muted-foreground text-xs font-medium hover:underline"
          onClick={() => {
            void setRegion(linkId, null);
          }}
          type="button"
        >
          {t("regions.remove")}
        </button>
      </div>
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
  const target = { id: link.targetId, kind: link.targetKind };
  const region = editing && regions ? link.cropRect : null;
  const name = describeRecord(snapshot, target, wording).label;
  return (
    <li className="flex flex-col gap-2" data-row={state}>
      <div className="flex min-h-(--urahn-control-height) items-center gap-1">
        <RecordLink className="flex-1 text-sm" target={target} />
        {editing && regions && !region ? (
          <Button
            data-variant="ghost"
            onClick={() => {
              void setRegion(link.id, DEFAULT_REGION);
            }}
          >
            <ScanIcon aria-hidden="true" />
            {t("regions.add")}
          </Button>
        ) : null}
        {editing ? (
          <RemoveButton
            label={t("links.unlinkNamed", { name })}
            onClick={() => {
              void unlink(snapshot, link);
            }}
          />
        ) : null}
      </div>
      {region ? (
        <RegionEditor image={image} linkId={link.id} region={region} />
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
          link((tx) => addPerson(tx, { names: namesFromText(name) }));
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
