import { FileInput, FileInputDropzone } from "@ui-sdk/react/file-input";
import type { FileInputPasteTarget } from "@ui-sdk/react/file-input";
import type { ReactElement, ReactNode } from "react";

const NONE: File[] = [];

interface FileDropProps {
  /** The files that were dropped or pasted, once per drop. */
  onFiles: (files: File[]) => void;
  /** Takes several files at once; else only the first of a drop. */
  multiple?: boolean;
  /** Also takes files pasted there, e.g. `"document"` for the whole page. */
  pasteTarget?: FileInputPasteTarget;
  /** The element the zone is, in place of a `<div>`. */
  render?: ReactElement;
  className?: string;
  children?: ReactNode;
}

/**
 * A place files can be dropped on or pasted into (ui-sdk File Input). It
 * keeps no files: each drop is handed on and the zone is empty again.
 * Choosing a file stays with the platform's own picker, so the desktop
 * app keeps its system dialog. While files are over it, the zone has
 * `data-dragging`.
 */
export const FileDrop = ({
  onFiles,
  multiple = false,
  pasteTarget,
  render,
  className,
  children,
}: FileDropProps) => (
  <FileInput
    data-name="file-drop"
    multiple={multiple}
    onValueChange={(_value, details) => {
      if (details.added.length > 0) {
        onFiles(details.added);
      }
    }}
    value={NONE}
  >
    <FileInputDropzone
      className={className}
      data-name="file-drop"
      pasteTarget={pasteTarget}
      render={render}
    >
      {children}
    </FileInputDropzone>
  </FileInput>
);
