import { beforeEach, describe, expect, it } from "bun:test";

import {
  forgetMorphSource,
  morphKey,
  morphKind,
  setMorphSource,
  useMorphSources,
} from "../morph-sources";

const person = morphKey("persons", "p1");
const register = { address: "persons", record: null };
const profile = { address: "person/p1", record: person };
const family = { address: "families/f1", record: morphKey("families", "f1") };

describe("morphKind", () => {
  beforeEach(() => {
    useMorphSources.setState({}, true);
  });

  it("opens a record out of the page it was pressed on", () => {
    setMorphSource(person, { from: register.address, slot: "register" });
    expect(morphKind(register, profile)).toBe("record-open");
  });

  it("closes a record back into that page", () => {
    setMorphSource(person, { from: register.address, slot: "register" });
    expect(morphKind(profile, register)).toBe("record-close");
  });

  it("is an ordinary page change without a place to open from", () => {
    expect(morphKind(register, profile)).toBeNull();
    expect(morphKind(profile, register)).toBeNull();
  });

  it("is an ordinary page change from any other page", () => {
    setMorphSource(person, { from: register.address, slot: "register" });
    expect(morphKind(family, profile)).toBeNull();
    expect(morphKind(profile, family)).toBeNull();
  });

  it("follows the place that was pressed last", () => {
    setMorphSource(person, { from: register.address, slot: "register" });
    setMorphSource(person, { from: family.address, slot: "children:f1" });
    expect(morphKind(family, profile)).toBe("record-open");
    expect(morphKind(profile, register)).toBeNull();
  });

  it("closes the later of two records that show each other", () => {
    // The family opened the profile; the profile then opens the family.
    setMorphSource(person, { from: family.address, slot: "children" });
    forgetMorphSource(person, family.address);
    setMorphSource(family.record ?? "", { from: profile.address, slot: "kin" });
    expect(morphKind(profile, family)).toBe("record-open");
    expect(morphKind(family, profile)).toBe("record-close");
  });

  it("keeps a place that lies on another page", () => {
    setMorphSource(person, { from: register.address, slot: "register" });
    forgetMorphSource(person, family.address);
    expect(morphKind(profile, register)).toBe("record-close");
  });
});
