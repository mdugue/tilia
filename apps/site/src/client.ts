import { kekuleAnswer, kekuleNumber } from "./kekule";
import type { KekuleTexts } from "./kekule";

/**
 * Runs in the visitor's browser, before the page is painted: names the
 * system on `<html>`, so the download that fits stands first. Without it
 * both downloads are shown side by side. It also turns a click on a video
 * poster into the player; without it the poster links to YouTube. In the
 * lexicon it answers the Kekulé calculator, which stays hidden without it.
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

/** The texts of the calculator, as the page puts them on its form. */
const kekuleTexts = (data: DOMStringMap): KekuleTexts => ({
  facts: data.facts ?? "",
  one: data.one ?? "",
  order: data.order === "outward" ? "outward" : "inward",
  result: data.result ?? "",
  words: {
    father: data.father ?? "",
    fatherOf: data.fatherOf ?? "",
    mother: data.mother ?? "",
    motherOf: data.motherOf ?? "",
  },
});

/** Answers the Kekulé calculator of the lexicon while a number is typed. */
const lookUpKekule = (event: Event): void => {
  if (!(event.target instanceof HTMLInputElement)) {
    return;
  }
  const form = event.target.closest("form[data-kekule]");
  if (!(form instanceof HTMLFormElement)) {
    return;
  }
  const number = kekuleNumber(event.target.value);
  const [result = "", facts = ""] =
    number === null
      ? [form.dataset.invalid ?? ""]
      : kekuleAnswer(
          number,
          kekuleTexts(form.dataset),
          document.documentElement.lang
        );
  const resultLine = form.querySelector(".kekule-result");
  const factsLine = form.querySelector(".kekule-facts");
  if (resultLine && factsLine) {
    resultLine.textContent = result;
    factsLine.textContent = facts;
  }
};

/** Enter in the calculator stays on the page. */
const keepKekule = (event: SubmitEvent): void => {
  if (
    event.target instanceof HTMLFormElement &&
    "kekule" in event.target.dataset
  ) {
    event.preventDefault();
  }
};

document.addEventListener("input", lookUpKekule);
document.addEventListener("submit", keepKekule);
