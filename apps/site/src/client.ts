/**
 * Runs in the visitor's browser, before the page is painted: names the
 * system on `<html>`, so the download that fits stands first. Without it
 * both downloads are shown side by side.
 */
const system = (): string => {
  const hint = `${navigator.userAgent} ${navigator.platform}`.toLowerCase();
  if (/iphone|ipad|ipod|android/u.test(hint)) {
    return "mobile";
  }
  if (hint.includes("mac")) {
    // An iPad says it is a Mac; a Mac has no touch screen.
    return navigator.maxTouchPoints > 1 ? "mobile" : "mac";
  }
  if (hint.includes("win")) {
    return "windows";
  }
  return "other";
};

document.documentElement.dataset.os = system();
