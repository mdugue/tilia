import { createLocalStorage } from "@ui-sdk/core";
import type { StoryAdjustments, StoryPart, StoryStyle } from "@urahn/core";
import { useEffect } from "react";
import { create } from "zustand";

import { useHistory } from "../../state/history";

/**
 * How the reader wants the book told: the whole book's style and what they
 * changed in single lives. Kept per project on this device (prototype; a
 * later version writes it into the project).
 */
export interface BookText {
  style: StoryStyle & { numbers?: boolean };
  lives: Record<string, StoryAdjustments>;
}

const EMPTY: BookText = { lives: {}, style: {} };
const STORAGE_PREFIX = "urahn.book.";

interface BookTextState {
  projectId: string | null;
  text: BookText;
}

const useBookTextStore = create<BookTextState>(() => ({
  projectId: null,
  text: EMPTY,
}));

const isBookText = (value: unknown): value is BookText =>
  typeof value === "object" &&
  value !== null &&
  "style" in value &&
  "lives" in value &&
  typeof value.style === "object" &&
  typeof value.lives === "object";

const read = (projectId: string): BookText => {
  try {
    const raw = createLocalStorage(STORAGE_PREFIX + projectId).get();
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isBookText(parsed) ? parsed : EMPTY;
  } catch {
    return EMPTY;
  }
};

const write = (change: (text: BookText) => BookText): void => {
  const { projectId, text } = useBookTextStore.getState();
  const next = change(text);
  useBookTextStore.setState({ text: next });
  if (projectId) {
    createLocalStorage(STORAGE_PREFIX + projectId).set(JSON.stringify(next));
  }
};

/** The book's text settings of the open project. */
export const useBookText = (): BookText => {
  const projectId = useHistory((state) => state.projectId);
  useEffect(() => {
    if (useBookTextStore.getState().projectId !== projectId) {
      useBookTextStore.setState({
        projectId,
        text: projectId ? read(projectId) : EMPTY,
      });
    }
  }, [projectId]);
  return useBookTextStore((state) => state.text);
};

export const setBookStyle = (style: BookText["style"]): void => {
  write((text) => ({ ...text, style: { ...text.style, ...style } }));
};

const adjustLife = (
  personId: string,
  change: (life: StoryAdjustments) => StoryAdjustments
): void => {
  write((text) => ({
    ...text,
    lives: { ...text.lives, [personId]: change(text.lives[personId] ?? {}) },
  }));
};

/** Keeps another wording for one sentence of a life. */
export const pickWording = (
  personId: string,
  picks: Record<string, number>
): void => {
  adjustLife(personId, (life) => ({
    ...life,
    picks: { ...life.picks, ...picks },
  }));
};

/** Leaves a sentence out of the book, or takes it back in. */
export const toggleSentence = (personId: string, key: string): void => {
  adjustLife(personId, (life) => {
    const hidden = new Set(life.hidden);
    if (hidden.has(key)) {
      hidden.delete(key);
    } else {
      hidden.add(key);
    }
    return { ...life, hidden: [...hidden] };
  });
};

/** A paragraph in the reader's own words; empty text gives it back. */
export const writeParagraph = (
  personId: string,
  part: StoryPart,
  text: string
): void => {
  adjustLife(personId, (life) => {
    const own = Object.fromEntries(
      Object.entries(life.own ?? {}).filter(([key]) => key !== part)
    );
    const written = text.trim();
    return {
      ...life,
      own: written === "" ? own : { ...own, [part]: written },
    };
  });
};

/** Everything the reader changed in one life, gone again. */
export const resetLife = (personId: string): void => {
  write((text) => {
    const lives = Object.fromEntries(
      Object.entries(text.lives).filter(([id]) => id !== personId)
    );
    return { ...text, lives };
  });
};
