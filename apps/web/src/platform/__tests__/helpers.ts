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

/** The error a promise rejects with. */
export const errorOf = async (promise: Promise<unknown>): Promise<Error> => {
  try {
    await promise;
  } catch (error) {
    if (error instanceof Error) {
      return error;
    }
  }
  throw new Error("expected a rejection with an Error");
};
