import { isbot } from "isbot";

/*
 * Reports come from people using Urahn. A browser that a program drives
 * (the app's own tests, a screen recording, a deploy check) or a search
 * engine's crawler fails in ways no person meets, so its failures are not
 * reported.
 *
 * Two signs, each set by the browser itself:
 * - `navigator.webdriver`: true in every browser under remote control
 *   (Playwright, Puppeteer, Selenium, WebDriver), headless or not.
 * - the user agent of crawlers and headless browsers ("Googlebot",
 *   "HeadlessChrome"), matched by the list of the `isbot` package.
 *
 * A program that hides both looks like a person and is reported like one.
 */

export interface BrowserSigns {
  userAgent: string;
  webdriver: boolean | undefined;
}

export const isAutomatedBrowser = ({
  userAgent,
  webdriver,
}: BrowserSigns): boolean => webdriver === true || isbot(userAgent);
