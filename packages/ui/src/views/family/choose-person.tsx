import { Page } from "../../components/page";
import { PersonPickerPanel } from "../../components/person-picker/dialog";
import { useTranslation } from "../../i18n";
import { showInTree } from "../tree/root";
import type { LensChrome } from "./chrome";
import { FORM_ICON } from "./tree-form";

/**
 * A form of the tree that is drawn around somebody, before anybody is
 * chosen: it asks whom it is about, at the place where the picture will
 * stand, and never takes a person by itself.
 */
export const ChoosePerson = ({
  chrome,
  form,
}: {
  chrome: LensChrome;
  form: "circle" | "fan" | "pedigree";
}) => {
  const { t } = useTranslation("shell");
  const Icon = FORM_ICON[form];
  return (
    <Page {...chrome} variant="flush">
      <div className="urahn-scroll absolute inset-0 overflow-y-auto">
        <div className="mx-auto flex max-w-lg flex-col gap-5 px-4 py-[min(4rem,8%)]">
          <div className="flex flex-col items-center gap-2 text-center">
            <Icon
              aria-hidden="true"
              className="text-muted-foreground size-8 stroke-[1.5]"
            />
            <h2 className="font-display text-xl font-semibold">
              {t("tree.choose")}
            </h2>
            <p className="text-muted-foreground m-0 text-sm">
              {t(`tree.forms.${form}.hint`)}
            </p>
          </div>
          <div className="urahn-choose border-border bg-elevated overflow-hidden rounded-2xl border">
            <PersonPickerPanel
              onPick={(personId) => {
                showInTree(personId);
              }}
              title={t("tree.choose")}
            />
          </div>
        </div>
      </div>
    </Page>
  );
};
