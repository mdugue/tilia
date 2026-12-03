import { describe, expect, test } from "bun:test";

import { licenseNotices } from "../licenses";

const WEB_APP = new URL("../../../../apps/web", import.meta.url).pathname;

describe("licence notices", () => {
  test("name what the web app is built from, with the licence texts", async () => {
    const notices = await licenseNotices({ appFolder: WEB_APP });
    // Direct and indirect dependencies, each with the licence it names.
    expect(notices).toMatch(/^react \S+ \(MIT\)$/mu);
    expect(notices).toMatch(/^maplibre-gl \S+ \(BSD-3-Clause\)$/mu);
    expect(notices).toMatch(/^@mapbox\/point-geometry \S+ \(ISC\)$/mu);
    expect(notices).toContain("Permission is hereby granted, free of charge");
    expect(notices).toContain("SIL OPEN FONT LICENSE");
  });

  test("leave out our own packages and what only the build needs", async () => {
    const notices = await licenseNotices({ appFolder: WEB_APP });
    expect(notices).not.toMatch(/^@urahn\//mu);
    expect(notices).not.toMatch(/^tree-utile /mu);
    expect(notices).not.toMatch(/^vite /mu);
  });
});
