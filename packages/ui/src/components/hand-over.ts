import { useEffect, useLayoutEffect, useRef } from "react";

type HandOver = () => Promise<void>;

/** The fields on the page that keep their text until they are left. */
const holding = new Set<HandOver>();

/**
 * For a field that gives its text to the page's draft when it is left (a
 * note): the page asks for it too before it saves. A text that Cmd/Ctrl+Z
 * brought back stands in a field nobody is in, so nobody leaves it.
 */
export const useHandOver = (handOver: HandOver): void => {
  const latest = useRef(handOver);
  useLayoutEffect(() => {
    latest.current = handOver;
  });
  useEffect(() => {
    const ask = async () => {
      await latest.current();
    };
    holding.add(ask);
    return () => {
      holding.delete(ask);
    };
  }, []);
};

/** Asks every field for the text it still holds, one after the other. */
export const askForText = async (): Promise<void> => {
  for (const ask of holding) {
    // oxlint-disable-next-line no-await-in-loop -- each is a step of the draft
    await ask();
  }
};
