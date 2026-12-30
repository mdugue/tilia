import { useEffect, useEffectEvent } from "react";

type HandOver = () => Promise<void>;

/** The fields on the page that keep their text until they are left. */
const holding = new Set<HandOver>();

/**
 * For a field that keeps its text until it is left (a note, a page number):
 * what it returns goes to `onBlur`, and the page asks for the text too
 * before it saves. A text that Cmd/Ctrl+Z brought back stands in a field
 * nobody is in, so nobody leaves it.
 */
export const useHandOver = (handOver: HandOver): (() => void) => {
  const latest = useEffectEvent(handOver);
  useEffect(() => {
    const ask = async () => {
      await latest();
    };
    holding.add(ask);
    return () => {
      holding.delete(ask);
    };
  }, []);
  return () => {
    void handOver();
  };
};

/** Asks every field for the text it still holds, one after the other. */
export const askForText = async (): Promise<void> => {
  for (const ask of holding) {
    // oxlint-disable-next-line no-await-in-loop -- each is a step of the draft
    await ask();
  }
};
