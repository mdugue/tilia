import { expect, test } from "bun:test";

import { citationFromLink, linkKey } from "../citation-from-link";

const WORDS = { image: (number: string) => `Bild ${number}` };

const read = (text: string) => citationFromLink(text, WORDS);

test("a GEDBAS person becomes an entry of the source GEDBAS", () => {
  expect(read(" https://gedbas.genealogy.net/person/show/1234567890 ")).toEqual(
    {
      page: "Person 1234567890",
      source: { title: "GEDBAS", type: "online_tree" },
      url: "https://gedbas.genealogy.net/person/show/1234567890",
    }
  );
});

test("FamilySearch tells its family tree from its records", () => {
  expect(
    read("https://www.familysearch.org/tree/person/details/LZ8M-QXB")
  ).toMatchObject({
    page: "LZ8M-QXB",
    source: { title: "FamilySearch Family Tree", type: "online_tree" },
  });
  expect(
    read("https://www.familysearch.org/ark:/61903/1:1:NBV9-K2P?lang=de")
  ).toMatchObject({
    page: "1:1:NBV9-K2P",
    source: { title: "FamilySearch", type: "website" },
  });
});

test("a Matricula page names the parish, the book and the image", () => {
  expect(
    read(
      "https://data.matricula-online.eu/de/deutschland/passau/aidenbach/001_01/?pg=12"
    )
  ).toMatchObject({
    page: "Aidenbach 001 01, Bild 12",
    source: { title: "Matricula", type: "church_book" },
  });
});

test("an Online-OFB entry is cited in its family book", () => {
  expect(
    read("https://online-ofb.de/famreport.php?ofb=lindenthal&ID=I123&lang=de")
  ).toMatchObject({
    page: "ID I123",
    source: { title: "Online-OFB Lindenthal", type: "family_book" },
  });
});

test("a website Urahn does not know is named by its host", () => {
  expect(read("https://www.example-archiv.de/a/b")).toEqual({
    page: null,
    source: { title: "example-archiv.de", type: "website" },
    url: "https://www.example-archiv.de/a/b",
  });
});

test("what is not the address of a web page is no link", () => {
  expect(read("Kirchenbuch Lindenthal")).toBeNull();
  expect(read("mailto:hello@urahn.app")).toBeNull();
  expect(read("http://localhost/x")).toBeNull();
  expect(read("")).toBeNull();
});

test("two ways of writing the same address have one key", () => {
  expect(
    linkKey("http://www.gedbas.genealogy.net/person/show/12/?b=2&a=1")
  ).toBe(linkKey("https://gedbas.genealogy.net/person/show/12?a=1&b=2"));
  expect(linkKey("https://gedbas.genealogy.net/person/show/12")).not.toBe(
    linkKey("https://gedbas.genealogy.net/person/show/13")
  );
  expect(
    linkKey("https://www.familysearch.org/ark:/61903/1:1:NBV9-K2P?lang=de")
  ).toBe(linkKey("familysearch.org/ark:/61903/1:1:NBV9-K2P"));
  expect(linkKey("Kirchenbuch")).toBeNull();
});

test("a stray % in an address is kept, not a failure", () => {
  expect(read("https://gov.genealogy.net/item/show/%")).toMatchObject({
    page: "%",
  });
  expect(
    read("https://online-ofb.de/famreport.php?ofb=%25&ID=I1")
  ).toMatchObject({ source: { title: "Online-OFB %" } });
});

test("a GOV entry is cited by its id", () => {
  expect(
    read("https://gov.genealogy.net/item/show/LINTHAJO61AA/")
  ).toMatchObject({ page: "LINTHAJO61AA" });
  expect(
    read("https://gov.genealogy.net/item/show/LINTHAJO61AA")
  ).toMatchObject({
    page: "LINTHAJO61AA",
    source: { title: "GOV", type: "website" },
  });
});
