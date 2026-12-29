/** Runs ffmpeg, which overwrites its output and says only what goes wrong. */
export const ffmpeg = async (args: readonly string[]): Promise<void> => {
  const child = Bun.spawn(["ffmpeg", "-y", "-loglevel", "error", ...args], {
    stderr: "inherit",
  });
  if ((await child.exited) !== 0) {
    throw new Error("ffmpeg failed.");
  }
};
