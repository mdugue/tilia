/**
 * Runs in the visitor's browser, before the page is painted: names the
 * system on `<html>`, so the download that fits stands first. Without it
 * both downloads are shown side by side. It also turns a click on a video
 * poster into the player; without it the poster links to YouTube, and
 * closes the menu when one of its links is followed. The
 * lexicon brings a script of its own (`lexicon.ts`).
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

/** Replaces the poster with the player, only on a plain click. */
const playVideo = (event: MouseEvent): void => {
  const opensElsewhere =
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey;
  if (opensElsewhere || !(event.target instanceof Element)) {
    return;
  }
  const poster = event.target.closest("a[data-embed]");
  if (!(poster instanceof HTMLAnchorElement && poster.dataset.embed)) {
    return;
  }
  event.preventDefault();
  const player = document.createElement("iframe");
  player.className = "shot video";
  player.src = poster.dataset.embed;
  player.title = poster.dataset.title ?? "";
  player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  player.allowFullscreen = true;
  poster.replaceWith(player);
  player.focus();
};

document.addEventListener("click", playVideo);

/**
 * A link in the menu that leads to a place on the same page (the features,
 * the download) closes the menu, so the place is not hidden behind it.
 */
const closeMenu = (event: MouseEvent): void => {
  if (!(event.target instanceof Element)) {
    return;
  }
  const sheet = event.target.closest("a")?.closest("[popover]");
  if (sheet instanceof HTMLElement && sheet.matches(":popover-open")) {
    sheet.hidePopover();
  }
};

document.addEventListener("click", closeMenu);

/** A click outside the open language list closes it, as a menu would. */
const closeLanguages = (event: MouseEvent): void => {
  for (const list of document.querySelectorAll("details.languages[open]")) {
    if (!(event.target instanceof Node && list.contains(event.target))) {
      list.removeAttribute("open");
    }
  }
};

document.addEventListener("click", closeLanguages);
