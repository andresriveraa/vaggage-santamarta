import {useCallback, useEffect, useRef, useState} from 'react';
import type {GeoPosition} from 'react-native-geolocation-service';
import {getDistance} from 'geolib';
import type {StoryLocation} from '../services/AirtableService';
import type {AppLang} from '../constants/lang';
import type {Coords} from '../services/guidance';
import {fetchWalkingRoute, type WalkingRoute} from '../services/navigation/googleRoutes';
import {
  OFF_ROUTE_M,
  buildTrack,
  computeProgress,
  freshCueState,
  nextCue,
  rerouteMessage,
  type CueState,
  type RouteProgress,
  type Track,
} from '../services/navigation/routeProgress';
import {speakCue, stopCue} from '../services/navigation/voice';
import {openExternalNavigation} from '../services/navigation/externalNavigation';

/** Por debajo de esta distancia en línea recta se navega a pie dentro de la app. */
export const WALKING_MAX_M = 1500;
// Margen para no saltar de un modo a otro con el ruido del GPS en el límite.
const WALKING_HYSTERESIS_M = 200;
const MIN_FETCH_INTERVAL_MS = 10000;
// Una actualización de GPS fuera de la ruta puede ser ruido; dos seguidas no.
const OFF_ROUTE_CONFIRMATIONS = 2;
// Con peor precisión que esto no se puede afirmar que el usuario se desvió.
const MAX_ACCURACY_FOR_REROUTE_M = 40;
// Una indicación que esperó a que terminara la narración ya no sirve pasado esto.
const PENDING_CUE_TTL_MS = 20000;

export type NavigationMode = 'idle' | 'walking' | 'far';
export type RouteStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface NextManeuver {
  instruction: string;
  maneuver: string;
  distance: number;
  isArrival: boolean;
}

interface Params {
  position: GeoPosition | null;
  target: StoryLocation | null;
  lang: AppLang;
  /** Mientras suena la narración de una parada, la voz de navegación espera. */
  narrationPlaying: boolean;
}

interface ActiveRoute {
  targetId: number;
  route: WalkingRoute;
  track: Track;
}

const coordsOf = (p: {latitude: number; longitude: number}): Coords => ({
  latitude: p.latitude,
  longitude: p.longitude,
});

export default function useWalkingNavigation({position, target, lang, narrationPlaying}: Params) {
  const [mode, setMode] = useState<NavigationMode>('idle');
  const [status, setStatus] = useState<RouteStatus>('idle');
  const [activeRoute, setActiveRoute] = useState<ActiveRoute | null>(null);
  const [progress, setProgress] = useState<RouteProgress | null>(null);
  const [muted, setMuted] = useState(false);

  const modeRef = useRef<NavigationMode>('idle');
  const activeRouteRef = useRef<ActiveRoute | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const loadingTargetRef = useRef<number | null>(null);
  const lastFetchAtRef = useRef(0);
  const offRouteCountRef = useRef(0);
  const hintAlongRef = useRef(0);
  const cueStateRef = useRef<CueState>(freshCueState());
  const pendingCueRef = useRef<{text: string; at: number} | null>(null);
  const mutedRef = useRef(false);
  const narrationRef = useRef(narrationPlaying);
  const langRef = useRef(lang);

  useEffect(() => {
    mutedRef.current = muted;
    if (muted) {
      pendingCueRef.current = null;
      stopCue();
    }
  }, [muted]);
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  const say = useCallback((text: string) => {
    if (mutedRef.current) {
      return;
    }
    if (narrationRef.current) {
      pendingCueRef.current = {text, at: Date.now()};
      return;
    }
    speakCue(text, langRef.current);
  }, []);

  // Al terminar la narración, se dice la indicación que quedó esperando.
  useEffect(() => {
    narrationRef.current = narrationPlaying;
    if (narrationPlaying) {
      stopCue();
      return;
    }
    const pending = pendingCueRef.current;
    pendingCueRef.current = null;
    if (pending && Date.now() - pending.at < PENDING_CUE_TTL_MS && !mutedRef.current) {
      speakCue(pending.text, langRef.current);
    }
  }, [narrationPlaying]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    loadingTargetRef.current = null;
    activeRouteRef.current = null;
    pendingCueRef.current = null;
    cueStateRef.current = freshCueState();
    hintAlongRef.current = 0;
    offRouteCountRef.current = 0;
    setActiveRoute(null);
    setProgress(null);
    setStatus('idle');
  }, []);

  const requestRoute = useCallback(
    (origin: Coords, destination: StoryLocation, isReroute: boolean) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      loadingTargetRef.current = destination.id;
      lastFetchAtRef.current = Date.now();
      if (!isReroute) {
        setStatus('loading');
      }

      fetchWalkingRoute(origin, coordsOf(destination), langRef.current, controller.signal)
        .then(route => {
          if (controller.signal.aborted) {
            return;
          }
          const next: ActiveRoute = {targetId: destination.id, route, track: buildTrack(route)};
          activeRouteRef.current = next;
          hintAlongRef.current = 0;
          offRouteCountRef.current = 0;
          // Tras recalcular, los índices de los pasos cambian: se reinician los
          // avisos, pero sin repetir el resumen inicial de la ruta.
          cueStateRef.current = {...freshCueState(), introDone: isReroute};
          setActiveRoute(next);
          setStatus('ready');
        })
        .catch(error => {
          if (controller.signal.aborted) {
            return;
          }
          console.warn('[useWalkingNavigation] No se pudo obtener la ruta', error);
          // Si ya había una ruta (fallo al recalcular), se conserva la vieja.
          if (!activeRouteRef.current) {
            setStatus('error');
          }
        })
        .finally(() => {
          if (abortRef.current === controller) {
            loadingTargetRef.current = null;
          }
        });
    },
    [],
  );

  // Cambio de objetivo: lo anterior deja de valer.
  useEffect(() => {
    reset();
    lastFetchAtRef.current = 0;
    if (!target) {
      stopCue();
    }
  }, [target?.id, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!target || !position) {
      if (modeRef.current !== 'idle') {
        modeRef.current = 'idle';
        setMode('idle');
      }
      return;
    }

    const user = coordsOf(position.coords);
    const straight = getDistance(user, coordsOf(target));

    const limit =
      modeRef.current === 'walking' ? WALKING_MAX_M + WALKING_HYSTERESIS_M : WALKING_MAX_M;
    const nextMode: NavigationMode = straight <= limit ? 'walking' : 'far';
    if (nextMode !== modeRef.current) {
      modeRef.current = nextMode;
      setMode(nextMode);
      if (nextMode === 'far') {
        reset();
      }
    }
    if (nextMode === 'far') {
      return;
    }

    const active = activeRouteRef.current;
    const now = Date.now();
    const canFetch =
      loadingTargetRef.current === null && now - lastFetchAtRef.current > MIN_FETCH_INTERVAL_MS;

    if (!active || active.targetId !== target.id) {
      if (canFetch) {
        requestRoute(user, target, false);
      }
      return;
    }

    const current = computeProgress(active.route, active.track, user, hintAlongRef.current);
    hintAlongRef.current = current.projection.along;
    setProgress(current);

    const accurate = (position.coords.accuracy ?? 0) <= MAX_ACCURACY_FOR_REROUTE_M;
    if (current.projection.offset > OFF_ROUTE_M && accurate) {
      offRouteCountRef.current += 1;
      if (offRouteCountRef.current >= OFF_ROUTE_CONFIRMATIONS && canFetch) {
        say(rerouteMessage(langRef.current));
        requestRoute(user, target, true);
      }
      return;
    }
    offRouteCountRef.current = 0;

    const cue = nextCue(active.route, current, cueStateRef.current, langRef.current, target.title);
    if (cue) {
      say(cue);
    }
  // `activeRoute` está en las dependencias para que, apenas llega la ruta, se
  // calcule el progreso y suene el resumen sin esperar a que el usuario se mueva.
  }, [position, target, activeRoute, reset, requestRoute, say]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      stopCue();
    },
    [],
  );

  const retry = useCallback(() => {
    if (target && position) {
      requestRoute(coordsOf(position.coords), target, false);
    }
  }, [target, position, requestRoute]);

  const openExternal = useCallback(() => {
    if (target) {
      openExternalNavigation(coordsOf(target), lang);
    }
  }, [target, lang]);

  let maneuver: NextManeuver | null = null;
  if (activeRoute && progress && mode === 'walking') {
    const step = progress.nextStep !== null ? activeRoute.route.steps[progress.nextStep] : null;
    maneuver = step
      ? {
          instruction: step.instruction,
          maneuver: step.maneuver,
          distance: progress.distanceToManeuver,
          isArrival: false,
        }
      : {
          instruction: target?.title ?? '',
          maneuver: 'ARRIVE',
          distance: progress.distanceToManeuver,
          isArrival: true,
        };
  }

  return {
    mode,
    status,
    routeCoords: mode === 'walking' && progress ? progress.remainingCoords : null,
    maneuver,
    remainingMeters: progress?.remainingMeters ?? null,
    remainingSeconds: progress?.remainingSeconds ?? null,
    muted,
    toggleMute: () => setMuted(m => !m),
    retry,
    openExternal,
  };
}
