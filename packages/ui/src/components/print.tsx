import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * What the printer gets: kept outside the app's own tree, hidden on the
 * screen, and the only thing on paper while it is mounted. The app itself
 * is hidden by `[data-print-root]` rules in `styles.css`.
 */
export const PrintSheet = ({
  children,
  page,
  margin = "0",
}: {
  children: ReactNode;
  /** CSS `@page` size, e.g. `A4` or `420mm 594mm`. */
  page: string;
  /** CSS `@page` margin, e.g. `18mm 20mm`. */
  margin?: string;
}) => {
  const host = useMemo(() => {
    const element = document.createElement("div");
    element.dataset.printRoot = "";
    return element;
  }, []);
  useEffect(() => {
    document.body.append(host);
    return () => {
      host.remove();
    };
  }, [host]);
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `@page { size: ${page}; margin: ${margin}; }`;
    document.head.append(style);
    return () => {
      style.remove();
    };
  }, [page, margin]);
  return createPortal(children, host);
};

/** Opens the system's print dialog, where "Save as PDF" lives too. */
export const printNow = (): void => {
  globalThis.print();
};
