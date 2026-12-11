import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";

/**
 * Whether the page is being printed, from the moment the print dialog asks
 * (the app's own button or the browser's menu) until it is closed. The
 * change is rendered at once, before the browser takes its picture.
 */
const usePrinting = (): boolean => {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const start = () => {
      flushSync(() => {
        setPrinting(true);
      });
    };
    const end = () => {
      setPrinting(false);
    };
    globalThis.addEventListener("beforeprint", start);
    globalThis.addEventListener("afterprint", end);
    return () => {
      globalThis.removeEventListener("beforeprint", start);
      globalThis.removeEventListener("afterprint", end);
    };
  }, []);
  return printing;
};

/** The sheet itself, mounted only while printing. */
const PrintedSheet = ({
  children,
  page,
  margin,
}: {
  children: ReactNode;
  page: string;
  margin: string;
}) => {
  const host = useMemo(() => {
    const element = document.createElement("div");
    element.dataset.printRoot = "";
    return element;
  }, []);
  // Layout effects, so the sheet is in place before the browser prints.
  useLayoutEffect(() => {
    document.body.append(host);
    return () => {
      host.remove();
    };
  }, [host]);
  useLayoutEffect(() => {
    const style = document.createElement("style");
    style.textContent = `@page { size: ${page}; margin: ${margin}; }`;
    document.head.append(style);
    return () => {
      style.remove();
    };
  }, [page, margin]);
  return createPortal(children, host);
};

/**
 * What the printer gets: kept outside the app's own tree, and the only
 * thing on paper. What goes on paper can be large, so it is drawn only
 * while the page is printed. The app itself is hidden by
 * `[data-print-root]` rules in `styles.css`.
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
}) =>
  usePrinting() ? (
    <PrintedSheet margin={margin} page={page}>
      {children}
    </PrintedSheet>
  ) : null;

/** Opens the system's print dialog, where "Save as PDF" lives too. */
export const printNow = (): void => {
  globalThis.print();
};
