import { toast } from "@ui-sdk/react/toast";
import {
  SUPPORTED_MEDIA_EXTENSIONS,
  UnsupportedFileTypeError,
} from "@urahn/core";
import type { ArchiveAdapter, PickedFile } from "@urahn/core";

import { i18n } from "../../i18n";
import { readDroppedFiles } from "./import";
import type { DroppedFiles } from "./import";
import { describeUnsupported } from "./logic";

/**
 * Tells the user which files were left out and why. `pickAgain` adds that
 * the rest of a picker selection has to be chosen again.
 */
export const notifyUnsupported = (
  names: readonly string[],
  options: { pickAgain?: boolean } = {}
): void => {
  if (names.length === 0) {
    return;
  }
  const description = i18n.t(
    "media:import.unsupported.description",
    describeUnsupported(names)
  );
  toast.error(
    i18n.t("media:import.unsupported.title", { count: names.length }),
    {
      description: options.pickAgain
        ? `${description} ${i18n.t("media:import.unsupported.pickAgain")}`
        : description,
    }
  );
};

/** Reads files dropped or pasted, and says which ones were left out. */
export const readDroppedMedia = async (
  files: readonly File[]
): Promise<DroppedFiles> => {
  const dropped = await readDroppedFiles(files);
  notifyUnsupported(dropped.unsupported);
  return dropped;
};

/**
 * Opens the file picker for every supported media format, or for the
 * `extensions` given. A selection with other files is explained in a toast
 * and yields no files.
 */
export const pickMediaFiles = async (
  files: ArchiveAdapter,
  extensions: readonly string[] = SUPPORTED_MEDIA_EXTENSIONS
): Promise<PickedFile[]> => {
  try {
    return await files.pickFile({
      extensions,
      multiple: true,
    });
  } catch (error) {
    if (error instanceof UnsupportedFileTypeError) {
      notifyUnsupported(error.fileNames, { pickAgain: true });
      return [];
    }
    throw error;
  }
};
