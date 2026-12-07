import { useRef, useState } from "react";
import type { DragEvent } from "react";

const hasFiles = (event: DragEvent): boolean =>
  event.dataTransfer.types.includes("Files");

/**
 * A place files can be dropped on: its handlers, and whether files are over
 * it. Counts nested enter and leave pairs, so a child does not end it.
 */
export const useFileDrop = (onFiles: (files: File[]) => void) => {
  const depth = useRef(0);
  const [active, setActive] = useState(false);
  return {
    active,
    handlers: {
      onDragEnter: (event: DragEvent) => {
        if (hasFiles(event)) {
          depth.current += 1;
          setActive(true);
        }
      },
      onDragLeave: (event: DragEvent) => {
        if (hasFiles(event)) {
          depth.current = Math.max(0, depth.current - 1);
          setActive(depth.current > 0);
        }
      },
      onDragOver: (event: DragEvent) => {
        if (hasFiles(event)) {
          event.preventDefault();
        }
      },
      onDrop: (event: DragEvent) => {
        if (hasFiles(event)) {
          event.preventDefault();
          depth.current = 0;
          setActive(false);
          onFiles([...event.dataTransfer.files]);
        }
      },
    },
  };
};
