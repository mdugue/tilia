import { person } from "./dsl";
import type { ShowcaseContext, ShowcaseModule } from "./dsl";

/*
 * Roles in events: recurring godparents, witnesses, an officiant, a
 * midwife, an informant, participants known by name only, and a woman who
 * exists in the tree only as a godmother.
 */

/** Hartmann children delivered by the same midwife. */
const DELIVERED = ["claraEH", "emil", "brunoH", "marthaH", "maxH", "annaH"];

const addBirthRoles = (context: ShowcaseContext): void => {
  const { builder } = context;
  for (const child of DELIVERED) {
    builder.addParticipant(
      context.birth(child),
      {
        personId: context.person("johanneVo"),
        role: "midwife",
        roleDetail: "Hebamme in Oberlinda",
      },
      1
    );
    builder.addParticipant(
      context.baptism(child),
      {
        personId: context.person("karlWue"),
        role: "officiant",
        roleDetail: "Pfarrer zu Oberlinda",
      },
      1
    );
  }
  for (const child of ["emil", "annaH"]) {
    builder.addParticipant(
      context.baptism(child),
      {
        personId: context.person("evaTh"),
        role: "godparent",
        roleDetail: "Jungfer, des Schulmeisters Tochter",
      },
      2
    );
    builder.addParticipant(
      context.baptism(child),
      {
        personId: null,
        personPhrase: "Meister Gottlieb Zschoche, Bäcker allhier",
        role: "godparent",
      },
      3
    );
  }
};

const addMarriageRoles = (context: ShowcaseContext): void => {
  const { builder } = context;
  const wedding = context.marriage("hkCousins");
  builder.addParticipant(
    wedding,
    {
      personId: context.person("friedrichA"),
      role: "witness",
      roleDetail: "Vater des Bräutigams",
    },
    0
  );
  builder.addParticipant(
    wedding,
    {
      age: "55y",
      personId: context.person("gustavA"),
      role: "witness",
      roleDetail: "Brautvater",
    },
    1
  );
  builder.addParticipant(
    wedding,
    {
      personId: null,
      personPhrase: "Standesbeamter Dr. jur. Reinhold Mäder",
      role: "officiant",
    },
    2
  );
  builder.addParticipant(
    context.death("friedrichA"),
    {
      personId: context.person("emil"),
      role: "informant",
      roleDetail: "Sohn des Verstorbenen",
    },
    1
  );
};

/** Ties without a shared event (GEDCOM `INDI.ASSO`). */
const addTies = (context: ShowcaseContext): void => {
  const { builder } = context;
  builder.addAssociation(context.person("jgH"), {
    associateId: context.person("johanneVo"),
    role: "neighbor",
    roleDetail: "Nachbarin im Oberdorf",
  });
  builder.addAssociation(context.person("emil"), {
    associateId: context.person("karlWue"),
    role: "other",
    roleDetail: "Konfirmator",
  });
  builder.addAssociation(context.person("stefanKr"), {
    associateId: context.person("oliverBr"),
    role: "friend",
    roleDetail: "Trainer der Fußballmannschaft von Lukas und Finn",
  });
};

const extras = (context: ShowcaseContext): void => {
  addBirthRoles(context);
  addMarriageRoles(context);
  addTies(context);
};

export const roles: ShowcaseModule = {
  cases: [
    {
      demonstrates:
        "The same three godparents (the mother's brother, a neighbour and the baker) take turns at ten baptisms of one family.",
      id: "godparent-network",
      lookAt:
        "Personen Johann Gottfried Krause, Anna Rosina Pohl, Meister Lange → Umfeld",
      persons: ["gottfriedKr", "annaRPo", "christianLa"],
      title: "Recurring godparents",
    },
    {
      demonstrates:
        "A cousin marriage with both fathers as witnesses (one with a stated age) and a registrar known by name only as officiant; the son is the informant of his father's death.",
      family: "hkCousins",
      id: "witness-officiant-informant",
      lookAt:
        "Familie Emil Hartmann/Anna Hartmann → Heirat; Person Friedrich August → Tod",
      persons: ["emil", "friedrichA", "gustavA"],
      title: "Witnesses, officiant and informant",
    },
    {
      demonstrates:
        "A midwife attending six births and a pastor baptising the same children: persons whose main trace in the tree is their role.",
      id: "midwife-pastor",
      lookAt:
        "Personen Johanne Christiane Voigt und Karl Theodor Wünsche → Umfeld",
      persons: ["johanneVo", "karlWue"],
      title: "Midwife and officiant as persons",
    },
    {
      demonstrates:
        "Godparents written down by name only (`personPhrase`, no person record).",
      id: "name-only",
      lookAt: "Person Emil Hartmann → Taufe → Beteiligte",
      persons: ["emil", "annaH"],
      title: "Name-only participants",
    },
    {
      demonstrates:
        "Eva Maria Thalheim has no events of her own, no parents and no family: she appears only as godmother at two baptisms.",
      id: "godparent-only",
      lookAt: "Person Eva Maria Thalheim → Umfeld",
      persons: ["evaTh"],
      title: "Person who appears only as a godparent",
    },
    {
      demonstrates:
        "Ties between persons without a shared event (GEDCOM `INDI.ASSO`): a neighbour, a confirmation teacher and a friend. Each tie shows on both persons.",
      id: "ties",
      lookAt:
        "Person Johann Gottlob Hartmann, Emil Hartmann, Stefan Krüger → Umfeld",
      persons: ["jgH", "johanneVo", "emil", "karlWue", "stefanKr", "oliverBr"],
      title: "Ties outside the family",
    },
  ],
  extras,
  families: [],
  home: "oberlinda",
  persons: [
    person("johanneVo", "F", "Johanne Christiane", "Voigt", "um 1820", "1893", {
      occ: "Hebamme",
    }),
    person("karlWue", "M", "Karl Theodor", "Wünsche", "1825", "1899", {
      occ: "Pfarrer",
      prefix: "Pastor",
    }),
    person("evaTh", "F", "Eva Maria", "Thalheim"),
  ],
  topic: "roles",
};
