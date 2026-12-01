export type Platform = "macos" | "windows" | "linux";

/** The system the app runs on, read from the webview's user agent. */
export const platformOf = (userAgent: string): Platform => {
  if (/Mac/u.test(userAgent)) {
    return "macos";
  }
  return /Windows/u.test(userAgent) ? "windows" : "linux";
};

/** The system this webview runs on; it cannot change while the app runs. */
export const hostPlatform = (): Platform => platformOf(navigator.userAgent);
