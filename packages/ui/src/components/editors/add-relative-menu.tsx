import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import { LinkIcon, PlusIcon, UserPlusIcon } from "lucide-react";

import { useTranslation } from "../../i18n";

interface AddRelativeMenuProps {
  /** What is being added, e.g. "Add parent". */
  label: string;
  /** Show only the icon; `label` stays the accessible name. */
  iconOnly?: boolean;
  onNew: () => void;
  onExisting: () => void;
}

/** "Add …" with the two ways to do it: a new person or one from the tree. */
export const AddRelativeMenu = ({
  label,
  iconOnly = false,
  onNew,
  onExisting,
}: AddRelativeMenuProps) => {
  const { t } = useTranslation("families");
  return (
    <Menu>
      <MenuTrigger
        aria-label={iconOnly ? label : undefined}
        data-variant="ghost"
      >
        <PlusIcon aria-hidden="true" />
        {iconOnly ? null : label}
      </MenuTrigger>
      <MenuContent>
        <MenuItem onSelect={onNew} value="new">
          <UserPlusIcon aria-hidden="true" />
          {t("link.newPerson")}
        </MenuItem>
        <MenuItem onSelect={onExisting} value="existing">
          <LinkIcon aria-hidden="true" />
          {t("link.existingPerson")}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
};
