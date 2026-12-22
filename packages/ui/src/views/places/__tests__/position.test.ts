import { describe, expect, test } from "bun:test";

import { parsePosition, positionText } from "../position";

const FREITAL = { lat: 51.016, lng: 13.65 };

describe("parsePosition", () => {
  test.each([
    "51.016, 13.65",
    "51.016 13.65",
    "51,016; 13,65",
    "51,016 13,65",
    "51,016, 13,65",
    "N 51.016, E 13.65",
    "N 51.016 E 13.65",
    "E 13.65 N 51.016",
    "N 51° 00.960' E 013° 39.000'",
    "51.016 N, E 13.65",
    "51.016° N, 13.65° E",
    "13.65 E, 51.016 N",
    "51° 0′ 57.6″ N, 13° 39′ 0″ E",
    `51°0'57.6"N 13°39'0"E`,
    "https://www.google.com/maps/@51.016,13.65,14z",
    "https://www.google.com/maps/place/X/@50.9,13.1,14z/data=!3d51.016!4d13.65",
    "https://www.openstreetmap.org/#map=13/51.016/13.65",
    "https://www.openstreetmap.org/?mlat=51.016&mlon=13.65#map=9/50.1/12.2",
    "geo:51.016,13.65",
  ])("reads %s", (text) => {
    expect(parsePosition(text)).toEqual({ ok: true, value: FREITAL });
  });

  test("south and west are negative", () => {
    const value = { lat: -33.45, lng: -70.66 };
    expect(parsePosition("33.45 S, 70.66 W")).toEqual({ ok: true, value });
    expect(parsePosition("33.45 S 70.66 W")).toEqual({ ok: true, value });
    expect(parsePosition("S 33.45 W 70.66")).toEqual({ ok: true, value });
    expect(parsePosition("-33.45, -70.66")).toEqual({ ok: true, value });
  });

  test("nothing entered is no position", () => {
    expect(parsePosition("  ")).toEqual({ ok: true, value: null });
  });

  test.each([
    "51.03",
    "51,03",
    "91, 13",
    "51, 181",
    "Freital",
    "51° 61′ N, 13° E",
    "51 N, 13 N",
    "N 51.03 S, 13.65",
    "https://example.com/",
  ])("does not read %s", (text) => {
    expect(parsePosition(text).ok).toBe(false);
  });
});

describe("positionText", () => {
  test("reads back as it was", () => {
    const text = positionText(FREITAL.lat, FREITAL.lng);
    expect(text).toBe("51.016, 13.65");
    expect(parsePosition(text)).toEqual({ ok: true, value: FREITAL });
    expect(positionText(null, null)).toBe("");
  });
});
