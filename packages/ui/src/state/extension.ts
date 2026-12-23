import type { LucideIcon } from "lucide-react";
import type { ComponentType } from "react";

import { addTexts } from "../i18n";
import type { AddedTexts } from "../i18n";

/*
 * Where an app built on Urahn puts what only it has (D-176). Urahn's own
 * apps add nothing, and shared code knows none of those apps: it shows what
 * stands here, wherever it comes from.
 */

/** A page of the added app, at `#/extra/<id>`, listed among the tools. */
export interface AddedPage {
  id: string;
  icon: LucideIcon;
  /** The i18n key of its name: "atelier:leads.title". */
  label: string;
  Page: ComponentType;
}

export interface AppExtension {
  texts: AddedTexts;
  pages: readonly AddedPage[];
  /** A section on a person's page, while it is read. */
  PersonSection?: ComponentType<{ personId: string }>;
  /** A section of the settings, before Urahn's own. */
  SettingsSection?: ComponentType;
}

let extension: AppExtension | null = null;

/** Called once by the app that brings an extension, before it renders. */
export const extendApp = (added: AppExtension): void => {
  extension = added;
  addTexts(added.texts);
};

export const addedPages = (): readonly AddedPage[] => extension?.pages ?? [];

export const addedPage = (id: string | undefined): AddedPage | undefined =>
  addedPages().find((page) => page.id === id);

/** The sections it adds to pages of Urahn. */
export const addedSections = (): Pick<
  AppExtension,
  "PersonSection" | "SettingsSection"
> => extension ?? {};
