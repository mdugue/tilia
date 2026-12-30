import { describe, expect, test } from "bun:test";

import { readSections } from "../../scripts/changes";
import { changelogSections, parseChangelog, parseCommits } from "../changes";
import { CHANGES_DE } from "../content/changes-de";
import { storySections } from "../stories";

const SECTIONS = changelogSections([
  { section: "New", type: "feat" },
  { section: "Fixed", type: "fix" },
  { section: "Faster", type: "perf" },
  { hidden: true, section: "Inside", type: "refactor" },
]);

const CHANGELOG = `# Changelog

## [0.3.0](https://github.com/mdugue/tilia/compare/v0.2.0...v0.3.0) (2026-12-20)


### ⚠ BREAKING CHANGES

* old projects need a fresh import

### New

* step-parents on a person's profile ([#61](https://github.com/mdugue/tilia/issues/61)) ([abc1234](https://github.com/mdugue/tilia/commit/abc1234def))
* **tree:** a smaller fan ([#70](https://github.com/mdugue/tilia/issues/70)) ([def5678](https://github.com/mdugue/tilia/commit/def5678abc))


### Fixed

* the video "Open a GEDCOM file" shows the new start ([#66](https://github.com/mdugue/tilia/issues/66)) ([4771f0a](https://github.com/mdugue/tilia/commit/4771f0a))

## 0.2.1 (2026-12-10)

### Fixed

* a fix without a pull request ([1234567](https://github.com/mdugue/tilia/commit/1234567))
* a fix that closes an issue ([#72](https://github.com/mdugue/tilia/issues/72)) ([89abcde](https://github.com/mdugue/tilia/commit/89abcde)), closes [#12](https://github.com/mdugue/tilia/issues/12)
`;

describe("the changelog", () => {
  test("gives every version with its day and its changes by kind", () => {
    const releases = parseChangelog(CHANGELOG, SECTIONS);
    expect(releases.map((release) => release.version)).toEqual([
      "0.3.0",
      "0.2.1",
    ]);
    expect(releases[0]?.date).toBe("2026-12-20");
    expect(releases[0]?.changes).toEqual([
      { kind: "feat", pr: 61, text: "step-parents on a person's profile" },
      { kind: "feat", pr: 70, text: "a smaller fan" },
      {
        kind: "fix",
        pr: 66,
        text: 'the video "Open a GEDCOM file" shows the new start',
      },
    ]);
    expect(releases[1]?.changes).toEqual([
      { kind: "fix", text: "a fix without a pull request" },
      { kind: "fix", pr: 72, text: "a fix that closes an issue" },
    ]);
  });

  test("leaves out sections a user does not see", () => {
    const releases = parseChangelog(CHANGELOG, SECTIONS);
    const texts = releases.flatMap((release) =>
      release.changes.map((change) => change.text)
    );
    expect(texts).not.toContain("old projects need a fresh import");
  });

  test("reads its headings from the release-please configuration", async () => {
    const sections = await readSections();
    expect(sections).toMatchObject({ Fixed: "fix", New: "feat" });
    expect(Object.values(sections)).not.toContain("refactor");
  });
});

describe("the commits since the last version", () => {
  test("give the changes a user notices, with their pull request", () => {
    const changes = parseCommits(
      [
        "feat: undo and redo with Cmd/Ctrl+Z everywhere (#63)\n\nCo-authored-by: Claude",
        "fix(desktop): the Photos library on the Mac (#67)",
        "feat!: a new project file (#71)",
        "chore(video): four more videos (#51)",
        "feat(atelier): a search in old newspapers (#72)",
        'Revert "feat(atelier): a search in old newspapers (#72)" (#74)',
        "docs(site): a picture for every article (#49)",
        "Merge something old",
        "perf: a faster register",
        'Revert "feat: a smaller fan (#70)" (#73)',
      ],
      { ...SECTIONS, "Taken back": "revert" }
    );
    expect(changes).toEqual([
      {
        kind: "feat",
        pr: 63,
        text: "undo and redo with Cmd/Ctrl+Z everywhere",
      },
      { kind: "fix", pr: 67, text: "the Photos library on the Mac" },
      { kind: "feat", pr: 71, text: "a new project file" },
      { kind: "perf", text: "a faster register" },
      { kind: "revert", pr: 73, text: "a smaller fan" },
    ]);
  });

  test("are grouped new first, then fixed", () => {
    const { groups } = storySections(
      undefined,
      parseCommits(
        ["fix: one (#1)", "feat: two (#2)", "fix: three (#3)"],
        SECTIONS
      )
    );
    expect(groups.map((group) => group.kind)).toEqual(["feat", "fix"]);
    expect(groups[1]?.changes.map((change) => change.pr)).toEqual([1, 3]);
  });
});

test("German lines end without a full stop, as the English ones do", () => {
  for (const line of Object.values(CHANGES_DE)) {
    expect(line.endsWith(".")).toBe(false);
  }
});
