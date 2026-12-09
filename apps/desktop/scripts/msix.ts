// Packs the Windows app into an MSIX package for the Microsoft Store
// (docs/RELEASING.md, "Microsoft Store"). The release runs it on Windows
// right after the installer is built, with the same program: the Store's
// app is the installer's app, which notices the package and leaves updates
// to the Store (`src-tauri/src/packaged.rs`).
//
// The package is not signed: the Store signs it when it is submitted. It is
// written to src-tauri/target/msix/Urahn_<version>_x64.msix.
//
// Run: `bun scripts/msix.ts` from apps/desktop, after `tauri build` on
// Windows (needs makeappx.exe from the Windows SDK).
import { copyFile, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import identityFile from "../msix/identity.json";
import tauriConfig from "../src-tauri/tauri.conf.json";
import { appxManifest, hasIdentity } from "./msix-manifest";

const EXECUTABLE = "Urahn.exe";
const ASSETS = [
  "Square44x44Logo.png",
  "Square150x150Logo.png",
  "StoreLogo.png",
];
const SDK_BIN = "C:\\Program Files (x86)\\Windows Kits\\10\\bin";

const desktop = path.resolve(import.meta.dir, "..");
const target = path.join(desktop, "src-tauri", "target");
const staging = path.join(target, "msix", "package");

/** makeappx.exe of the newest Windows SDK on this machine. */
const findMakeAppx = async (): Promise<string> => {
  const entries = await readdir(SDK_BIN);
  const versions = entries
    .filter((name) => name.startsWith("10."))
    .toSorted((a, b) => b.localeCompare(a, "en", { numeric: true }));
  for (const version of versions) {
    const candidate = path.join(SDK_BIN, version, "x64", "makeappx.exe");
    if (await Bun.file(candidate).exists()) {
      return candidate;
    }
  }
  throw new Error(`makeappx.exe not found under ${SDK_BIN}`);
};

const main = async (): Promise<void> => {
  const identity = {
    name: identityFile.name,
    publisher: identityFile.publisher,
    publisherDisplayName: identityFile.publisherDisplayName,
  };
  if (!hasIdentity(identity)) {
    console.log(
      "::warning::No Store package: msix/identity.json has no identity from Partner Center yet."
    );
    return;
  }
  const { version } = tauriConfig;
  await rm(staging, { force: true, recursive: true });
  await mkdir(path.join(staging, "Assets"), { recursive: true });
  await copyFile(
    path.join(target, "release", EXECUTABLE),
    path.join(staging, EXECUTABLE)
  );
  for (const asset of ASSETS) {
    await copyFile(
      path.join(desktop, "src-tauri", "icons", asset),
      path.join(staging, "Assets", asset)
    );
  }
  await writeFile(
    path.join(staging, "AppxManifest.xml"),
    appxManifest({ executable: EXECUTABLE, identity, version })
  );
  const output = path.join(target, "msix", `Urahn_${version}_x64.msix`);
  const packing = Bun.spawnSync(
    [await findMakeAppx(), "pack", "/o", "/d", staging, "/p", output],
    { stderr: "inherit", stdout: "inherit" }
  );
  if (packing.exitCode !== 0) {
    throw new Error(`makeappx failed with ${packing.exitCode}`);
  }
  console.log(output);
};

await main();
