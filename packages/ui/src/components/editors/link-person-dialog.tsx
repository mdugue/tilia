import { useTranslation } from "../../i18n";
import { PersonPickerDialog } from "../person-picker/dialog";

export interface LinkPersonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  exclude: readonly string[];
  onPick: (personId: string) => void;
  onCreate?: (name: string) => void;
  /** Surnames a new person probably has, offered with a given name. */
  surnames?: readonly string[];
}

/** Picks the person to connect as a parent, partner or child. */
export const LinkPersonDialog = ({
  description,
  ...props
}: LinkPersonDialogProps) => {
  const { t } = useTranslation("families");
  return (
    <PersonPickerDialog
      {...props}
      description={description ?? t("link.description")}
    />
  );
};
