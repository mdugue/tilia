import {
  AppWindowIcon,
  CloudIcon,
  FileCheckIcon,
  FolderIcon,
  TriangleAlertIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useTranslation } from "../i18n";
import { useStoragePersisted } from "../state/storage";
import type { StorageKind } from "../state/storage";

export const STORAGE_ICON: Record<StorageKind, LucideIcon> = {
  account: CloudIcon,
  browser: AppWindowIcon,
  desktop: FolderIcon,
  memory: TriangleAlertIcon,
};

/** The sign of a project that is kept in a file on the computer. */
export const InFileIcon: LucideIcon = FileCheckIcon;

/**
 * Whether the browser has promised to keep its storage, in a sentence.
 * Nothing while that is unknown; only meaningful for browser storage.
 */
export const PersistenceNote = () => {
  const { t } = useTranslation("welcome");
  const persisted = useStoragePersisted();
  if (persisted === null) {
    return null;
  }
  return <p>{t(persisted ? "data.persisted" : "data.evictable")}</p>;
};
