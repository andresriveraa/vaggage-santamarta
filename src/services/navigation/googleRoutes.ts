import {GOOGLE_ROUTES_API_KEY} from '@env';
import type {AppLang} from '../../constants/lang';
import type {Coords} from '../guidance';
import {decodePolyline} from './polyline';

const ENDPOINT = 'https://routes.googleapis.com/directions/v2:computeRoutes';

// Solo los campos que usa la app. Pedir menos campos no cambia el precio, pero
// sí el tamaño de la respuesta; y ninguno de estos sube la solicitud al SKU Pro.
const FIELD_MASK = [
  'routes.distanceMeters',
  'routes.duration',
  'routes.polyline.encodedPolyline',
  'routes.legs.steps.distanceMeters',
  'routes.legs.steps.polyline.encodedPolyline',
  'routes.legs.steps.navigationInstruction',
].join(',');

export interface RouteStep {
  /** Indicación de la maniobra al INICIO del paso, ya en el idioma pedido. */
  instruction: string;
  /** Código de Google: TURN_LEFT, TURN_RIGHT, STRAIGHT, ROUNDABOUT_LEFT… */
  maneuver: string;
  distanceMeters: number;
  coords: Coords[];
}

export interface WalkingRoute {
  distanceMeters: number;
  durationSeconds: number;
  steps: RouteStep[];
}

interface ApiStep {
  distanceMeters?: number;
  polyline?: {encodedPolyline?: string};
  navigationInstruction?: {maneuver?: string; instructions?: string};
}

interface ApiResponse {
  routes?: {
    distanceMeters?: number;
    duration?: string;
    polyline?: {encodedPolyline?: string};
    legs?: {steps?: ApiStep[]}[];
  }[];
  error?: {message?: string; status?: string};
}

export class RouteError extends Error {}

// Google devuelve a veces dos líneas ("Gira a la derecha\nEl destino está a
// la izquierda"); para pantalla y voz se leen como dos frases.
const cleanInstruction = (text: string | undefined): string =>
  (text ?? '').replace(/\s*\n\s*/g, '. ').trim();

export async function fetchWalkingRoute(
  origin: Coords,
  destination: Coords,
  lang: AppLang,
  signal?: AbortSignal,
): Promise<WalkingRoute> {
  if (!GOOGLE_ROUTES_API_KEY) {
    throw new RouteError('Falta GOOGLE_ROUTES_API_KEY en el .env');
  }

  // La clave va restringida por API (solo Routes API). Restringirla por app
  // exigiría los encabezados X-Android-Cert / X-Ios-Bundle-Identifier; cuando
  // esta llamada pase por el backend, la clave sale de la app.
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Goog-Api-Key': GOOGLE_ROUTES_API_KEY,
    'X-Goog-FieldMask': FIELD_MASK,
  };

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      origin: {location: {latLng: origin}},
      destination: {location: {latLng: destination}},
      travelMode: 'WALK',
      languageCode: lang,
      units: 'METRIC',
    }),
  });

  const json: ApiResponse = await response.json();
  if (!response.ok) {
    throw new RouteError(json.error?.message ?? `HTTP ${response.status}`);
  }
  const route = json.routes?.[0];
  if (!route) {
    throw new RouteError('Google no encontró una ruta a pie');
  }

  const steps: RouteStep[] = (route.legs ?? [])
    .flatMap(leg => leg.steps ?? [])
    .map(step => ({
      instruction: cleanInstruction(step.navigationInstruction?.instructions),
      maneuver: step.navigationInstruction?.maneuver ?? 'STRAIGHT',
      distanceMeters: step.distanceMeters ?? 0,
      coords: decodePolyline(step.polyline?.encodedPolyline ?? ''),
    }))
    .filter(step => step.coords.length > 0);

  // Respaldo: si por algo no vinieron pasos, al menos se dibuja la ruta.
  if (steps.length === 0 && route.polyline?.encodedPolyline) {
    steps.push({
      instruction: '',
      maneuver: 'DEPART',
      distanceMeters: route.distanceMeters ?? 0,
      coords: decodePolyline(route.polyline.encodedPolyline),
    });
  }

  return {
    distanceMeters: route.distanceMeters ?? 0,
    durationSeconds: parseInt(route.duration ?? '0', 10) || 0,
    steps,
  };
}
