/** Resolves after `ms` milliseconds. */
export const delay = async (ms: number): Promise<void> => {
  const { promise, resolve } = Promise.withResolvers<null>();
  setTimeout(resolve, ms, null);
  await promise;
};
