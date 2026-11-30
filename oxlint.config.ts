import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import drizzle from "ultracite/oxlint/drizzle";
import landmines from "ultracite/oxlint/landmines";
import react from "ultracite/oxlint/react";
import shadcn from "ultracite/oxlint/shadcn";
import vitest from "ultracite/oxlint/vitest";

export default defineConfig({
  env: core.env,
  extends: [core, react, vitest, drizzle, shadcn, landmines, antiSlop],
  ignorePatterns: core.ignorePatterns,
  jsPlugins: [...shadcn.jsPlugins, ...landmines.jsPlugins],
  options: { typeAware: true },
  rules: {
    "landmines-style/no-comments": "off",
  },
});
