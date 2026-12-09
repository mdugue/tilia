import { describe, expect, test } from "bun:test";

import tauriConfig from "../../src-tauri/tauri.conf.json";
import {
  appxManifest,
  fileTypesOf,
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
    fileTypes: fileTypesOf(tauriConfig.bundle.fileAssociations),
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
    for (const association of tauriConfig.bundle.fileAssociations) {
      const [extension] = association.ext;
      expect(manifest).toContain(
        `<uap:FileTypeAssociation Name="${extension}">`
      );
      expect(manifest).toContain(`<uap:FileType>.${extension}</uap:FileType>`);
    }
  });

  test("names every language of the app", () => {
    expect(manifest).toContain('<Resource Language="de-DE" />');
    expect(manifest).toContain('<Resource Language="pt-BR" />');
  });
});
