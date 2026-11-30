import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";
import vitest from "ultracite/oxlint/vitest";
import drizzle from "ultracite/oxlint/drizzle";
import shadcn from "ultracite/oxlint/shadcn";
import landmines from "ultracite/oxlint/landmines";
import antiSlop from "ultracite/oxlint/anti-slop";

export default defineConfig({
  env: core.env,
  extends: [core, react, vitest, drizzle, shadcn, landmines, antiSlop],
  ignorePatterns: core.ignorePatterns,
  jsPlugins: [...shadcn.jsPlugins, ...landmines.jsPlugins],
  options: { typeAware: true },
});
