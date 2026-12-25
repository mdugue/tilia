import { Button } from "@ui-sdk/react/button";
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  CheckIcon,
  ChevronDownIcon,
  ListTreeIcon,
  NetworkIcon,
  OrbitIcon,
  RainbowIcon,
  UsersRoundIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useTranslation } from "../../i18n";
import type { CommandId } from "../../keys/catalog";
import { useCommand } from "../../keys/commands";
import { Keys } from "../../keys/keys";
import {
  isTreeForm,
  pictureOf,
  TREE_FORMS,
  useRoute,
} from "../../state/router";
import type { TreeForm } from "../../state/router";
import { useTreeEditing, useTreeRootId } from "../tree/root";
import { showTreeForm } from "./reach";

const FORM_COMMAND: Record<TreeForm, CommandId> = {
  all: "tree.all",
  circle: "tree.circle",
  fan: "tree.fan",
  graph: "tree.around",
  pedigree: "tree.pedigree",
};

/** What each form looks like, small. */
export const FORM_ICON: Record<TreeForm, LucideIcon> = {
  all: UsersRoundIcon,
  circle: OrbitIcon,
  fan: RainbowIcon,
  graph: NetworkIcon,
  pedigree: ListTreeIcon,
};

/** The key of a form works in every lens, not only while its menu is open. */
const FormKey = ({ form }: { form: TreeForm }) => {
  const rootId = useTreeRootId();
  const editing = useTreeEditing();
  useCommand(
    FORM_COMMAND[form],
    () => {
      showTreeForm(form, rootId);
    },
    { when: () => !(editing && form === "all") }
  );
  return null;
};

export const TreeFormKeys = () =>
  TREE_FORMS.map((form) => <FormKey form={form} key={form} />);

/**
 * How the tree is drawn: the whole family, or one of the four forms around
 * a person. One button that names the form in effect, so that the bar above
 * it stays short; each entry says in a few words what it shows.
 */
export const TreeFormMenu = () => {
  const { t } = useTranslation("shell");
  const rootId = useTreeRootId();
  const editing = useTreeEditing();
  const picture = pictureOf(useRoute());
  const current = isTreeForm(picture) ? picture : "all";
  const Icon = FORM_ICON[current];
  // Only what is around a person has places to fill.
  const forms = TREE_FORMS.filter((form) => !(editing && form === "all"));
  return (
    <Menu>
      <MenuTrigger
        aria-label={`${t("tree.form")}: ${t(`tree.forms.${current}.name`)}`}
        render={<Button className="shrink-0" />}
      >
        <Icon aria-hidden="true" />
        {t(`tree.forms.${current}.name`)}
        <ChevronDownIcon aria-hidden="true" className="text-muted-foreground" />
      </MenuTrigger>
      <MenuContent align="start" className="w-80 max-w-[calc(100vw-1.5rem)]">
        <MenuRadioGroup
          onValueChange={(next: string) => {
            if (isTreeForm(next)) {
              showTreeForm(next, rootId);
            }
          }}
          value={current}
        >
          {forms.map((form) => {
            const FormIcon = FORM_ICON[form];
            const name = t(`tree.forms.${form}.name`);
            return (
              <MenuRadioItem
                aria-label={name}
                className="urahn-form-item"
                closeOnSelect
                key={form}
                label={name}
                value={form}
              >
                <FormIcon aria-hidden="true" className="mt-0.5" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{name}</span>
                  <span className="text-muted-foreground text-xs leading-snug whitespace-normal">
                    {t(`tree.forms.${form}.hint`)}
                  </span>
                </span>
                {form === current ? (
                  <CheckIcon aria-hidden="true" className="mt-0.5" />
                ) : (
                  <Keys command={FORM_COMMAND[form]} />
                )}
              </MenuRadioItem>
            );
          })}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
};
