// An invented family in the shape WikiTree answers with (getPeople.md and
// searchPerson.md of github.com/wikitree/wikitree-api). `Spouses` is not
// described there; the adapter takes a list or an object keyed by id.
const JOHANN = {
  BirthDate: "1801-03-12",
  BirthLocation: "Lindenau, Sachsen",
  DataStatus: { BirthDate: "certain" },
  DeathDate: "0000-00-00",
  DeathLocation: "",
  Father: 2,
  FirstName: "Johann",
  Gender: "Male",
  Id: 1,
  IsLiving: 0,
  LastNameAtBirth: "Meier",
  Mother: 3,
  Name: "Meier-1",
};

/** What a request to the source asked for. */
export const parametersOf = async (
  init: RequestInit
): Promise<URLSearchParams> =>
  new URLSearchParams(await new Request("http://localhost", init).text());

export const PEOPLE = [
  {
    people: {
      "1": { ...JOHANN, Spouses: [{ Id: 4 }] },
      "2": {
        BirthDate: "1770-00-00",
        DataStatus: { BirthDate: "guess" },
        Father: 0,
        FirstName: "Heinrich",
        Gender: "Male",
        Id: 2,
        LastNameAtBirth: "Meier",
        Mother: 0,
        Name: "Meier-2",
      },
      // The mother's profile is private: an id and nothing else.
      "3": { Id: 3 },
      "4": {
        DataStatus: [],
        Father: null,
        FirstName: "Anna",
        Gender: "Female",
        Id: 4,
        LastNameAtBirth: "Schäfer",
        LastNameCurrent: "Meier",
        MiddleName: "Katharina",
        Mother: null,
        Name: "Schäfer-4",
        Spouses: [],
      },
      "5": {
        BirthDate: "1828-07-00",
        Father: 1,
        FirstName: "Karl",
        Gender: "Male",
        Id: 5,
        LastNameAtBirth: "Meier",
        Mother: 4,
        Name: "Meier-5",
      },
      "6": {
        Father: 2,
        FirstName: "Georg",
        Id: 6,
        LastNameAtBirth: "Meier",
        Mother: 3,
        Name: "Meier-6",
      },
      // A half-brother, and somebody who lives.
      "7": {
        Father: 2,
        Id: 7,
        LastNameAtBirth: "Meier",
        Mother: 9,
        Name: "Meier-7",
      },
      "8": { Father: 1, Id: 8, IsLiving: 1, Mother: 4, Name: "Meier-8" },
    },
    resultByKey: { "Meier-1": { Id: 1 } },
    status: "",
  },
];

export const SEARCH = [
  { limit: 15, matches: [{ Id: 77 }, JOHANN], start: 0, status: 0, total: 2 },
];
