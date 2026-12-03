import { UnsupportedFileTypeError } from "@urahn/core";
import type { ArchiveAdapter, PickedFile } from "@urahn/core";

import {
  acceptAttribute,
  extensionOf,
  hasAllowedExtension,
} from "./extensions";
import { toArrayBuffer } from "./media-store";

interface SaveFilePicker {
  showSaveFilePicker: (options: {
    suggestedName: string;
    types?: { description?: string; accept: Record<string, string[]> }[];
  }) => Promise<FileSystemFileHandle>;
}

const REVOKE_DELAY_MS = 60_000;

const hasSaveFilePicker = (target: object): target is SaveFilePicker =>
  "showSaveFilePicker" in target;

/** `globalThis` itself cannot be narrowed, a plain reference to it can. */
export const saveFilePickerHost = (): SaveFilePicker | null => {
  const host: object = globalThis;
  return hasSaveFilePicker(host) ? host : null;
};

/** Whether a failure is the browser's own of this name ("NotFoundError"). */
export const isNamed = (error: unknown, name: string): boolean =>
  error instanceof DOMException && error.name === name;

export const isAbort = (error: unknown): boolean =>
  isNamed(error, "AbortError");

/** Opens the native file chooser through a hidden `<input type="file">`. */
const chooseFiles = async (
  accept: string,
  multiple: boolean
): Promise<File[]> => {
  const input = document.createElement("input");
  input.type = "file";
  input.multiple = multiple;
  input.hidden = true;
  if (accept) {
    input.accept = accept;
  }
  // iOS Safari only fires `change` reliably for inputs that are in the DOM.
  document.body.append(input);
  const { promise, resolve } = Promise.withResolvers<File[]>();
  input.addEventListener("change", () => {
    resolve([...(input.files ?? [])]);
  });
  input.addEventListener("cancel", () => {
    resolve([]);
  });
  try {
    input.click();
    return await promise;
  } finally {
    input.remove();
  }
};

const pickFile: ArchiveAdapter["pickFile"] = async ({
  extensions,
  multiple = false,
}) => {
  const files = await chooseFiles(acceptAttribute(extensions), multiple);
  const rejected = files.filter(
    (file) => !hasAllowedExtension(file.name, extensions)
  );
  if (rejected.length > 0) {
    // Typed, so the UI can name the files in the user's language.
    throw new UnsupportedFileTypeError(
      rejected.map((file) => file.name),
      extensions
    );
  }
  const picked: PickedFile[] = [];
  for (const file of files) {
    picked.push({
      bytes: new Uint8Array(await file.arrayBuffer()),
      name: file.name,
    });
  }
  return picked;
};

const downloadThroughAnchor = (blob: Blob, name: string): void => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.hidden = true;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  // Safari starts the download asynchronously; revoke much later.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, REVOKE_DELAY_MS);
};

type PickerOutcome = "saved" | "cancelled" | "unavailable";

/** Native "Save as" dialog (Chromium). Needs a recent user gesture. */
const saveThroughPicker = async (
  blob: Blob,
  name: string,
  mimeType: string
): Promise<PickerOutcome> => {
  const host = saveFilePickerHost();
  if (!host) {
    return "unavailable";
  }
  const extension = extensionOf(name);
  try {
    const handle = await host.showSaveFilePicker({
      suggestedName: name,
      types: extension
        ? [{ accept: { [mimeType]: [`.${extension}`] } }]
        : undefined,
    });
    const writable = await handle.createWritable();
    await writable.write(blob);
    await writable.close();
    return "saved";
  } catch (error) {
    // Anything but a user cancel (expired gesture, odd MIME type, …) falls
    // back to a plain download.
    return isAbort(error) ? "cancelled" : "unavailable";
  }
};

const saveFile: ArchiveAdapter["saveFile"] = async ({
  bytes,
  mimeType,
  name,
}) => {
  const blob = new Blob([toArrayBuffer(bytes)], { type: mimeType });
  const outcome = await saveThroughPicker(blob, name, mimeType);
  if (outcome === "cancelled") {
    return false;
  }
  if (outcome === "unavailable") {
    // A download cannot report a cancel; it counts as saved.
    downloadThroughAnchor(blob, name);
  }
  return true;
};

export const createArchiveAdapter = (): ArchiveAdapter => ({
  pickFile,
  saveFile,
});
