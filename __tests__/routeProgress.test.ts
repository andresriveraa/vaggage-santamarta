import {describe, expect, it} from '@jest/globals';
import {decodePolyline} from '../src/services/navigation/polyline';
import {
  buildTrack,
  computeProgress,
  freshCueState,
  nextCue,
} from '../src/services/navigation/routeProgress';
import type {WalkingRoute} from '../src/services/navigation/googleRoutes';

// ~1 m en latitud ≈ 0.000009°. Ruta en "L": 200 m al norte y luego 100 m al este.
const M = 0.000009;
const LNG_M = 0.000009; // cerca del ecuador (Bogotá), cos(lat) ≈ 1
const start = {latitude: 4.6, longitude: -74.07};
const corner = {latitude: 4.6 + 200 * M, longitude: -74.07};
const end = {latitude: 4.6 + 200 * M, longitude: -74.07 + 100 * LNG_M};

const route: WalkingRoute = {
  distanceMeters: 300,
  durationSeconds: 240,
  steps: [
    {instruction: 'Dirígete al norte por la Carrera 5', maneuver: 'DEPART', distanceMeters: 200, coords: [start, corner]},
    {instruction: 'Gira a la derecha hacia la Calle 11', maneuver: 'TURN_RIGHT', distanceMeters: 100, coords: [corner, end]},
  ],
};

describe('decodePolyline', () => {
  it('decodifica el ejemplo de la documentación de Google', () => {
    const coords = decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@');
    expect(coords).toHaveLength(3);
    expect(coords[0].latitude).toBeCloseTo(38.5, 5);
    expect(coords[0].longitude).toBeCloseTo(-120.2, 5);
    expect(coords[2].latitude).toBeCloseTo(43.252, 5);
    expect(coords[2].longitude).toBeCloseTo(-126.453, 5);
  });
});

describe('routeProgress', () => {
  const track = buildTrack(route);

  it('arma la pista sin duplicar el punto de unión entre pasos', () => {
    expect(track.points).toHaveLength(3);
    expect(track.stepStarts).toHaveLength(2);
    expect(track.totalMeters).toBeGreaterThan(290);
    expect(track.totalMeters).toBeLessThan(310);
  });

  it('calcula la distancia al próximo giro y lo que falta', () => {
    const user = {latitude: 4.6 + 100 * M, longitude: -74.07 + 3 * LNG_M}; // 3 m a un lado
    const p = computeProgress(route, track, user);
    expect(p.currentStep).toBe(0);
    expect(p.nextStep).toBe(1);
    expect(p.distanceToManeuver).toBeGreaterThan(95);
    expect(p.distanceToManeuver).toBeLessThan(105);
    expect(p.projection.offset).toBeLessThan(5);
    expect(p.remainingMeters).toBeGreaterThan(195);
    expect(p.remainingSeconds).toBeGreaterThan(150);
  });

  it('detecta que el usuario se salió de la ruta', () => {
    const user = {latitude: 4.6 + 100 * M, longitude: -74.07 - 60 * LNG_M};
    const p = computeProgress(route, track, user);
    expect(p.projection.offset).toBeGreaterThan(50);
  });

  it('anuncia resumen, "en X metros", el giro y la llegada una sola vez cada uno', () => {
    const state = freshCueState();
    const at = (northM: number, eastM = 0) =>
      computeProgress(route, track, {
        latitude: 4.6 + northM * M,
        longitude: -74.07 + eastM * LNG_M,
      });

    const intro = nextCue(route, at(0), state, 'es', 'Plaza de Bolívar');
    expect(intro).toContain('Ruta hacia Plaza de Bolívar');
    expect(intro).toContain('Dirígete al norte');

    expect(nextCue(route, at(50), state, 'es', 'X')).toBeNull(); // a 150 m del giro

    const prepare = nextCue(route, at(100), state, 'es', 'X');
    expect(prepare).toBe('En 100 metros, gira a la derecha hacia la Calle 11.');
    expect(nextCue(route, at(110), state, 'es', 'X')).toBeNull();

    expect(nextCue(route, at(180), state, 'es', 'X')).toBe('Gira a la derecha hacia la Calle 11.');
    expect(nextCue(route, at(190), state, 'es', 'X')).toBeNull();

    expect(nextCue(route, at(200, 60), state, 'es', 'Plaza')).toBe('Estás llegando a Plaza.');
    expect(nextCue(route, at(200, 80), state, 'es', 'Plaza')).toBeNull();
  });

  it('habla en inglés cuando la app está en inglés', () => {
    const state = freshCueState();
    const p = computeProgress(route, track, start);
    expect(nextCue(route, p, state, 'en', 'Main Square')).toContain('Route to Main Square');
  });
});
