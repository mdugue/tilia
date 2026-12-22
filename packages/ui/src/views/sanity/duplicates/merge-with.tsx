import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { canMergeRecords } from "@urahn/core";
import type { MergeKind, TreeSnapshot } from "@urahn/core";
import { useMemo, useState } from "react";

import { PersonPickerDialog } from "../../../components/person-picker/dialog";
import {
  PlacePicker,
  RepositoryPicker,
  SourcePicker,
} from "../../../components/pickers";
import { useLocale, useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import { comparisonOf } from "../compare";
import { openMergeDialog } from "../merge-dialog";
import { RecordComparison } from "./comparison";
import { closeMergeWith, useMergeWith } from "./open";
import type { MergeWith } from "./open";
import { nameOfRecord } from "./words";

const PICKERS = {
  place: PlacePicker,
  repository: RepositoryPicker,
  source: SourcePicker,
};

const recordsOf = (
  snapshot: TreeSnapshot,
  kind: MergeKind
): Iterable<string> => {
  if (kind === "place") {
    return snapshot.places.keys();
  }
  return kind === "source"
    ? snapshot.sources.keys()
    : snapshot.repositories.keys();
};

interface BodyProps extends MergeWith {
  kind: MergeKind;
}

/** Finding the other record and comparing the two, in one place. */
const Body = ({ kind, id, otherId, keeps, onMerged }: BodyProps) => {
  const { t } = useTranslation("duplicates");
  const snapshot = useSnapshot();
  const [chosen, setChosen] = useState<string | null>(otherId ?? null);
  // The record itself, and a place that lies in it or around it.
  const excluded = useMemo(
    () =>
      [...recordsOf(snapshot, kind)].filter(
        (other) => !canMergeRecords(snapshot, kind, [id, other])
      ),
    [snapshot, kind, id]
  );
  const Picker = kind === "citation" ? null : PICKERS[kind];
  return (
    <div className="flex flex-col gap-4">
      <div>
        <DialogTitle>
          {t("with.title", { name: nameOfRecord(snapshot, kind, id) })}
        </DialogTitle>
        <DialogDescription>
          {t(otherId ? "with.known" : "with.description")}
        </DialogDescription>
      </div>
      {Picker && !otherId ? (
        <Picker
          canCreate={false}
          exclude={excluded}
          label={t(`with.record.${kind}`)}
          onChange={setChosen}
          value={chosen}
        />
      ) : null}
      {chosen ? (
        <RecordComparison
          ids={[id, chosen]}
          inDialog
          keepId={keeps ? id : undefined}
          key={chosen}
          kind={kind}
          onMerged={(keepId) => {
            onMerged?.(keepId);
            closeMergeWith();
          }}
        />
      ) : (
        <div className="flex justify-end" data-slot="form-actions">
          <DialogClose>{t("common:actions.cancel")}</DialogClose>
        </div>
      )}
    </div>
  );
};

const onOpenChange = (next: boolean) => {
  if (!next) {
    closeMergeWith();
  }
};

/** "Zusammenführen mit …" for every kind. Mounted once in the shell. */
export const MergeWithDialogs = () => {
  const { t } = useTranslation("duplicates");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const { open, opened } = useMergeWith();
  const isPerson = opened?.kind === "person";
  const personId = isPerson ? opened.id : "";
  const exclude = useMemo(() => [personId], [personId]);
  return (
    <>
      <PersonPickerDialog
        exclude={exclude}
        onOpenChange={onOpenChange}
        onPick={(otherId) => {
          openMergeDialog(
            comparisonOf(
              snapshot,
              personId,
              otherId,
              locale,
              t("common:unnamedPerson")
            )
          );
        }}
        open={open && isPerson}
        title={t("with.person")}
      />
      <Dialog onOpenChange={onOpenChange} open={open && !isPerson}>
        <DialogBackdrop />
        <DialogContent data-size="wide">
          {opened && opened.kind !== "person" ? (
            <Body {...opened} key={opened.opening} kind={opened.kind} />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
};
