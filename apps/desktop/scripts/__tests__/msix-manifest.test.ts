import { describe, expect, test } from "bun:test";

import tauriConfig from "../../src-tauri/tauri.conf.json";
import {
  appxManifest,
  FILE_TYPES,
  hasIdentity,
  msixVersion,
} from "../msix-manifest";

const IDENTITY = {
  name: "Urahn.Urahn",
  publisher: "CN=00000000-0000-0000-0000-000000000000",
  publisherDisplayName: "Urahn & Co",
};

describe("msixVersion", () => {
  test("adds the fourth number the Store wants", () => {
    expect(msixVersion("0.3.0")).toBe("0.3.0.0");
    expect(msixVersion("12.40.7")).toBe("12.40.7.0");
  });

  test("refuses what the Store cannot order", () => {
    expect(() => msixVersion("0.3.0-beta.1")).toThrow();
    expect(() => msixVersion("0.3")).toThrow();
  });
});

describe("hasIdentity", () => {
  test("needs all three values from Partner Center", () => {
    expect(hasIdentity(IDENTITY)).toBe(true);
    expect(hasIdentity({ ...IDENTITY, name: "" })).toBe(false);
    expect(hasIdentity({ ...IDENTITY, publisher: "Urahn" })).toBe(false);
    expect(hasIdentity({ ...IDENTITY, publisherDisplayName: "" })).toBe(false);
  });
});

describe("appxManifest", () => {
  const manifest = appxManifest({
    executable: "Urahn.exe",
    identity: IDENTITY,
    version: "0.3.0",
  });

  test("names the package as Partner Center does", () => {
    expect(manifest).toContain('Name="Urahn.Urahn"');
    expect(manifest).toContain(`Publisher="${IDENTITY.publisher}"`);
    expect(manifest).toContain('Version="0.3.0.0"');
    expect(manifest).toContain(
      "<PublisherDisplayName>Urahn &amp; Co</PublisherDisplayName>"
    );
  });

  test("runs the program with full trust", () => {
    expect(manifest).toContain('Executable="Urahn.exe"');
    expect(manifest).toContain('EntryPoint="Windows.FullTrustApplication"');
    expect(manifest).toContain('<rescap:Capability Name="runFullTrust" />');
  });

  test("opens the same files as the installer's app", () => {
    const associated = tauriConfig.bundle.fileAssociations.flatMap(
      (association) => association.ext.map((extension) => `.${extension}`)
    );
    const packaged: string[] = FILE_TYPES.flatMap((type) => type.extensions);
    expect(packaged).toEqual(associated);
    for (const extension of associated) {
      expect(manifest).toContain(`<uap:FileType>${extension}</uap:FileType>`);
    }
  });
});
