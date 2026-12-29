import { describe, expect, test } from "bun:test";

import { displayName, primaryName, withNameScript } from "../../snapshot";
import { searchTree } from "../../store/search";
import { exportGedcom } from "../index.ts";
import { formatNameValue, parseNameValue } from "../shared/names.ts";
import { fixedNow, importText } from "./helpers.ts";

const withoutStamps = (value: string) =>
  value.replaceAll(/^1 _?UID .*\n/gmu, "");

const HEADER_7 = "0 HEAD\n1 GEDC\n2 VERS 7.0\n";
const HEADER_5 = "0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n";

const KONG_7 = `${HEADER_7}0 @I1@ INDI
1 NAME /孔/德庸
2 GIVN 德庸
2 SURN 孔
2 TRAN /Kǒng/ Déyōng
3 GIVN Déyōng
3 SURN Kǒng
3 LANG zh-pinyin
1 SEX M
0 TRLR
`;

const NAGY_5 = `${HEADER_5}0 @I1@ INDI
1 NAME /Nagy/ Imre
0 @I2@ INDI
1 NAME /Müller/ sen.
0 @I3@ INDI
1 NAME /王/小明
2 ROMN /Wang/ Xiaoming
3 TYPE pinyin
2 FONE ワン シャオミン
3 TYPE kana
0 TRLR
`;

describe("names written family name first", () => {
  test("the value says which comes first", () => {
    expect(parseNameValue("/孔/德庸")).toEqual({
      given: "德庸",
      suffix: null,
      surname: "孔",
      surnameFirst: true,
    });
    expect(parseNameValue("/Nagy/ Imre")).toMatchObject({
      given: "Imre",
      surnameFirst: true,
    });
    expect(parseNameValue("/Müller/ sen.")).toMatchObject({
      given: null,
      suffix: "sen.",
      surnameFirst: false,
    });
    expect(parseNameValue("Anna /Meier/")).toMatchObject({
      given: "Anna",
      surnameFirst: false,
    });
  });

  test("the value is written in that order, without a space in CJK", () => {
    expect(
      formatNameValue({ given: "德庸", surname: "孔", surnameFirst: true })
    ).toBe("/孔/德庸");
    expect(
      formatNameValue({ given: "Imre", surname: "Nagy", surnameFirst: true })
    ).toBe("/Nagy/ Imre");
  });

  test("import keeps the given name out of the suffix", async () => {
    const { snapshot } = await importText(NAGY_5);
    const names = [...snapshot.persons.keys()].map((id) =>
      primaryName(snapshot, id)
    );
    expect(names[0]).toMatchObject({
      given: "Imre",
      suffix: null,
      surname: "Nagy",
      surnameFirst: true,
    });
    expect(names[1]).toMatchObject({ suffix: "sen.", surnameFirst: false });
    expect(names[2]).toMatchObject({
      given: "小明",
      surname: "王",
      surnameFirst: true,
    });
  });

  test("names are shown in their own order", async () => {
    const { snapshot } = await importText(NAGY_5);
    const [nagy = "", , wang = ""] = snapshot.persons.keys();
    expect(displayName(snapshot, nagy)).toBe("Nagy Imre");
    expect(displayName(snapshot, nagy, "surname-first")).toBe("Nagy Imre");
    expect(displayName(snapshot, wang)).toBe("王小明");
    expect(displayName(snapshot, wang, "short")).toBe("王小明");
  });
});

describe("names in other scripts", () => {
  test("GEDCOM 7 TRAN becomes a form of the name", async () => {
    const { snapshot, report } = await importText(KONG_7);
    const [id] = snapshot.persons.keys();
    const name = primaryName(snapshot, id ?? "");
    expect(name).toMatchObject({
      extensions: null,
      given: "德庸",
      surname: "孔",
      surnameFirst: true,
    });
    expect(name?.forms).toEqual([
      {
        given: "Déyōng",
        language: "zh-pinyin",
        nickname: null,
        prefix: null,
        suffix: null,
        surname: "Kǒng",
        surnameFirst: true,
        surnamePrefix: null,
      },
    ]);
    expect(report.preservedTags).not.toHaveProperty("TRAN");
  });

  test("5.5.1 ROMN and FONE keep their method", async () => {
    const { snapshot } = await importText(NAGY_5);
    const wang = [...snapshot.persons.keys()][2] ?? "";
    expect(primaryName(snapshot, wang)?.forms).toMatchObject([
      {
        given: "Xiaoming",
        language: "zh-Latn-pinyin",
        method: "pinyin",
        origin: "romanized",
        surname: "Wang",
      },
      {
        given: "ワン シャオミン",
        language: "ja-Kana",
        method: "kana",
        origin: "phonetic",
      },
    ]);
  });

  test("the setting shows the Latin form", async () => {
    const { snapshot } = await importText(KONG_7);
    const [id = ""] = snapshot.persons.keys();
    expect(displayName(snapshot, id)).toBe("孔德庸");
    const latin = withNameScript(snapshot, "latin");
    expect(displayName(latin, id)).toBe("Kǒng Déyōng");
    expect(displayName(latin, id, "short")).toBe("Kǒng Déyōng");
  });

  test("search and phonetics find a name by its Latin form", async () => {
    const { snapshot, store } = await importText(KONG_7);
    const [id = ""] = snapshot.persons.keys();
    expect(primaryName(snapshot, id)?.cologneSurname).not.toBe("");
    const hits = await searchTree(store.adapter, "Deyong");
    expect(hits.map((hit) => hit.id)).toContain(id);
    const characters = await searchTree(store.adapter, "孔");
    expect(characters.map((hit) => hit.id)).toContain(id);
  });

  test("7.0 writes TRAN, 5.5.1 ROMN with the method or _TRAN", async () => {
    const { snapshot } = await importText(KONG_7);
    const modern = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(modern.text).toContain(
      "1 NAME /孔/德庸\n2 GIVN 德庸\n2 SURN 孔\n2 TRAN /Kǒng/ Déyōng\n3 LANG zh-pinyin\n"
    );
    const legacy = exportGedcom(snapshot, { now: fixedNow, version: "5.5.1" });
    expect(legacy.text).toContain(
      "2 ROMN /Kǒng/ Déyōng\n3 TYPE pinyin\n3 _LANG zh-pinyin\n"
    );
  });

  test("both versions read back what they wrote", async () => {
    for (const source of [KONG_7, NAGY_5]) {
      const first = await importText(source);
      for (const version of ["7.0", "5.5.1"] as const) {
        const { text } = exportGedcom(first.snapshot, {
          now: fixedNow,
          version,
        });
        const again = await importText(text);
        const written = exportGedcom(again.snapshot, {
          now: fixedNow,
          version,
        }).text;
        expect(withoutStamps(written)).toBe(withoutStamps(text));
      }
    }
  });
});

describe("names whose order the pieces tell", () => {
  test("a short given name is not taken for a roman numeral", () => {
    expect(parseNameValue("/Wang/ Xi")).toMatchObject({
      given: "Xi",
      surnameFirst: true,
    });
    expect(parseNameValue("/Müller/ III")).toMatchObject({
      given: null,
      suffix: "III",
    });
  });

  test.each([null, "jr."])(
    "a family name first behind a title comes back the same (suffix %p)",
    async (suffix) => {
      const file = `${HEADER_7}0 @I1@ INDI
1 NAME Dr. /Nagy/ Imre${suffix ? ` ${suffix}` : ""}
2 NPFX Dr.
2 GIVN Imre
2 SURN Nagy
${suffix ? `2 NSFX ${suffix}\n` : ""}0 TRLR
`;
      const { snapshot } = await importText(file);
      const [id] = snapshot.persons.keys();
      expect(primaryName(snapshot, id ?? "")).toMatchObject({
        given: "Imre",
        prefix: "Dr.",
        suffix,
        surname: "Nagy",
        surnameFirst: true,
      });
    }
  );

  test("a surname prefix before the slash is not a given name", async () => {
    const { snapshot } = await importText(
      `${HEADER_5}0 @I1@ INDI\n1 NAME Karl von /Thal/\n2 SPFX von\n0 TRLR\n`
    );
    expect(exportGedcom(snapshot, { version: "5.5.1" }).text).toContain(
      "1 NAME Karl /von Thal/\n"
    );
  });
});

describe("a NAME without a name", () => {
  test.each([
    "2 ROMN Taro /Yamada/\n3 TYPE romaji\n",
    "2 _RUFNAME Hans\n",
    "2 _DATE 1900\n",
  ])("is kept for what stands below it: %j", async (below) => {
    const { report, snapshot } = await importText(
      `${HEADER_5}0 @I1@ INDI\n1 NAME //\n${below}0 TRLR\n`
    );
    const { text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(text).toContain(`1 NAME\n${below}`);
    expect(report.preservedTags).toEqual({});
  });

  test("pieces written without a value make no name", async () => {
    const { report, snapshot } = await importText(
      `${HEADER_5}0 @I1@ INDI\n1 NAME //\n2 GIVN\n2 SURN \n0 TRLR\n`
    );
    expect(snapshot.names.size).toBe(0);
    expect(report.preservedTags).toEqual({});
  });
});
