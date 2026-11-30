/** Message of the rejection, or `""` when the promise resolves. */
export const rejectionOf = async (
  promise: Promise<unknown>
): Promise<string> => {
  try {
    await promise;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  return "";
};

export const ignore = (): void => {
  // Deliberately does nothing.
};
