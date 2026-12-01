export interface NoteSaver {
  /** The text was typed over, so the same words may be stored once more. */
  edited: () => void;
  /** Stores the text unless it is empty or already taken care of. */
  save: (body: string) => Promise<boolean>;
}

/**
 * Stores the text of one note field. A field hands its text over several
 * times for the same words: when it loses the focus, when its button is
 * pressed and when the page goes away. Only the first of these is stored.
 */
export const createNoteSaver = (
  store: (body: string) => Promise<boolean>
): NoteSaver => {
  // Being stored, or stored and not typed over since.
  let handled: string | null = null;
  return {
    edited: () => {
      handled = null;
    },
    save: async (body) => {
      const next = body.trim();
      if (next === "" || next === handled) {
        return false;
      }
      handled = next;
      const stored = await store(next);
      if (!stored && handled === next) {
        handled = null;
      }
      return stored;
    },
  };
};
