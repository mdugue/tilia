import type { Tx } from "@urahn/core";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import { i18n } from "../i18n";
import { confirm } from "../lib/confirm";
import { waitsForSave } from "../state/app";
import { useSteppedChange } from "../state/draft-steps";
import type { Route } from "../state/router";
import { ActionBar } from "./action-bar";
import type { PageAction } from "./action-bar";
import { Page } from "./page";

export interface DraftState<Draft> {
  draft: Draft;
  /** The fields as the record holds them, to mark what differs. */
  saved: Draft;
  patch: (changes: Partial<Draft>) => void;
  /** How many fields differ from the record. */
  changes: number;
  /** Writes the draft as part of the page's save, see `RecordPage`. */
  write: (tx: Tx) => void;
}

/** Two values of a draft field; texts compare without their margins. */
export const sameValue = (a: unknown, b: unknown): boolean =>
  typeof a === "string" && typeof b === "string"
    ? a.trim() === b.trim()
    : JSON.stringify(a) === JSON.stringify(b);

/** How many fields of two drafts differ. */
export const countChanges = <Draft extends object>(
  a: Draft,
  b: Draft
): number => {
  const before = Object.entries(a);
  const after = new Map(Object.entries(b));
  return before.filter(([key, value]) => !sameValue(value, after.get(key)))
    .length;
};

interface DraftOptions<Record, Draft> {
  draftOf: (record: Record) => Draft;
  write: (tx: Tx, record: Record, draft: Draft) => void;
}

/**
 * The fields of a record while its page is edited: a copy that is only
 * written when the page saves. It starts anew whenever the page enters or
 * leaves its edit state (`editing`).
 */
export const useDraft = <Record, Draft extends object>(
  record: Record,
  { draftOf, write }: DraftOptions<Record, Draft>,
  editing: boolean
): DraftState<Draft> => {
  const saved = useMemo(() => draftOf(record), [draftOf, record]);
  const [session, setSession] = useState({
    base: saved,
    draft: saved,
    editing,
  });
  if (session.editing !== editing) {
    setSession({ base: saved, draft: saved, editing });
  } else if (session.base !== saved) {
    // The record changed underneath (a draft action, undo): fields nobody
    // typed in follow it, so the page does not offer to save them back.
    setSession({
      base: saved,
      draft:
        countChanges(session.draft, session.base) === 0 ? saved : session.draft,
      editing,
    });
  }
  const { draft } = session;
  const change = useSteppedChange(session, setSession);
  return {
    changes: countChanges(draft, saved),
    draft,
    patch: (changes) => {
      change(Object.keys(changes).join(","), (current) => ({
        ...current,
        draft: { ...current.draft, ...changes },
      }));
    },
    saved,
    write: (tx) => {
      write(tx, record, draft);
    },
  };
};

interface EditFrameProps {
  title: string;
  crumb: ReactNode;
  subtitle: string;
  actions: readonly PageAction[];
  /** The draft form: nothing in it is stored before Save. */
  children: ReactNode;
}

/**
 * The frame of a page on which a record is entered that does not exist
 * yet (a new person): the header with its actions and the form in a
 * reading column.
 */
export const EditFrame = ({
  title,
  crumb,
  subtitle,
  actions,
  children,
}: EditFrameProps) => (
  <Page
    actions={<ActionBar actions={actions} label={title} />}
    breadcrumb={crumb}
    subtitle={subtitle}
    title={title}
    variant="flush"
  >
    <div className="urahn-scroll urahn-page absolute inset-0">
      <div className="@container mx-auto flex max-w-4xl flex-col px-4 pb-[calc(4rem+env(safe-area-inset-bottom))] md:px-8">
        <form
          aria-label={title}
          className="flex flex-col"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
          }}
        >
          {children}
        </form>
      </div>
    </div>
  </Page>
);

/** Asks before a draft with changes is dropped. */
export const confirmDiscard = async (): Promise<boolean> =>
  await confirm({
    cancelLabel: i18n.t("common:actions.cancel"),
    confirmLabel: i18n.t("registers:record.discard.confirm"),
    description: i18n.t("registers:record.discard.description"),
    destructive: true,
    title: i18n.t("registers:record.discard.title"),
  });

/**
 * Asks before a page with changes is left for `to`, and resolves to
 * whether it may be left now. Leaving drops the changes, with one
 * exception: a record the page itself added is not there without them, so
 * the way to it is to save first. `save` stores the page and leads there.
 */
export const confirmLeaving = async (
  to: Route | null,
  save: (then: Route) => Promise<void>
): Promise<boolean> => {
  const added = to !== null && "id" in to && to.id && waitsForSave(to.id);
  if (!added) {
    return await confirmDiscard();
  }
  const agreed = await confirm({
    cancelLabel: i18n.t("common:actions.cancel"),
    confirmLabel: i18n.t("registers:record.saveFirst.confirm"),
    description: i18n.t("registers:record.saveFirst.description"),
    title: i18n.t("registers:record.saveFirst.title"),
  });
  if (agreed) {
    await save(to);
  }
  return false;
};
