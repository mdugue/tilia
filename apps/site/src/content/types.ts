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

/** A link to one of the pictures the press may use. */
export interface PressImage {
  /** Path below the site, the same picture in both languages or per language. */
  file: string;
  label: string;
}

export interface SiteText {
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
    intro: string;
    /** One question each: the title asks, the paragraphs answer. */
    items: readonly LegalSection[];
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
