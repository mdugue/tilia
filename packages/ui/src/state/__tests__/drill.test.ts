import { describe, expect, it } from "bun:test";

import { drillKind, setDrill, useDrill } from "../morph-sources";

describe("drillKind", () => {
  it("opens towards the register and closes on the way back", () => {
    setDrill({ from: "#/numbers", slot: "Frauen", to: "#/persons" });
    expect(drillKind("#/numbers", "#/persons")).toBe("drill-open");
    expect(drillKind("#/persons", "#/numbers")).toBe("drill-close");
  });

  it("forgets the figure on any other way away", () => {
    setDrill({ from: "#/numbers", slot: "Frauen", to: "#/persons" });
    expect(drillKind("#/persons", "#/families")).toBeNull();
    expect(useDrill.getState().mark).toBeNull();
    expect(drillKind("#/families", "#/persons")).toBeNull();
  });

  it("leaves the figure alone between other pages", () => {
    setDrill({ from: "#/numbers", slot: "Frauen", to: "#/persons" });
    expect(drillKind("#/overview", "#/places")).toBeNull();
    expect(useDrill.getState().mark?.slot).toBe("Frauen");
  });
});
