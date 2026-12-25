import { describe, expect, it } from "bun:test";

import {
  drillKind,
  leaveDrill,
  setDrill,
  spendDrill,
  useDrill,
} from "../morph-sources";
import { navigationKind } from "../router";

const FIGURE = {
  field: "sex",
  from: "#/numbers",
  slot: "Frauen",
  to: "#/family/list",
};

describe("drillKind", () => {
  it("opens towards the register and closes on the way back", () => {
    setDrill(FIGURE);
    expect(drillKind("#/numbers", "#/family/list")).toBe("drill-open");
    expect(drillKind("#/family/list", "#/numbers")).toBe("drill-close");
  });

  it("is deeper and back up, whatever the sections", () => {
    const numbers = { view: "numbers" } as const;
    const persons = { mode: "list", view: "family" } as const;
    expect(navigationKind(numbers, persons, false, "drill-open")).toBe(
      "nav-forward"
    );
    expect(navigationKind(persons, numbers, false, "drill-close")).toBe(
      "nav-back"
    );
  });

  it("is forgotten on any other way away from either page", () => {
    setDrill(FIGURE);
    expect(drillKind("#/family/list", "#/places")).toBeNull();
    leaveDrill("#/family/list");
    expect(useDrill.getState().mark).toBeNull();
  });

  it("stays between other pages", () => {
    setDrill(FIGURE);
    leaveDrill("#/overview");
    expect(useDrill.getState().mark?.slot).toBe("Frauen");
  });

  it("leads back once, then is plain navigation again", () => {
    setDrill(FIGURE);
    expect(drillKind("#/family/list", "#/numbers")).toBe("drill-close");
    spendDrill();
    expect(useDrill.getState().mark?.slot).toBe("Frauen");
    expect(drillKind("#/numbers", "#/family/list")).toBeNull();
    leaveDrill("#/numbers");
    expect(useDrill.getState().mark).toBeNull();
  });
});
