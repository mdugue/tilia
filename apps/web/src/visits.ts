/*
 * Counts that the web app was opened (Vercel Web Analytics): one visit per
 * start, without cookies. Only at the public address, where the hosting
 * serves the script. What a visit says is the bare address of the app; the
 * part after `#`, which names the record that is open, never leaves.
 */

const PUBLIC_HOST = "app.urahn.app";
const SCRIPT = "/_vercel/insights/script.js";

interface VisitEvent {
  type: string;
  url: string;
}

type Analytics = (...parameters: unknown[]) => void;

declare global {
  interface Window {
    va?: Analytics;
    vaq?: unknown[][];
  }
}

export const countVisit = (): void => {
  if (location.hostname !== PUBLIC_HOST) {
    return;
  }
  // The script reads what was asked of it before it arrived from this queue.
  const queue: unknown[][] = [];
  window.vaq = queue;
  const analytics: Analytics = (...parameters) => {
    queue.push(parameters);
  };
  window.va = analytics;
  analytics("beforeSend", (event: VisitEvent) => ({
    ...event,
    url: `${location.origin}/`,
  }));
  analytics("pageview", { path: "/" });

  const script = document.createElement("script");
  script.src = SCRIPT;
  script.defer = true;
  // The app moves between pages by the part after `#`; none of that is counted.
  script.dataset.disableAutoTrack = "1";
  document.head.append(script);
};
