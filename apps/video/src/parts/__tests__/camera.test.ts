import { describe, expect, test } from "bun:test";

import { TUTORIALS } from "../../videos";
import { cameraProblems, planCamera, viewAt } from "../camera";
import { langsOf, plan } from "../tutorial";

const cases = TUTORIALS.flatMap((tutorial) =>
  langsOf(tutorial).map((lang) => ({ lang, tutorial }))
);

describe("camera", () => {
  test.each(
    cases.map(
      ({ lang, tutorial }) =>
        [`${tutorial.id} ${lang}`, tutorial, lang] as const
    )
  )("%s keeps the rules", (_name, tutorial, lang) => {
    const { at, marks } = plan(tutorial, lang);
    expect(cameraProblems(tutorial.shots(at), marks.viewport)).toEqual([]);
  });

  test("moves without a jump", () => {
    for (const { lang, tutorial } of cases) {
      const { at, marks } = plan(tutorial, lang);
      const camera = planCamera(tutorial.shots(at), marks.viewport);
      let before = viewAt(camera, 0);
      for (let frame = 1; frame < marks.duration * 30; frame += 1) {
        const view = viewAt(camera, frame / 30);
        // Never more than a fortieth of the video in one frame.
        expect(Math.hypot(view.x - before.x, view.y - before.y)).toBeLessThan(
          48
        );
        expect(Math.abs(Math.log(view.z / before.z))).toBeLessThan(0.05);
        before = view;
      }
    }
  });
});
