import { watchCalculators } from "./calculators";

/**
 * Runs in the visitor's browser, before the page is painted: names the
 * system on `<html>`, so the download that fits stands first. Without it
 * both downloads are shown side by side. It also turns a click on a video
 * poster into the player; without it the poster links to YouTube. In the
 * lexicon it answers the calculators, which stay hidden without it.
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

watchCalculators();
