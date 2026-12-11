import { expect, test } from "bun:test";

import {
  govUrl,
  personResearchLinks,
  placeResearchLinks,
  searchOfFacts,
} from "../research-links";

const KURT = {
  birthYear: 1903,
  given: "Kurt",
  place: "Bielefeld",
  surname: "Wolf",
};

const paramsOf = (href: string): Record<string, string> =>
  Object.fromEntries(new URL(href).searchParams);

test("a person is searched in three places, each filled from the tree", () => {
  const links = personResearchLinks(KURT);
  expect(links.map((link) => link.id)).toEqual([
    "compgen",
    "gedbas",
    "familysearch",
  ]);
  const [compgen, gedbas, familysearch] = links;
  expect(paramsOf(compgen?.href ?? "")).toEqual({
    lastname: "Wolf",
    placename: "Bielefeld",
  });
  expect(paramsOf(gedbas?.href ?? "")).toEqual({
    firstname: "Kurt",
    lastname: "Wolf",
    placename: "Bielefeld",
  });
  expect(paramsOf(familysearch?.href ?? "")).toEqual({
    "q.birthLikeDate.from": "1901",
    "q.birthLikeDate.to": "1905",
    "q.birthLikePlace": "Bielefeld",
    "q.givenName": "Kurt",
    "q.surname": "Wolf",
  });
});

test("every link names exactly what its address carries", () => {
  const [compgen, gedbas, familysearch] = personResearchLinks(KURT);
  expect(compgen?.sends).toEqual(["surname", "place"]);
  expect(gedbas?.sends).toEqual(["surname", "given", "place"]);
  expect(familysearch?.sends).toEqual([
    "surname",
    "given",
    "birthYear",
    "place",
  ]);
});

test("what the tree does not know stays out of the address and the tooltip", () => {
  const [, gedbas, familysearch] = personResearchLinks({
    birthYear: null,
    given: "",
    place: "",
    surname: "Wolf",
  });
  expect(paramsOf(gedbas?.href ?? "")).toEqual({ lastname: "Wolf" });
  expect(gedbas?.sends).toEqual(["surname"]);
  expect(paramsOf(familysearch?.href ?? "")).toEqual({ "q.surname": "Wolf" });
});

test("a person without a surname gets no searches", () => {
  expect(personResearchLinks({ ...KURT, surname: "  " })).toEqual([]);
});

test("names with umlauts and spaces are encoded", () => {
  const [compgen] = personResearchLinks({
    ...KURT,
    place: "Bad Münstereifel",
    surname: "Müller-Lüdenscheidt",
  });
  expect(paramsOf(compgen?.href ?? "")).toEqual({
    lastname: "Müller-Lüdenscheidt",
    placename: "Bad Münstereifel",
  });
});

test("a place is searched at Matricula, and at the GOV while it has no GOV id", () => {
  const without = placeResearchLinks({
    govId: "",
    location: null,
    name: "Lindenau",
  });
  expect(without.map((link) => link.id)).toEqual(["gov", "matricula"]);
  expect(paramsOf(without[0]?.href ?? "")).toEqual({ name: "Lindenau" });
  expect(paramsOf(without[1]?.href ?? "")).toEqual({ place: "Lindenau" });
  expect(without[0]?.sends).toEqual(["placeName"]);
});

test("a place with a position and a GOV id opens both", () => {
  const known = placeResearchLinks({
    govId: " LINTHAJO61AA ",
    location: { lat: 51.03, lng: 13.58 },
    name: "Lindenau",
  });
  expect(known.map((link) => link.id)).toEqual([
    "osm",
    "govEntry",
    "matricula",
  ]);
  expect(known[0]?.href).toBe(
    "https://www.openstreetmap.org/?mlat=51.03&mlon=13.58#map=12/51.03/13.58"
  );
  expect(known[1]?.href).toBe(
    "https://gov.genealogy.net/item/show/LINTHAJO61AA"
  );
  expect(known[1]?.sends).toEqual(["govId"]);
  expect(govUrl("a/b")).toBe("https://gov.genealogy.net/item/show/a%2Fb");
});

test("a married woman is searched by the surname she was born with", () => {
  const search = searchOfFacts({
    birthTown: "",
    birthYear: 1890,
    names: [
      {
        given: "Anna Maria",
        isPrimary: true,
        surname: "Müller",
        type: "married",
      },
      { given: "Anna", surname: "Mueller", type: "birth" },
      { given: "Anna", isPrimary: false, surname: "Schmidt", type: "maiden" },
    ],
  });
  expect(search.given).toBe("Anna");
  expect(search.surname).toBe("Mueller");
  const primaryBirth = searchOfFacts({
    birthTown: "",
    birthYear: null,
    names: [
      { given: "Hans", surname: "Mueller", type: "birth" },
      { given: "Hans", isPrimary: true, surname: "Müller", type: "birth" },
    ],
  });
  expect(primaryBirth.surname).toBe("Müller");
});
