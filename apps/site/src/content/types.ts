import type { ChangeKind } from "../changes";
import type { KekuleTexts } from "../kekule";
import type { Channel, VideoId } from "../links";
import type { YearWords } from "../pages/companion-kit";
import type {
  DatesTexts,
  DoublingTexts,
  KekuleWidgetTexts,
  KinshipTexts,
  NamesTexts,
  RegisterTexts,
  SchoolTexts,
  SourcesTexts,
  UrahnTexts,
} from "../widgets";

export const SITE_LOCALES = ["de", "en", "es", "fr", "pt"] as const;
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
  /** Under the button of a system whose button leads to a store: the installer file. */
  installer?: string;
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
/** Pages with an author and a date: guides, comparisons, explainers, term pages. */
export type ArticleId = ComparisonId | ExplainerId | GuideId | TermPageId;
/**
 * The terms of the lexicon, in no particular order: the page sorts them by
 * their name in each language. A new term is an id here and its text in
 * both languages; links between terms are in `src/glossary.ts`.
 */
export const GLOSSARY_IDS = [
  "adoption",
  "adressbuch",
  "ahnenforschung",
  "ahnenliste",
  "ahnenpass",
  "ahnenschwund",
  "ahnentafel",
  "aufgebot",
  "beleg",
  "centimorgan",
  "cousin2",
  "cousinOnceRemoved",
  "dnaTest",
  "faecher",
  "familienstammbuch",
  "fanClub",
  "gedcom",
  "gedzip",
  "geburtsname",
  "genanntName",
  "grossonkel",
  "halbgeschwister",
  "kalender",
  "kekule",
  "kirchenbuch",
  "kurrent",
  "latein",
  "mannesstamm",
  "mutterlinie",
  "nachfahrentafel",
  "nachkommen",
  "namensvariante",
  "ortsfamilienbuch",
  "passagierliste",
  "pate",
  "patronym",
  "personenstandsregister",
  "primaerquelle",
  "proband",
  "proofStandard",
  "quelle",
  "rufname",
  "schwaegerschaft",
  "seitenlinie",
  "stammbaum",
  "stammtafel",
  "stiefeltern",
  "suetterlin",
  "taufe",
  "toterPunkt",
  "transkription",
  "trauzeuge",
  "unehelich",
  "unsicheresDatum",
  "urahn",
  "verwandtschaftsgrad",
  "volkszaehlung",
  "vorfahren",
] as const;
export type GlossaryId = (typeof GLOSSARY_IDS)[number];

/**
 * The terms that people search for most get a page of their own besides
 * their entry in the lexicon (`apps/site/docs/keywords.md`).
 */
export const TERM_PAGE_IDS = [
  "kurrent",
  "kalender",
  "kirchenbuch",
  "personenstandsregister",
  "ahnenpass",
  "familienstammbuch",
  "ortsfamilienbuch",
  "passagierliste",
  "volkszaehlung",
  "dnaTest",
  "stammbaum",
  "toterPunkt",
] as const satisfies readonly GlossaryId[];
export type TermPageId = (typeof TERM_PAGE_IDS)[number];

/** The page of a term: what people ask about it, answered at length. */
export interface TermPage {
  description: string;
  /** The answer in two sentences at most; it can stand alone. */
  lead: string;
  sections: readonly ExplainerSection[];
  /** The term or question, as someone would type it. */
  title: string;
}

/** One term of the lexicon. Each sentence can be quoted on its own. */
export interface GlossaryTerm {
  /** Other names for the same thing, as people type them, separated by commas. */
  also?: string;
  /** What the term means, in two or three sentences; the first one alone answers. */
  definition: string;
  /** The term in the example family of Urahn. */
  example?: string;
  /** Where the word comes from, or a checked fact that surprises. */
  fact?: string;
  /** Where the term appears in Urahn, with the words the app shows. */
  inUrahn?: string;
  /** The term as people write it; the page sorts by it and takes its anchor from it. */
  term: string;
}

/** The drawings of the lexicon; each belongs to one term (`src/glossary.ts`). */
export const GLOSSARY_FIGURE_IDS = [
  "kekule",
  "ahnenschwund",
  "cousin2",
  "centimorgan",
  "faecher",
  "forms",
] as const;
export type GlossaryFigureId = (typeof GLOSSARY_FIGURE_IDS)[number];

/** A drawing of the lexicon, with the words written in it. */
export interface GlossaryFigure {
  /** What the drawing shows, for people who cannot see it. */
  alt: string;
  /** One sentence under the drawing; it also stands on its card at the top. */
  caption: string;
  /** The words in the drawing, in the order the drawing places them. */
  labels: readonly string[];
}

/**
 * The calculator under the Kekulé number. In the texts `{n}` is the number,
 * `{path}` the way to it, `{generation}`, `{child}`, `{father}` and
 * `{mother}` what follows from it.
 */
export interface KekuleCalculator {
  /** What follows from the number. */
  facts: string;
  label: string;
  /** Shown for 1. */
  one: string;
  /** Shown for anything that is not a number from 1 up. */
  invalid: string;
  /**
   * `outward` builds the path from number 1 to the ancestor ("number 1's
   * mother's father"), `inward` from the ancestor back ("die Mutter des Vaters").
   */
  order: "inward" | "outward";
  /** The sentence with the path. */
  result: string;
  title: string;
  /** The step as the last word of the path, and as one before it. */
  words: {
    father: string;
    fatherOf: string;
    mother: string;
    motherOf: string;
  };
}

/** The calculator under the calendar: a day from one calendar in the other. */
export interface CalendarCalculator {
  before: string;
  day: string;
  /** How far apart, `{days}`, and the weekday, `{weekday}`. */
  gap: string;
  /** The choice of the calendar the day is given in. */
  given: string;
  gregorian: string;
  fromGregorian: string;
  fromJulian: string;
  invalid: string;
  julian: string;
  month: string;
  title: string;
  year: string;
}

/** A name or word set in Kurrent, with the alphabet beside it. */
export interface KurrentWriter {
  /** Above the letters of the alphabet. */
  alphabet: string;
  /** Names the designer of the typeface; `{font}` is its name, a link. */
  credit: string;
  label: string;
  /** Under the letters long s and round s. */
  longS: string;
  /** Where the writing can go wrong. */
  note: string;
  roundS: string;
  title: string;
}

/** The companions of the lexicon that are drawn on the build (`pages/glossary-companions.ts`). */
export const COMPANION_IDS = [
  "adoption",
  "adressbuch",
  "ahnenliste",
  "ahnentafel",
  "aufgebot",
  "beleg",
  "cousinOnceRemoved",
  "descendants",
  "dnaTest",
  "fanClub",
  "februar1700",
  "gedcom",
  "gedzip",
  "geburtsname",
  "grossonkel",
  "halbgeschwister",
  "kirchenbuch",
  "latein",
  "lookalikes",
  "mannesstamm",
  "mutterlinie",
  "ortsfamilienbuch",
  "passagierliste",
  "pate",
  "patronym",
  "primaerquelle",
  "proband",
  "proofStandard",
  "quelle",
  "rufname",
  "schwaegerschaft",
  "seitenlinie",
  "stiefeltern",
  "taufe",
  "toterPunkt",
  "transkription",
  "trauzeuge",
  "volkszaehlung",
] as const;
export type CompanionId = (typeof COMPANION_IDS)[number];

/**
 * The words of one companion. Which fields it uses depends on what it is:
 * a drawing takes `alt` and `labels`, a switch `choices` and one note per
 * choice, a source `text` with `[[word|meaning]]`, a list `items`.
 */
export interface CompanionText {
  alt?: string;
  caption: string;
  choices?: readonly string[];
  /** Lines of a list or table; parts are separated by " | ". */
  items?: readonly string[];
  /** Words written into a drawing, by what they stand for. */
  labels?: Readonly<Record<string, string>>;
  /** Under a switch, one for each choice. */
  notes?: readonly string[];
  text?: string;
  title?: string;
}

/** A shortcut under a companion's fields that fills them in. */
export interface WidgetChip {
  label: string;
  values: Readonly<Record<string, string>>;
}

/** The fields of a companion that answers in the browser. */
export interface WidgetForm {
  chips?: readonly WidgetChip[];
  /** Names the group of shortcuts for screen readers. */
  chipsLabel?: string;
  /** The label of each field, by its name. */
  fields: Readonly<Record<string, string>>;
  intro?: string;
  note?: string;
  /** The words of choices in a select or of radio buttons, by value. */
  options?: Readonly<Record<string, string>>;
  title: string;
}

type WithForm<T> = T & { form: WidgetForm };

/** The lexicon: one page with every term, from A to Z. */
export interface Glossary {
  /** Small calculators that answer under their terms, in the browser. */
  calculators: {
    calendar: CalendarCalculator;
    kekule: KekuleCalculator;
    kurrent: KurrentWriter;
  };
  /** Drawings, lists and switches under the terms, mostly from the demo family. */
  companions: Readonly<Record<CompanionId, CompanionText>>;
  description: string;
  figures: Readonly<Record<GlossaryFigureId, GlossaryFigure>>;
  /** Words the companions share. */
  kit: {
    /** Under a source with words that explain themselves. */
    hint: string;
    /** The switch of an old text: in Kurrent, transcribed. */
    kurrent: readonly string[];
    years: YearWords;
  };
  /** The companions that answer in the browser (`widgets.ts`). */
  widgets: {
    dates: WithForm<DatesTexts>;
    doubling: WithForm<DoublingTexts>;
    kekule: WithForm<Omit<KekuleWidgetTexts, keyof KekuleTexts | "invalid">>;
    kinship: WithForm<KinshipTexts>;
    names: WithForm<NamesTexts>;
    register: WithForm<RegisterTexts>;
    school: WithForm<SchoolTexts>;
    sources: WithForm<SourcesTexts>;
    urahn: WithForm<UrahnTexts>;
  };
  labels: {
    /** Before the terms an article explains, at its end. */
    explained: string;
    /** Before the other names of a term. */
    also: string;
    example: string;
    /** Before where a word comes from or a surprising fact. */
    fact: string;
    /** Heading of the cards at the top. */
    featured: string;
    inUrahn: string;
    /** Names the row of letters that jump to their part of the list. */
    letters: string;
    /** Before the link to a page that explains the term at length. */
    more: string;
    /** Before the links to related terms. */
    see: string;
    /** Heading of the list of terms with a page of their own. */
    pages: string;
    /** Before the link from a term's page back to its entry. */
    entry: string;
  };
  lead: string;
  /** The short name of the page, for links in the footer and lists. */
  nav: string;
  /** The terms with a page of their own (`src/content/term-pages-*.ts`). */
  pages: Readonly<Record<TermPageId, TermPage>>;
  terms: Readonly<Record<GlossaryId, GlossaryTerm>>;
  title: string;
  /** Where to try what the lexicon explains. */
  tryIt: { link: string; text: string };
}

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
  glossary: Glossary;
  guides: {
    description: string;
    /** Under the list of articles: where terms and questions about Urahn are answered. */
    elsewhere: {
      faq: { link: string; text: string };
      glossary: { link: string; text: string };
    };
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
  /** The links at the foot of every page, in three groups with a heading each. */
  footer: { legal: string; product: string; read: string };
  /** The block on the home page that leads to the guides, the lexicon, the news and the questions. */
  more: {
    faq: { link: string; text: string; title: string };
    glossary: { link: string; text: string; title: string };
    guides: { link: string; text: string; title: string };
    news: { link: string; text: string; title: string };
    title: string;
  };
  nav: {
    /** Names the trail of pages above a page's title. */
    crumbs: string;
    download: string;
    faq: string;
    features: string;
    glossary: string;
    guides: string;
    home: string;
    /** The first step of the trail of pages: the home page. */
    homeCrumb: string;
    main: string;
    /** Opens and closes the menu on small screens. */
    menu: string;
    menuClose: string;
    news: string;
    openApp: string;
    /** Names the list of languages. */
    language: string;
    skip: string;
  };
  /** The page "Neu in Urahn": what changed, per version and before it. */
  news: {
    /**
     * The link from a version on the page of all versions to its own page.
     * `{count}` is the number of its changes, `{version}` its number.
     */
    all: { one: string; other: string };
    description: string;
    /**
     * The description of the page of a version. `{headline}` is the gist of
     * its story, `{version}` its number, `{date}` the day of the release.
     */
    detailDescription: string;
    /** The same for the next version, which the web app already has. */
    detailUpcomingDescription: string;
    /** The feed of the versions: its title and the link on the page. */
    feed: { link: string; title: string };
    /** Between the pages of two versions. */
    neighbours: { label: string; newer: string; older: string };
    /**
     * Over what the web app has, before a story is written: opens the list.
     * `{count}` is the number of changes, `{version}` the last version.
     */
    /** On the page of a version, over changes its story has no line for yet. */
    others: string;
    showAll: string;
    /** Beside what the web app has before a story is written. `{version}` is the last version. */
    since: string;
    /** The title of the page of a version: `{version}`, then `{headline}`. */
    detailTitle: string;
    /** Where the next version is named before its release. `{version}` is its number. */
    upcoming: string;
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
