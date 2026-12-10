import type { ChangeKind } from "../changes";
import type { Channel, VideoId } from "../links";

export const SITE_LOCALES = ["de", "en"] as const;
export type SiteLocale = (typeof SITE_LOCALES)[number];

export interface Feature {
  text: string;
  title: string;
}

/** The screenshots in `public/shots`, each in both languages, light and dark. */
export type ShotName =
  | "citations"
  | "fan"
  | "import"
  | "import-report"
  | "kinship"
  | "media"
  | "overview"
  | "pedigree"
  | "person"
  | "persons"
  | "source"
  | "sources"
  | "tree";

export interface Showcase extends Feature {
  /** What the screenshot shows, for people who cannot see it. */
  alt: string;
  shot: ShotName;
}

/** A tutorial video: its poster and what is written beside it. */
export interface Tutorial {
  /** What the poster shows, for people who cannot see it. */
  alt: string;
  /** One sentence on what the video shows. */
  caption: string;
  title: string;
}

/** A screenshot within a text, with a caption that says why it is there. */
export interface Figure {
  /** What the screenshot shows, for people who cannot see it. */
  alt: string;
  caption: string;
  shot: ShotName;
}

export interface InstallGuide {
  button: string;
  /** Shown under the name of the system. */
  requirement: string;
  steps: readonly string[];
  stepsTitle: string;
}

export interface LegalSection {
  /** One entry per paragraph. */
  paragraphs: readonly string[];
  title: string;
}

/** The guides; each is a page of `PAGE_IDS`. */
export const GUIDE_IDS = [
  "openGedcom",
  "ancestry",
  "myHeritage",
  "startResearch",
  "ahnenblattMac",
  "macFamilyTreeWindows",
] as const;
export type GuideId = (typeof GUIDE_IDS)[number];
/** The comparisons; each is a page of `PAGE_IDS`. */
export const COMPARISON_IDS = ["compareLocal", "compareOnline"] as const;
export type ComparisonId = (typeof COMPARISON_IDS)[number];
/** Pages that explain a subject, with sections, pictures and tables. */
export const EXPLAINER_IDS = [
  "viewGedcom",
  "kinshipTerms",
  "ahnentafel",
] as const;
export type ExplainerId = (typeof EXPLAINER_IDS)[number];
/** Pages with an author and a date: guides, comparisons, explainers. */
export type ArticleId = ComparisonId | ExplainerId | GuideId;
/** Pages a text can lead on to. */
export type LinkedPage = ArticleId | "guides";

/** One piece of an answer, in reading order. */
export type FaqPart =
  /** Where the whole answer stands: a guide or the comparison. */
  | { kind: "link"; page: LinkedPage; text: string }
  /** What differs between the web app and the desktop app, side by side. */
  | { browser: string; desktop: string; kind: "pair" }
  /** `note` is an aside, `important` something the reader should act on. */
  | { kind: "important" | "note" | "text"; text: string };

export interface FaqItem {
  parts: readonly FaqPart[];
  /** The answer in one sentence; it leads the answer. */
  short: string;
  /** The question. */
  title: string;
}

export interface FaqGroup {
  icon: "apps" | "basics" | "beta" | "data" | "exchange";
  /** The anchor of the group on the page. */
  id: string;
  items: readonly FaqItem[];
  title: string;
}

/** A link to one of the pictures the press may use. */
export interface PressImage {
  /** Path below the site, the same picture in both languages or per language. */
  file: string;
  label: string;
}

/** One step of a guide: what to do, and the words the screen shows. */
export interface GuideStep {
  figure?: Figure;
  /** The labels to click on another company's site, in order. */
  path?: readonly string[];
  text: string;
  title: string;
}

/** A guide answers one question, step by step. */
export interface Guide {
  /** For search engines and shared links. */
  description: string;
  /** The picture at the top; it also stands for the page in the list. */
  hero: Figure;
  /** The answer in two sentences at most; it can stand alone. */
  lead: string;
  /** What is worth knowing beyond the steps. */
  sections: readonly LegalSection[];
  steps: readonly GuideStep[];
  stepsTitle: string;
  /** The question, as someone would type it. */
  title: string;
}

/** A table within a text; every row has one cell per heading. */
export interface TextTable {
  /** Says what the table shows; it also names the table for screen readers. */
  caption: string;
  head: readonly string[];
  rows: readonly (readonly string[])[];
}

/** A part of an explainer: a question or a plain noun as its heading. */
export interface ExplainerSection {
  figure?: Figure;
  /** One entry per paragraph. */
  paragraphs: readonly string[];
  /** Stands after the paragraphs. */
  table?: TextTable;
  title: string;
}

/** An explainer answers what something is, and shows it in Urahn. */
export interface Explainer {
  description: string;
  /** The picture at the top; it also stands for the page in the list. */
  hero: Figure;
  /** The answer in two sentences at most; it can stand alone. */
  lead: string;
  /** A page on the site that goes on from here. */
  related?: { link: string; page: ArticleId; text: string };
  sections: readonly ExplainerSection[];
  /** The question or term, as someone would type it. */
  title: string;
  /** Where to try what the page explains. */
  tryIt: { link: string; text: string };
}

/** A program in a comparison. Every text can be read without the others. */
export interface ComparedProgram {
  /** One entry per column of the overview, in the same order. */
  facts: readonly string[];
  /** What it is the right choice for. */
  good: string;
  /** What to know before choosing it. */
  limit: string;
  name: string;
  /** One sentence that says what the program is. */
  summary: string;
  /** The maker's own site. */
  url: string;
}

/** A comparison of programs or sites, with a table and a section for each. */
export interface Comparison {
  /** Which one suits whom, in one line each. */
  choose: { items: readonly Feature[]; title: string };
  /** Headings of the overview after the name, one per entry of `facts`. */
  columns: readonly string[];
  description: string;
  /** The picture at the top; it also stands for the page in the list. */
  hero: Figure;
  intro: string;
  method: LegalSection;
  /** The short name of the page, for links in the footer and lists. */
  nav: string;
  overview: string;
  programs: readonly ComparedProgram[];
  /** Leads to the other comparison. */
  related: { link: string; text: string };
  title: string;
}

export interface SiteText {
  /** Who writes the guides and comparisons, and since when they are there. */
  byline: {
    /** A few sentences in the author's own words, under the text. */
    about: string;
    by: string;
    /** Leads to the author's own site. */
    home: string;
    mail: string;
    /** Heading of the box about the author. */
    /** Before the day the page first appeared. */
    published: string;
    title: string;
  };
  comparisons: {
    items: Readonly<Record<ComparisonId, Comparison>>;
    labels: {
      good: string;
      limit: string;
      program: string;
      site: string;
    };
  };
  download: {
    allReleases: string;
    browser: { link: string; text: string; title: string };
    guides: { mac: InstallGuide; windows: InstallGuide };
    intro: string;
    title: string;
    unsigned: string;
  };
  facts: { items: readonly Feature[]; title: string };
  faq: {
    contact: { subject: string; text: string; title: string };
    description: string;
    groups: readonly FaqGroup[];
    intro: string;
    labels: {
      browser: string;
      desktop: string;
      important: string;
      note: string;
      /** Names the links to the groups. */
      topics: string;
    };
    title: string;
  };
  explainers: Readonly<Record<ExplainerId, Explainer>>;
  guides: {
    description: string;
    intro: string;
    items: Readonly<Record<GuideId, Guide>>;
    /** What follows a guide that ends with a file: now open it. */
    next: { figure: Figure; link: string; text: string; title: string };
    /** Names the click path on another company's site. */
    path: string;
    /** Heading of all the clicks of a guide in one line. */
    shortWay: string;
    title: string;
  };
  hero: {
    browser: string;
    lead: string;
    note: string;
    shotAlt: string;
    title: string;
  };
  imprint: {
    contact: string;
    credits: LegalSection;
    description: string;
    liability: LegalSection;
    provider: string;
    responsible: string;
    title: string;
    vatId: string;
  };
  meta: {
    description: string;
    /** What the picture for shared links shows. */
    imageAlt: string;
    /** `og:locale` of this language. */
    locale: string;
    title: string;
  };
  notFound: { home: string; text: string; title: string };
  /** The footer's links to Urahn's channels: a name for the list, one per channel. */
  channels: { label: string } & Record<Channel, string>;
  /** The footer's link to Ko-fi, where someone can buy us a coffee. */
  support: string;
  nav: {
    download: string;
    features: string;
    home: string;
    main: string;
    openApp: string;
    otherLanguage: string;
    skip: string;
  };
  /** The page "Neu in Urahn": what changed, per version and before it. */
  news: {
    description: string;
    /** Under the versions: where the newest desktop app is. */
    download: { link: string; text: string };
    /** Under the title: how web and desktop app get a change. */
    intro: string;
    /** Per kind of change, the heading of its list. */
    kinds: Readonly<Record<ChangeKind, string>>;
    lead: string;
    /** Under the highlights of a version: the heading of the other new things. */
    more: string;
    title: string;
    /** What the web app has before the desktop app. `{version}` is the last version. */
    unreleased: { text: string; title: string };
    /** The heading of a version. `{version}` is its number. */
    version: string;
  };
  ownership: { items: readonly Feature[]; lead: string; title: string };
  press: {
    contact: { subject: string; text: string; title: string };
    description: string;
    facts: { items: readonly Feature[]; title: string };
    images: { items: readonly PressImage[]; text: string; title: string };
    intro: string;
    summary: LegalSection;
    title: string;
  };
  privacy: {
    controller: string;
    description: string;
    intro: string;
    sections: readonly LegalSection[];
    title: string;
    updated: string;
  };
  showcases: readonly Showcase[];
  videos: {
    /** One per tutorial, also where an article shows it. */
    items: Readonly<Record<VideoId, Tutorial>>;
    /** Under the first video of the home page. */
    lead: string;
    /** Over the other videos on the home page. */
    more: string;
    /** Under a video: in which language it is, and that YouTube loads it. */
    note: string;
    play: string;
    title: string;
  };
}
