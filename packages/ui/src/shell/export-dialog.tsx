import { Button } from "@ui-sdk/react/button";
import { Collapsible, CollapsiblePanel } from "@ui-sdk/react/collapsible";
import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio";
import type { GedcomExport } from "@urahn/core";
import { useId, useState } from "react";

import { Option } from "../components/option";
import { useTranslation } from "../i18n";
import { run } from "../lib/run";
import {
  exportFileName,
  exportProject,
  fileWithoutLiving,
  projectName,
  useApp,
} from "../state/app";
import type { ExportKind } from "../state/app";
import { sidebarDrawer } from "./sidebar-layout";

const exportDialog = createDialogController();

/** Opens the dialog that hands the project to someone else. */
export const openExport = (): void => {
  // Whatever opens it from the sheet on a phone leaves the sheet behind.
  sidebarDrawer.close();
  void exportDialog.open();
};

/** What the file is for; the format follows from it. */
type Purpose = "other" | "urahn";

interface Choices {
  purpose: Purpose;
  withMedia: boolean;
  excludeLiving: boolean;
  legacy: boolean;
}

const INITIAL: Choices = {
  excludeLiving: false,
  legacy: false,
  purpose: "other",
  withMedia: false,
};

/** GEDCOM 5.5.1 has no container for media, so it wins over `withMedia`. */
const exportKindOf = ({ purpose, withMedia, legacy }: Choices): ExportKind => {
  if (purpose === "urahn") {
    return "urahn";
  }
  if (legacy) {
    return "gedcom-5.5.1";
  }
  return withMedia ? "gedzip" : "gedcom-7.0";
};

/** So many titles are named; more would only push the buttons away. */
const NAMED_TITLES = 5;

/** The titles that still name somebody left out, before the file is saved. */
const TellingTitles = ({ titles }: { titles: readonly string[] }) => {
  const { t } = useTranslation("transfer");
  const more = titles.length - NAMED_TITLES;
  return (
    <Collapsible open={titles.length > 0}>
      <CollapsiblePanel>
        <div
          className="bg-muted flex flex-col gap-1 rounded-lg p-3 text-sm"
          role="alert"
        >
          <p className="m-0 text-pretty">
            {t("export.telling", { count: titles.length })}
          </p>
          <ul className="m-0 list-disc ps-5">
            {titles.slice(0, NAMED_TITLES).map((title) => (
              <li className="break-words" key={title}>
                {title}
              </li>
            ))}
            {more > 0 ? (
              <li>{t("export.tellingMore", { count: more })}</li>
            ) : null}
          </ul>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
};

const PurposeOption = ({
  value,
  title,
  description,
}: {
  value: Purpose;
  title: string;
  description: string;
}) => {
  const id = useId();
  return (
    <label
      className="border-border has-data-[checked]:border-accent has-data-[checked]:bg-accent-soft flex items-start gap-3 rounded-lg border p-3"
      htmlFor={id}
    >
      <Radio
        aria-describedby={`${id}-hint`}
        className="mt-0.5"
        id={id}
        value={value}
      >
        <RadioIndicator />
      </Radio>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-medium">{title}</span>
        <span
          className="text-muted-foreground text-xs text-pretty"
          id={`${id}-hint`}
        >
          {description}
        </span>
      </span>
    </label>
  );
};

/**
 * A project file made here is passed on: it leaves out what was deleted and
 * the change history, so it is no backup (the backup card saves those).
 */
const saveExport = async (
  choices: Choices,
  written?: GedcomExport
): Promise<boolean> => {
  const kind = exportKindOf(choices);
  const saved = await run(
    async () =>
      await exportProject(
        kind,
        kind === "urahn"
          ? { forSharing: true }
          : { excludeLiving: choices.excludeLiving, written }
      )
  );
  return saved === true;
};

/**
 * Hands the project to someone else. Asks what the file is for and works
 * out the format from that; the file name shows what will be saved.
 */
export const ExportDialog = () => {
  const { t } = useTranslation("transfer");
  const name = useApp(projectName);
  const [choices, setChoices] = useState(INITIAL);
  const [telling, setTelling] = useState<readonly string[]>([]);
  const forUrahn = choices.purpose === "urahn";
  const set = (patch: Partial<Choices>) => {
    setChoices((current) => ({ ...current, ...patch }));
    setTelling([]);
  };
  const save = async () => {
    const kind = exportKindOf(choices);
    const written =
      choices.excludeLiving && kind !== "urahn"
        ? fileWithoutLiving(kind)
        : undefined;
    if (written && written.tellingTitles.length > 0 && telling.length === 0) {
      setTelling(written.tellingTitles);
      return;
    }
    if (await saveExport(choices, written)) {
      setTelling([]);
      exportDialog.close();
    }
  };
  return (
    <Dialog controller={exportDialog}>
      <DialogBackdrop />
      <DialogContent>
        <div className="flex flex-col gap-4">
          <div>
            <DialogTitle>{t("export.title")}</DialogTitle>
            <DialogDescription id="export-question">
              {t("export.question")}
            </DialogDescription>
          </div>
          <RadioGroup
            aria-labelledby="export-question"
            className="flex flex-col gap-3"
            onValueChange={(next: string | null) => {
              set({ purpose: next === "urahn" ? "urahn" : "other" });
            }}
            value={choices.purpose}
          >
            <PurposeOption
              description={t("export.other.description")}
              title={t("export.other.title")}
              value="other"
            />
            <fieldset
              className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0 ps-9"
              disabled={forUrahn}
            >
              <Option
                checked={choices.withMedia && !choices.legacy && !forUrahn}
                disabled={forUrahn || choices.legacy}
                hint={t("export.withMediaHint")}
                onChange={(withMedia) => {
                  set({ withMedia });
                }}
              >
                {t("export.withMedia")}
              </Option>
              <Option
                // A project file holds everyone: an option that does not
                // apply must not look as if it did.
                checked={choices.excludeLiving && !forUrahn}
                disabled={forUrahn}
                onChange={(excludeLiving) => {
                  set({ excludeLiving });
                }}
              >
                {t("export.excludeLiving")}
              </Option>
              <Option
                checked={choices.legacy && !forUrahn}
                disabled={forUrahn}
                hint={t("export.legacyHint")}
                onChange={(legacy) => {
                  set({ legacy });
                }}
              >
                {t("export.legacy")}
              </Option>
            </fieldset>
            <PurposeOption
              description={t("export.urahn.description")}
              title={t("export.urahn.title")}
              value="urahn"
            />
          </RadioGroup>
          <TellingTitles titles={telling} />
          <output className="text-muted-foreground truncate text-xs">
            {exportFileName(name, exportKindOf(choices))}
          </output>
          <div className="flex justify-end gap-2" data-slot="form-actions">
            <DialogClose>{t("common:actions.cancel")}</DialogClose>
            <Button data-variant="solid" onClick={save}>
              {t(telling.length > 0 ? "export.anyway" : "export.action")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
