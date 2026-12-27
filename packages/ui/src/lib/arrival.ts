/*
 * Somebody may be on their way into a view that is just being drawn
 * (`views/tree/flight.ts`). What is heavy and not needed for the first
 * picture, like the ground of a map, waits until they are there.
 */

let arrival: Promise<null> | null = null;

/** Says that somebody is on their way; what it returns, that they are there. */
export const beginArrival = (): (() => void) => {
  const { promise, resolve } = Promise.withResolvers<null>();
  arrival = promise;
  return () => {
    if (arrival === promise) {
      arrival = null;
    }
    resolve(null);
  };
};

/** Resolves at once where nobody is on their way. */
export const whenArrived = async (): Promise<void> => {
  const awaited = arrival;
  if (awaited) {
    await awaited;
    // Somebody may have set off again meanwhile.
    await whenArrived();
  }
};
