import { META_KEYS } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { usePreference } from "@ui-sdk/react/preferences";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { HardDriveDownloadIcon } from "lucide-react";
import { useState } from "react";

import { Page, Section } from "../components/page";
import { PersonPicker } from "../components/person-picker/field";
import { LOCALES, setLocale, useLocale, useTranslation } from "../i18n";
import type { Locale } from "../i18n";
import { useLabels } from "../lib/labels";
import { run } from "../lib/run";
import { runBackup, useBackupAge } from "../shell/backup-action";
import {
  projectName,
  renameProject,
  setHomePerson,
  useApp,
  useSnapshot,
  useTreeStore,
} from "../state/app";
import {
  mapsPreference,
  themePreference,
  welcomePreference,
} from "../state/settings";
import type { ThemeChoice } from "../state/settings";
import {
  useProjectInFolder,
  useStorageKind,
  useStoragePersisted,
} from "../state/storage";
import { openWelcome } from "../state/ui";

const THEMES: readonly ThemeChoice[] = ["system", "light", "dark"];

const isTheme = (value: unknown): value is ThemeChoice =>
  THEMES.some((theme) => theme === value);
const isLocale = (value: unknown): value is Locale =>
  LOCALES.some((locale) => locale === value);

const ProjectNameField = () => {
  const { t } = useTranslation("settings");
  const current = useApp(projectName);
  const [name, setName] = useState(current);
  const dirty = name.trim() !== "" && name.trim() !== current;
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (dirty) {
          void run(async () => {
            await renameProject(name.trim());
          });
        }
      }}
    >
      <Field className="min-w-0 flex-1">
        <FieldLabel>{t("project.name")}</FieldLabel>
        <Input
          onValueChange={(value: string) => {
            setName(value);
          }}
          value={name}
        />
      </Field>
      <Button disabled={!dirty} type="submit">
        {t("common:actions.save")}
      </Button>
    </form>
  );
};

/** Where this project is kept and how to back it up. */
const StorageSection = () => {
  const { t } = useTranslation("settings");
  const kind = useStorageKind();
  const inFolder = useProjectInFolder();
  const persisted = useStoragePersisted();
  const backupAge = useBackupAge();
  const browserFolder = inFolder && kind !== "desktop";
  const inBrowser = kind === "browser" && !inFolder;
  return (
    <Section title={t("storage.section")}>
      <div className="border-border bg-elevated flex flex-col gap-4 rounded-lg border p-4">
        <div className="text-muted-foreground flex flex-col gap-1.5 text-sm text-pretty">
          <p>
            {browserFolder ? t("storage.folder") : t(`welcome:data.${kind}`)}
          </p>
          {inBrowser && persisted === true ? (
            <p>{t("welcome:data.persisted")}</p>
          ) : null}
          {inBrowser && persisted === false ? (
            <p>{t("welcome:data.evictable")}</p>
          ) : null}
          {browserFolder ? null : <p>{t(`welcome:backup.${kind}`)}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={runBackup}>
            <HardDriveDownloadIcon aria-hidden="true" />
            {t("transfer:backup.action")}
          </Button>
          <span className="text-muted-foreground text-xs">
            {backupAge === null
              ? t("transfer:backup.never")
              : t("transfer:backup.last", { when: backupAge })}
          </span>
        </div>
      </div>
    </Section>
  );
};

const WelcomeSection = () => {
  const { t } = useTranslation("settings");
  const { value } = usePreference(welcomePreference);
  return (
    <Section title={t("welcome.section")}>
      <div className="border-border bg-elevated flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={value === "always"}
            onCheckedChange={(checked: boolean | "indeterminate") => {
              welcomePreference.set(checked === true ? "always" : "never");
            }}
          >
            <CheckboxIndicator />
          </Checkbox>
          {t("welcome.atStart")}
        </label>
        <Button
          onClick={() => {
            openWelcome();
          }}
        >
          {t("welcome.show")}
        </Button>
      </div>
    </Section>
  );
};

export const SettingsView = () => {
  const { t } = useTranslation("settings");
  const locale = useLocale();
  const { value: theme } = usePreference(themePreference);
  const { value: maps } = usePreference(mapsPreference);
  const snapshot = useSnapshot();
  const store = useTreeStore();
  const labels = useLabels();

  const homeId = snapshot.meta.get(META_KEYS.homePersonId) ?? null;
  const changeHome = async (personId: string) => {
    const agreed = await confirm({
      confirmLabel: t("persons:detail.home.confirm"),
      description: t(
        homeId && snapshot.persons.has(homeId)
          ? "persons:detail.home.description"
          : "persons:detail.home.descriptionFirst",
        { current: labels.person(homeId), name: labels.person(personId) }
      ),
      title: t("persons:detail.home.title", { name: labels.person(personId) }),
    });
    if (agreed) {
      await run(async () => {
        await setHomePerson(personId);
      });
    }
  };

  return (
    <Page title={t("title")}>
      <div className="mx-auto flex max-w-xl flex-col gap-8">
        <Section title={t("section")}>
          <div className="border-border bg-elevated flex flex-col gap-4 rounded-lg border p-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium" id="settings-language">
                {t("language.label")}
              </span>
              <SegmentedControl
                aria-labelledby="settings-language"
                onValueChange={(next: string | null) => {
                  if (isLocale(next)) {
                    void setLocale(next);
                  }
                }}
                value={locale}
              >
                <SegmentedControlIndicator />
                {LOCALES.map((option) => (
                  <SegmentedControlItem key={option} value={option}>
                    {t(`language.${option}`)}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium" id="settings-theme">
                {t("appearance.label")}
              </span>
              <SegmentedControl
                aria-labelledby="settings-theme"
                onValueChange={(next: string | null) => {
                  if (isTheme(next)) {
                    themePreference.set(next);
                  }
                }}
                value={theme}
              >
                <SegmentedControlIndicator />
                {THEMES.map((option) => (
                  <SegmentedControlItem key={option} value={option}>
                    {t(`appearance.${option}`)}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium" id="settings-maps">
                {t("maps.label")}
              </span>
              <SegmentedControl
                aria-labelledby="settings-maps"
                onValueChange={(next: string | null) => {
                  if (next === "on" || next === "off") {
                    mapsPreference.set(next);
                  }
                }}
                value={maps}
              >
                <SegmentedControlIndicator />
                <SegmentedControlItem value="on">
                  {t("maps.on")}
                </SegmentedControlItem>
                <SegmentedControlItem value="off">
                  {t("maps.off")}
                </SegmentedControlItem>
              </SegmentedControl>
              <p className="text-muted-foreground text-xs text-pretty">
                {t("maps.hint")}
              </p>
            </div>
          </div>
        </Section>

        <Section title={t("project.section")}>
          <div className="border-border bg-elevated flex flex-col gap-4 rounded-lg border p-4">
            <ProjectNameField />
            <div>
              <PersonPicker
                label={t("project.homePerson")}
                clearable={false}
                onChange={(personId) => {
                  if (personId && personId !== homeId) {
                    void changeHome(personId);
                  }
                }}
                value={homeId}
              />
              <p className="text-muted-foreground mt-1 text-xs">
                {t("project.homePersonHint")}
              </p>
            </div>
            <div>
              <Button
                onClick={async () => {
                  await run(
                    async () => {
                      await store.rebuildSearchIndex();
                    },
                    { success: t("project.rebuildSearchDone") }
                  );
                }}
              >
                {t("project.rebuildSearch")}
              </Button>
            </div>
          </div>
        </Section>

        <StorageSection />
        <WelcomeSection />
      </div>
    </Page>
  );
};
