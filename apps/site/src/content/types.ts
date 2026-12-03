export const SITE_LOCALES = ["de", "en"] as const;
export type SiteLocale = (typeof SITE_LOCALES)[number];

export interface Feature {
  text: string;
  title: string;
}

export interface Showcase extends Feature {
  /** What the screenshot shows, for people who cannot see it. */
  alt: string;
  shot: "tree" | "fan" | "person" | "persons";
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
export const GUIDE_IDS = ["openGedcom", "ancestry", "myHeritage"] as const;
export type GuideId = (typeof GUIDE_IDS)[number];
/** Pages a text can lead on to. */
export type LinkedPage = GuideId | "compare" | "guides";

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
  text: string;
  title: string;
}

/** A guide answers one question, step by step. */
export interface Guide {
  /** For search engines and shared links. */
  description: string;
  /** The answer in two sentences at most; it can stand alone. */
  lead: string;
  /** What is worth knowing beyond the steps. */
  sections: readonly LegalSection[];
  steps: readonly GuideStep[];
  stepsTitle: string;
  /** The question, as someone would type it. */
  title: string;
}

/** A program in the comparison. Every text can be read without the others. */
export interface ComparedProgram {
  /** Where the family tree is kept. */
  data: string;
  /** What it is the right choice for. */
  good: string;
  /** What to know before choosing it. */
  limit: string;
  name: string;
  price: string;
  /** One sentence that says what the program is. */
  summary: string;
  systems: string;
  /** The maker's own site. */
  url: string;
}

export interface SiteText {
  compare: {
    choose: { items: readonly Feature[]; title: string };
    description: string;
    intro: string;
    labels: {
      data: string;
      good: string;
      limit: string;
      price: string;
      program: string;
      site: string;
      systems: string;
    };
    method: LegalSection;
    /** The short name of the page, for the links in the footer. */
    nav: string;
    overview: string;
    programs: readonly ComparedProgram[];
    title: string;
    updated: string;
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
  guides: {
    /** Leads back from a guide to the list of all of them. */
    all: string;
    description: string;
    intro: string;
    items: Readonly<Record<GuideId, Guide>>;
    /** What follows a guide that ends with a file: now open it. */
    next: { link: string; text: string; title: string };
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
  nav: {
    download: string;
    features: string;
    home: string;
    main: string;
    openApp: string;
    otherLanguage: string;
    skip: string;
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
}
