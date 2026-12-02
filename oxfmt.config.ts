import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  // Installed skills (`skills-lock.json`) stay as their authors wrote them.
  ignorePatterns: [...(ultracite.ignorePatterns ?? []), ".agents/**"],
});
