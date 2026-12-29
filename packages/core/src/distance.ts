const EARTH_KM = 6371;
const HALF_TURN = 180;

interface Position {
  lat: number;
  lng: number;
}

const radians = (degrees: number): number => (degrees * Math.PI) / HALF_TURN;

/** The way between two points of the earth as the crow flies. */
export const kilometres = (from: Position, to: Position): number => {
  const north = Math.sin(radians(to.lat - from.lat) / 2);
  const east = Math.sin(radians(to.lng - from.lng) / 2);
  const chord =
    north * north +
    Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * east * east;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(chord)));
};
