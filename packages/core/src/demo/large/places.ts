import { parseDate } from "../../dates";
import type { PlaceType } from "../../schema";
import type { DemoBuilder } from "../kit/builder";

/*
 * The world of the large demo: real countries, states and cities, with
 * fictional villages (and their churches and farms) hung into real
 * districts. GOV ids are only given to fictional places and are made up.
 */

type PlaceSeed = readonly [
  key: string,
  name: string,
  type: PlaceType,
  parent: string | null,
  lat?: number,
  lng?: number,
  govId?: string,
];

const PLACES: readonly PlaceSeed[] = [
  ["de", "Deutschland", "country", null, 51.16, 10.45],
  // Saxony
  ["sachsen", "Sachsen", "state", "de", 51.1, 13.2],
  [
    "rochlitz",
    "Amtshauptmannschaft Rochlitz",
    "county",
    "sachsen",
    51.05,
    12.8,
  ],
  [
    "oberlinda",
    "Oberlinda",
    "village",
    "rochlitz",
    51.07,
    12.83,
    "OBEINDJO61KB",
  ],
  [
    "olChurch",
    "Kirche St. Laurentius",
    "building",
    "oberlinda",
    51.071,
    12.831,
  ],
  [
    "olGut",
    "Hartmannsches Gut (Nr. 12)",
    "building",
    "oberlinda",
    51.069,
    12.834,
  ],
  ["olManor", "Rittergut Oberlinda", "building", "oberlinda", 51.072, 12.826],
  [
    "niederlinda",
    "Niederlinda",
    "village",
    "rochlitz",
    51.04,
    12.86,
    "NIEINDJO61KA",
  ],
  [
    "nlDorfkirche",
    "Dorfkirche Niederlinda",
    "building",
    "niederlinda",
    51.041,
    12.861,
  ],
  ["leipzig", "Leipzig", "city", "sachsen", 51.34, 12.37],
  ["leipzigLindenau", "Lindenau", "district", "leipzig", 51.337, 12.33],
  ["chemnitz", "Chemnitz", "city", "sachsen", 50.83, 12.92],
  ["dresden", "Dresden", "city", "sachsen", 51.05, 13.74],
  // Württemberg
  ["wuerttemberg", "Württemberg", "state", "de", 48.6, 9.2],
  ["calw", "Oberamt Calw", "county", "wuerttemberg", 48.71, 8.74],
  [
    "hirschbronn",
    "Hirschbronn",
    "village",
    "calw",
    48.69,
    8.71,
    "HIRONNJN48IQ",
  ],
  [
    "hbChurch",
    "Pfarrkirche St. Georg",
    "building",
    "hirschbronn",
    48.691,
    8.711,
  ],
  ["hbMill", "Obere Mühle", "building", "hirschbronn", 48.688, 8.705],
  ["stuttgart", "Stuttgart", "city", "wuerttemberg", 48.78, 9.18],
  // Rhineland
  ["rheinprovinz", "Rheinprovinz", "state", "de", 50.4, 7.2],
  ["mayen", "Kreis Mayen", "county", "rheinprovinz", 50.33, 7.22],
  ["rebenheim", "Rebenheim", "village", "mayen", 50.31, 7.33, "REBEIMJO30PH"],
  [
    "rbChurch",
    "Pfarrkirche St. Kastor",
    "building",
    "rebenheim",
    50.311,
    7.331,
  ],
  ["rbMairie", "Mairie de Rebenheim", "building", "rebenheim", 50.31, 7.332],
  ["rbSynagogue", "Synagoge Rebenheim", "building", "rebenheim", 50.309, 7.329],
  [
    "rbJewishCemetery",
    "Jüdischer Friedhof",
    "building",
    "rebenheim",
    50.305,
    7.335,
  ],
  ["koblenz", "Koblenz", "city", "rheinprovinz", 50.36, 7.59],
  // Bavaria
  ["bayern", "Bayern", "state", "de", 48.8, 11.5],
  ["rosenheim", "Bezirksamt Rosenheim", "county", "bayern", 47.86, 12.13],
  [
    "stveit",
    "Sankt Veit im Moos",
    "village",
    "rosenheim",
    47.9,
    12.17,
    "STVOOSJN67BV",
  ],
  ["svChurch", "Pfarrkirche St. Vitus", "building", "stveit", 47.901, 12.171],
  [
    "frauenchiemsee",
    "Kloster Frauenchiemsee",
    "building",
    "rosenheim",
    47.87,
    12.43,
  ],
  ["muenchen", "München", "city", "bayern", 48.14, 11.58],
  // Mecklenburg
  ["mecklenburg", "Mecklenburg-Schwerin", "state", "de", 53.7, 12],
  ["guestrow", "Amt Güstrow", "county", "mecklenburg", 53.79, 12.18],
  [
    "fischerhagen",
    "Fischerhagen",
    "village",
    "guestrow",
    53.82,
    12.24,
    "FISGENJO63CT",
  ],
  [
    "fhChurch",
    "Dorfkirche Fischerhagen",
    "building",
    "fischerhagen",
    53.821,
    12.241,
  ],
  ["rostock", "Rostock", "city", "mecklenburg", 54.09, 12.14],
  // Elsewhere in Germany
  ["westfalen", "Westfalen", "region", "de", 51.9, 7.9],
  ["pommern", "Pommern", "region", "de", 53.8, 15.2],
  ["berlin", "Berlin", "city", "de", 52.52, 13.4],
  ["hamburg", "Hamburg", "city", "de", 53.55, 9.99],
  ["bremerhaven", "Bremerhaven", "city", "de", 53.54, 8.58],
  // War theatres
  ["fr", "Frankreich", "country", null, 46.6, 2.4],
  ["verdun", "Verdun", "city", "fr", 49.16, 5.38],
  ["somme", "Somme", "region", "fr", 49.93, 2.3],
  ["ru", "Russland", "country", null, 61.5, 105.3],
  ["wolgograd", "Wolgograd", "city", "ru", 48.71, 44.51],
  // United States
  ["us", "Vereinigte Staaten", "country", null, 39.8, -98.6],
  ["ny", "New York (Bundesstaat)", "state", "us", 42.9, -75.5],
  ["newYork", "New York", "city", "ny", 40.71, -74],
  ["castleGarden", "Castle Garden", "building", "newYork", 40.703, -74.017],
  ["wisconsin", "Wisconsin", "state", "us", 44.5, -89.5],
  ["dodge", "Dodge County", "county", "wisconsin", 43.42, -88.7],
  ["newLinden", "New Linden", "village", "dodge", 43.4, -88.72, "NEWDENEN53PJ"],
  [
    "nlChurch",
    "St. John's Lutheran Church",
    "building",
    "newLinden",
    43.401,
    -88.721,
  ],
  ["milwaukee", "Milwaukee", "city", "wisconsin", 43.04, -87.91],
  // Brazil
  ["br", "Brasilien", "country", null, -14.2, -51.9],
  ["rioGrande", "Rio Grande do Sul", "state", "br", -30, -53.5],
  ["saoLeopoldo", "São Leopoldo", "municipality", "rioGrande", -29.76, -51.15],
  [
    "picada",
    "Picada Nova Linda",
    "village",
    "saoLeopoldo",
    -29.68,
    -51.09,
    "PICNDAGG40KH",
  ],
  ["pcChurch", "Igreja Evangélica", "building", "picada", -29.681, -51.091],
  ["portoAlegre", "Porto Alegre", "city", "rioGrande", -30.03, -51.23],
];

type NameSeed = readonly [
  place: string,
  name: string,
  date: string | null,
  language?: string,
];

const PLACE_NAMES: readonly NameSeed[] = [
  ["oberlinda", "Lynda superior", "von 1350 bis 1550", "la"],
  ["oberlinda", "Ober-Linda", "von 1550 bis 1875"],
  ["niederlinda", "Nieder-Linda", "bis 1875"],
  ["sachsen", "Kurfürstentum Sachsen", "bis 1806"],
  ["sachsen", "Königreich Sachsen", "von 1806 bis 1918"],
  ["wuerttemberg", "Herzogtum Württemberg", "bis 1803"],
  ["wuerttemberg", "Königreich Württemberg", "von 1806 bis 1918"],
  ["hirschbronn", "Hirsbrunnen", "von 1280 bis 1600"],
  ["rheinprovinz", "Département de Rhin-et-Moselle", "von 1798 bis 1814", "fr"],
  ["rheinprovinz", "Kurfürstentum Trier", "bis 1794"],
  ["rebenheim", "Rebenheim-sur-Moselle", "von 1798 bis 1814", "fr"],
  ["stveit", "Sanct Veith am Mooß", "bis 1800"],
  ["mecklenburg", "Herzogtum Mecklenburg-Schwerin", "bis 1815"],
  ["fischerhagen", "Vischerhaghen", "von 1320 bis 1600", "nds"],
  ["wolgograd", "Zarizyn", "bis 1925"],
  ["wolgograd", "Stalingrad", "von 1925 bis 1961"],
  ["newYork", "Nieuw Amsterdam", "bis 1664", "nl"],
  ["us", "United States of America", null, "en"],
  ["br", "Brasil", null, "pt"],
  ["picada", "Neu-Linda", "von 1829 bis 1940", "de"],
  ["leipzigLindenau", "Lindenau bei Leipzig", "bis 1891"],
];

export type PlaceIds = ReadonlyMap<string, string>;

export const placeIdOf = (ids: PlaceIds, key: string): string => {
  const id = ids.get(key);
  if (id === undefined) {
    throw new Error(`Demo data refers to unknown place "${key}"`);
  }
  return id;
};

/** Human-readable name of a place key, for captions and transcriptions. */
export const PLACE_LABELS: ReadonlyMap<string, string> = new Map(
  PLACES.map(([key, name]) => [key, name])
);

export const placeLabelOf = (key: string): string =>
  PLACE_LABELS.get(key) ?? key;

/** The village or town a building or district belongs to (else itself). */
export const SETTLEMENT_OF: ReadonlyMap<string, string> = new Map(
  PLACES.map(([key, , type, parent]) => [
    key,
    (type === "building" || type === "district") && parent ? parent : key,
  ])
);

export const PLACE_TYPES_BY_KEY: ReadonlyMap<string, PlaceType> = new Map(
  PLACES.map(([key, , type]) => [key, type])
);

export const seedPlaces = (builder: DemoBuilder): PlaceIds => {
  const ids = new Map<string, string>();
  for (const [key, name, type, parent, lat, lng, govId] of PLACES) {
    ids.set(
      key,
      builder.addPlace({
        govId,
        lat,
        lng,
        name,
        parentId: parent === null ? null : placeIdOf(ids, parent),
        type,
      })
    );
  }
  for (const [place, name, date, language] of PLACE_NAMES) {
    builder.addPlaceName(placeIdOf(ids, place), {
      date: date === null ? null : parseDate(date),
      language,
      name,
    });
  }
  return ids;
};
