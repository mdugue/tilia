/**
 * The manifest of the MSIX package that goes to the Microsoft Store
 * (docs/RELEASING.md, "Microsoft Store"). Pure, so it can be tested
 * without Windows; `msix.ts` writes it and packs the package.
 */
import { LOCALES } from "@urahn/core";
import type { Locale } from "@urahn/core";

export interface StoreIdentity {
  /** Package/Identity/Name from Partner Center. */
  name: string;
  /** Package/Identity/Publisher from Partner Center, `CN=…`. */
  publisher: string;
  /** Package/Properties/PublisherDisplayName from Partner Center. */
  publisherDisplayName: string;
}

/** A file type a double-click opens: `.urahn`, `.ged`, … */
export interface FileType {
  /** Lower-case, unique in the package. */
  name: string;
  label: string;
  extensions: readonly string[];
}

export interface ManifestOptions {
  identity: StoreIdentity;
  fileTypes: readonly FileType[];
  /** The app's version, as in tauri.conf.json (`0.3.0`). */
  version: string;
  /** The file name of the app's program in the package. */
  executable: string;
}

/** The types of `bundle.fileAssociations` in tauri.conf.json. */
export const fileTypesOf = (
  associations: readonly { ext: readonly string[]; description?: string }[]
): FileType[] =>
  associations.map((association) => ({
    extensions: association.ext.map((extension) => `.${extension}`),
    label: association.description ?? association.ext.join(", "),
    name: association.ext[0] ?? "",
  }));

/** The app's languages (`LOCALES`) as the Store names them. */
const STORE_LANGUAGE: Record<Locale, string> = {
  de: "de-DE",
  en: "en-US",
  es: "es-ES",
  fr: "fr-FR",
  pt: "pt-BR",
};

const SEMVER = /^(?<major>\d+)\.(?<minor>\d+)\.(?<patch>\d+)$/u;

/**
 * The Store wants four numbers and the last one 0: `0.3.0` is `0.3.0.0`.
 * A version with a suffix (`0.3.0-beta.1`) cannot be told apart there.
 */
export const msixVersion = (version: string): string => {
  const parts = SEMVER.exec(version)?.groups;
  if (!parts) {
    throw new Error(`The Store cannot take the version "${version}"`);
  }
  return `${parts.major}.${parts.minor}.${parts.patch}.0`;
};

/** Whether Partner Center has given the package its identity yet. */
export const hasIdentity = (identity: StoreIdentity): boolean =>
  identity.name !== "" &&
  identity.publisher.startsWith("CN=") &&
  identity.publisherDisplayName !== "";

const escapeXml = (text: string): string =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const fileTypeAssociation = (type: FileType): string =>
  [
    `        <uap:Extension Category="windows.fileTypeAssociation">`,
    `          <uap:FileTypeAssociation Name="${escapeXml(type.name)}">`,
    `            <uap:DisplayName>${escapeXml(type.label)}</uap:DisplayName>`,
    `            <uap:SupportedFileTypes>`,
    ...type.extensions.map(
      (extension) =>
        `              <uap:FileType>${escapeXml(extension)}</uap:FileType>`
    ),
    `            </uap:SupportedFileTypes>`,
    `          </uap:FileTypeAssociation>`,
    `        </uap:Extension>`,
  ].join("\n");

/**
 * A desktop app with full trust: it runs as the installer's app does, with
 * the same program. A file it is asked to open comes as an argument, as
 * after a double-click with the installer's app (`opened.rs`).
 */
export const appxManifest = ({
  executable,
  fileTypes,
  identity,
  version,
}: ManifestOptions): string => `<?xml version="1.0" encoding="utf-8"?>
<Package
  xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
  IgnorableNamespaces="uap rescap">
  <Identity
    Name="${escapeXml(identity.name)}"
    Publisher="${escapeXml(identity.publisher)}"
    Version="${msixVersion(version)}"
    ProcessorArchitecture="x64" />
  <Properties>
    <DisplayName>Urahn</DisplayName>
    <PublisherDisplayName>${escapeXml(identity.publisherDisplayName)}</PublisherDisplayName>
    <Logo>Assets\\StoreLogo.png</Logo>
  </Properties>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.17763.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>
  <Resources>
${LOCALES.map((locale) => `    <Resource Language="${STORE_LANGUAGE[locale]}" />`).join("\n")}
  </Resources>
  <Applications>
    <Application Id="Urahn" Executable="${escapeXml(executable)}" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements
        DisplayName="Urahn"
        Description="Urahn"
        BackgroundColor="transparent"
        Square150x150Logo="Assets\\Square150x150Logo.png"
        Square44x44Logo="Assets\\Square44x44Logo.png" />
      <Extensions>
${fileTypes.map(fileTypeAssociation).join("\n")}
      </Extensions>
    </Application>
  </Applications>
  <Capabilities>
    <rescap:Capability Name="runFullTrust" />
  </Capabilities>
</Package>
`;
