import { readdir } from "node:fs/promises";
import path from "node:path";

const SOURCE_FILE = /\.(?:ts|tsx|mts|js|jsx)$/u;

/** Tests and their helpers: what the rules for production code leave out. */
const isExempt = (file: string): boolean =>
  /\.test\.tsx?$/u.test(file) ||
  file.includes("/__tests__/") ||
  file.includes("/testing/") ||
  file.includes("/node_modules/");

const stripComments = (source: string): string =>
  source.replaceAll(/\/\*[\s\S]*?\*\//gu, "").replaceAll(/^\s*\/\/.*$/gmu, "");

/**
 * Every production source file under a folder, by its path from there
 * (with forward slashes), without its comments. For tests that hold a
 * rule about what code may do where.
 */
export const readProductionSources = async (
  folder: string
): Promise<Map<string, string>> => {
  const entries = await readdir(folder, { recursive: true }).catch(() => []);
  const files = entries
    .map((entry) => entry.split(path.sep).join("/"))
    .filter((file) => SOURCE_FILE.test(file) && !isExempt(`/${file}`));
  const texts = await Promise.all(
    files.map(async (file) => await Bun.file(path.join(folder, file)).text())
  );
  return new Map(
    files.map((file, index) => [file, stripComments(texts[index] ?? "")])
  );
};
