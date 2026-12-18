/* eslint-disable no-bitwise -- el formato de Google se define con operaciones de bits */
import type {Coords} from '../guidance';

// Decodifica el formato "encoded polyline" de Google (precisión 1e5):
// https://developers.google.com/maps/documentation/utilities/polylinealgorithm
export function decodePolyline(encoded: string): Coords[] {
  const coords: Coords[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    for (const axis of [0, 1]) {
      let result = 0;
      let shift = 0;
      let byte: number;
      do {
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20 && index < encoded.length);
      const delta = result & 1 ? ~(result >> 1) : result >> 1;
      if (axis === 0) {
        lat += delta;
      } else {
        lng += delta;
      }
    }
    coords.push({latitude: lat / 1e5, longitude: lng / 1e5});
  }
  return coords;
}
