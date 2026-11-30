import {
  SUPPORTED_MEDIA_EXTENSIONS,
  UnsupportedFileTypeError,
} from "@tilia/core";
import type { ArchiveAdapter, PickedFile } from "@tilia/core";
import { toast } from "@ui-sdk/react/toast";

import { i18n } from "../../i18n";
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

/**
 * Opens the file picker for every supported media format. A selection with
 * other files is explained in a toast and yields no files.
 */
export const pickMediaFiles = async (
  files: ArchiveAdapter
): Promise<PickedFile[]> => {
  try {
    return await files.pickFile({
      extensions: SUPPORTED_MEDIA_EXTENSIONS,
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
