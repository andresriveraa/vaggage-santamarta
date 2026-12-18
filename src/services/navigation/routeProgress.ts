import type {AppLang} from '../../constants/lang';
import {roundDistance, type Coords} from '../guidance';
import type {WalkingRoute} from './googleRoutes';

// Lógica pura de navegación a pie: dónde va el usuario sobre la ruta, cuánto
// falta para el próximo giro y qué decir en voz alta. No toca React ni el GPS,
// para poder probarla con coordenadas fijas.

const EARTH_RADIUS_M = 6371000;
const DEG = Math.PI / 180;

/** Distancia (m) a la que se anuncia "En X metros, gira…". */
export const PREPARE_CUE_M = 120;
/** Distancia (m) a la que se da la indicación del giro en sí. */
export const NOW_CUE_M = 30;
/** Distancia (m) al destino a la que se avisa "Estás llegando". */
export const ARRIVING_CUE_M = 50;
/** Alejamiento (m) de la ruta a partir del cual se recalcula. */
export const OFF_ROUTE_M = 25;

export interface Track {
  points: Coords[];
  /** Distancia acumulada (m) desde el inicio de la ruta hasta cada punto. */
  cumulative: number[];
  /** Distancia acumulada (m) a la que empieza cada paso de la ruta. */
  stepStarts: number[];
  totalMeters: number;
}

export interface Projection {
  /** Metros recorridos sobre la ruta hasta el punto más cercano al usuario. */
  along: number;
  /** Metros entre el usuario y la ruta. */
  offset: number;
  /** Índice del segmento (points[i] → points[i+1]) donde cae la proyección. */
  segment: number;
  snapped: Coords;
}

export interface RouteProgress {
  projection: Projection;
  currentStep: number;
  /** Paso cuya maniobra viene a continuación; null si lo que sigue es el destino. */
  nextStep: number | null;
  /** Metros hasta la próxima maniobra (o hasta el destino si no hay más). */
  distanceToManeuver: number;
  remainingMeters: number;
  remainingSeconds: number;
  /** Lo que falta por caminar, desde la posición proyectada: lo que se dibuja. */
  remainingCoords: Coords[];
}

// Aproximación plana local: a escala de una caminata el error es despreciable.
const toXY = (origin: Coords, p: Coords) => ({
  x: (p.longitude - origin.longitude) * DEG * EARTH_RADIUS_M * Math.cos(origin.latitude * DEG),
  y: (p.latitude - origin.latitude) * DEG * EARTH_RADIUS_M,
});

export function distanceMeters(a: Coords, b: Coords): number {
  const {x, y} = toXY(a, b);
  return Math.hypot(x, y);
}

export function buildTrack(route: WalkingRoute): Track {
  const points: Coords[] = [];
  const cumulative: number[] = [];
  const stepStarts: number[] = [];
  let total = 0;

  route.steps.forEach(step => {
    step.coords.forEach((point, i) => {
      const last = points[points.length - 1];
      // El primer punto de un paso repite el último del anterior.
      if (i === 0 && last && distanceMeters(last, point) < 0.5) {
        if (cumulative.length) {
          stepStarts.push(total);
        }
        return;
      }
      if (last) {
        total += distanceMeters(last, point);
      }
      if (i === 0) {
        stepStarts.push(total);
      }
      points.push(point);
      cumulative.push(total);
    });
  });

  return {points, cumulative, stepStarts, totalMeters: total};
}

/**
 * Proyecta al usuario sobre la ruta. `hintAlong` es lo recorrido en la
 * actualización anterior: se prefieren segmentos que no queden muy atrás, para
 * que en una ruta que pasa dos veces por la misma calle no salte al tramo viejo.
 */
export function projectOnTrack(track: Track, user: Coords, hintAlong = 0): Projection {
  const {points, cumulative} = track;
  if (points.length === 1) {
    return {along: 0, offset: distanceMeters(user, points[0]), segment: 0, snapped: points[0]};
  }

  let best: Projection | null = null;
  let bestForward: Projection | null = null;

  for (let i = 0; i < points.length - 1; i++) {
    const a = toXY(user, points[i]);
    const b = toXY(user, points[i + 1]);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSq = dx * dx + dy * dy;
    // El usuario está en el origen (0,0) del plano local.
    const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / lengthSq));
    const px = a.x + t * dx;
    const py = a.y + t * dy;
    const offset = Math.hypot(px, py);
    const segLength = cumulative[i + 1] - cumulative[i];
    const candidate: Projection = {
      along: cumulative[i] + t * segLength,
      offset,
      segment: i,
      snapped: {
        latitude: points[i].latitude + t * (points[i + 1].latitude - points[i].latitude),
        longitude: points[i].longitude + t * (points[i + 1].longitude - points[i].longitude),
      },
    };
    if (!best || offset < best.offset) {
      best = candidate;
    }
    if (candidate.along >= hintAlong - 30 && (!bestForward || offset < bestForward.offset)) {
      bestForward = candidate;
    }
  }

  // Si el tramo "hacia adelante" está razonablemente cerca, gana; si no, el
  // usuario tomó otro camino y vale la proyección global.
  if (bestForward && bestForward.offset <= (best as Projection).offset + 15) {
    return bestForward;
  }
  return best as Projection;
}

export function computeProgress(
  route: WalkingRoute,
  track: Track,
  user: Coords,
  hintAlong = 0,
): RouteProgress {
  const projection = projectOnTrack(track, user, hintAlong);
  const {along} = projection;

  let currentStep = 0;
  track.stepStarts.forEach((start, i) => {
    if (start <= along + 0.01) {
      currentStep = i;
    }
  });
  const nextStep = currentStep + 1 < track.stepStarts.length ? currentStep + 1 : null;
  const remainingMeters = Math.max(0, track.totalMeters - along);
  const distanceToManeuver =
    nextStep === null ? remainingMeters : Math.max(0, track.stepStarts[nextStep] - along);
  const remainingSeconds =
    track.totalMeters > 0 ? (route.durationSeconds * remainingMeters) / track.totalMeters : 0;

  return {
    projection,
    currentStep,
    nextStep,
    distanceToManeuver,
    remainingMeters,
    remainingSeconds,
    remainingCoords: [projection.snapped, ...track.points.slice(projection.segment + 1)],
  };
}

// --- Indicaciones habladas ---

export interface CueState {
  introDone: boolean;
  prepared: Set<number>;
  announced: Set<number>;
  arriving: boolean;
}

export const freshCueState = (): CueState => ({
  introDone: false,
  prepared: new Set(),
  announced: new Set(),
  arriving: false,
});

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export function formatDistance(meters: number, lang: AppLang): string {
  if (meters >= 1000) {
    const km = (Math.round(meters / 100) / 10).toLocaleString(lang === 'es' ? 'es-CO' : 'en-US');
    return `${km} km`;
  }
  return `${roundDistance(meters)} m`;
}

export const minutesFrom = (seconds: number): number => Math.max(1, Math.round(seconds / 60));

function spokenDistance(meters: number, lang: AppLang): string {
  const d = roundDistance(meters);
  return lang === 'es' ? `${d} metros` : `${d} meters`;
}

/**
 * Decide si toca decir algo con el progreso actual. Marca en `state` lo que ya
 * se dijo, de modo que cada aviso suena una sola vez por ruta.
 */
export function nextCue(
  route: WalkingRoute,
  progress: RouteProgress,
  state: CueState,
  lang: AppLang,
  targetTitle: string,
): string | null {
  if (!state.introDone) {
    state.introDone = true;
    const first = route.steps[progress.currentStep]?.instruction;
    const summary =
      lang === 'es'
        ? `Ruta hacia ${targetTitle}: ${spokenDistance(progress.remainingMeters, lang)}, unos ${minutesFrom(progress.remainingSeconds)} minutos a pie.`
        : `Route to ${targetTitle}: ${spokenDistance(progress.remainingMeters, lang)}, about ${minutesFrom(progress.remainingSeconds)} minutes on foot.`;
    return first ? `${summary} ${first}.` : summary;
  }

  const {nextStep, distanceToManeuver} = progress;

  if (nextStep === null) {
    if (!state.arriving && distanceToManeuver <= ARRIVING_CUE_M) {
      state.arriving = true;
      return lang === 'es' ? `Estás llegando a ${targetTitle}.` : `You're arriving at ${targetTitle}.`;
    }
    return null;
  }

  const instruction = route.steps[nextStep]?.instruction;
  if (!instruction) {
    return null;
  }

  if (!state.announced.has(nextStep) && distanceToManeuver <= NOW_CUE_M) {
    state.announced.add(nextStep);
    state.prepared.add(nextStep);
    return `${instruction}.`;
  }
  if (
    !state.prepared.has(nextStep) &&
    distanceToManeuver <= PREPARE_CUE_M &&
    distanceToManeuver > NOW_CUE_M + 20
  ) {
    state.prepared.add(nextStep);
    const prefix = lang === 'es' ? 'En' : 'In';
    return `${prefix} ${spokenDistance(distanceToManeuver, lang)}, ${lowerFirst(instruction)}.`;
  }
  return null;
}

export function rerouteMessage(lang: AppLang): string {
  return lang === 'es' ? 'Recalculando la ruta.' : 'Recalculating route.';
}
