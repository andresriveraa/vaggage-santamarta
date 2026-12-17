import {supabase} from './supabaseClient';
import {AppLang} from '../constants/lang';

export interface PurchasedCity {
  cityId: number;
  status: string;
}

export interface IPointsGuide {
  id: number;
  stop_name: string;
  language: string;
  duration_seconds: number;
  storage_path: string;
  audio_url?: string;
  expires_in: number;
  latitude: number;
  longitude: number;
}

export interface CityGuides {
  id: string;
  name: string;
  points: IPointsGuide[];
  // Campos de la tarjeta "Tus guías". Vienen de la tabla `guides` en el idioma
  // de la app; si la columna no existe o está vacía, la tarjeta la omite.
  description?: string;
  category?: string;
  imageUrl?: string;
}

export interface ICities {
  slug: string;
  name: string;
  id: string;
  guides: CityGuides[];
}

export class ProfileNotFoundError extends Error {
  constructor() {
    super('Profile not found');
    this.name = 'ProfileNotFoundError';
  }
}

interface CityRow {
  id: string;
  slug: string;
  name: string;
}

interface GuideRow {
  id: string;
  name: string;
  city_id: string;
  description?: string | null;
  description_en?: string | null;
  category?: string | null;
  category_en?: string | null;
  image_url?: string | null;
}

const pickLang = (
  lang: AppLang,
  es?: string | null,
  en?: string | null,
): string | undefined => {
  const value = lang === 'en' ? en || es : es || en;
  return value?.trim() || undefined;
};

interface AudioTrackRow {
  id: number;
  stop_name: string;
  language: string;
  storage_path: string;
  duration_seconds: number;
  latitude: number;
  longitude: number;
}

interface GuideAudioTrackRow {
  guide_id: string;
  position: number;
  audio_tracks: AudioTrackRow;
}

// Este listado no reproduce audio (`GuideCard` solo usa `points.length`), así
// que a diferencia de `AudioGuideService.fetchAudioGuide` no pide `audio_url`
// firmada: firmar esas URLs necesita el service-role key y hoy solo el
// backend (api.kuascua.com) lo tiene. Pedirla aquí con el anon key expondría
// audio de guías no compradas si las policies de storage no lo bloquean.
const listPointsByGuideIds = async (
  guideIds: string[],
  language: AppLang,
): Promise<Map<string, IPointsGuide[]>> => {
  const pointsByGuideId = new Map<string, IPointsGuide[]>();
  if (guideIds.length === 0) {
    return pointsByGuideId;
  }

  const {data, error} = await supabase
    .from('guide_audio_tracks')
    .select(
      'guide_id, position, audio_tracks!inner(id, stop_name, language, storage_path, duration_seconds, latitude, longitude)',
    )
    .in('guide_id', guideIds)
    .eq('audio_tracks.language', language)
    .order('position', {ascending: true})
    .returns<GuideAudioTrackRow[]>();

  if (error) {
    throw error;
  }

  for (const row of data ?? []) {
    const track = row.audio_tracks;
    const list = pointsByGuideId.get(row.guide_id) ?? [];
    list.push({
      id: track.id,
      stop_name: track.stop_name,
      language: track.language,
      duration_seconds: track.duration_seconds,
      storage_path: track.storage_path,
      latitude: track.latitude,
      longitude: track.longitude,
      expires_in: 0,
    });
    pointsByGuideId.set(row.guide_id, list);
  }

  return pointsByGuideId;
};

export const fetchPurchasedCities = async (
  userId: string,
  lang: AppLang,
): Promise<ICities[]> => {
  const {data: profile, error: profileError} = await supabase
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (profileError) {
    throw profileError;
  }
  if (!profile) {
    throw new ProfileNotFoundError();
  }

  const {data: purchases, error: purchasesError} = await supabase
    .from('purchases')
    .select('cities!inner(id, slug, name)')
    .eq('user_id', userId)
    .eq('status', 'completed')
    .returns<{cities: CityRow}[]>();

  if (purchasesError) {
    throw purchasesError;
  }

  // Una ciudad puede repetirse (reembolso y recompra), así que se colapsa por
  // id antes de buscar sus guías.
  const citiesById = new Map<string, CityRow>();
  for (const row of purchases ?? []) {
    if (row.cities) {
      citiesById.set(row.cities.id, row.cities);
    }
  }

  if (citiesById.size === 0) {
    return [];
  }

  const {data: guides, error: guidesError} = await supabase
    .from('guides')
    // `*` y no una lista de columnas: si una columna nueva (descripción,
    // categoría, imagen) aún no existe en la base, la consulta no falla.
    .select('*')
    .in('city_id', [...citiesById.keys()])
    .order('name', {ascending: true})
    .returns<GuideRow[]>();

  if (guidesError) {
    throw guidesError;
  }

  const pointsByGuideId = await listPointsByGuideIds(
    (guides ?? []).map(guide => guide.id),
    lang,
  );

  const guidesByCityId = new Map<string, CityGuides[]>();
  for (const guide of guides ?? []) {
    const list = guidesByCityId.get(guide.city_id) ?? [];
    list.push({
      id: guide.id,
      name: guide.name,
      points: pointsByGuideId.get(guide.id) ?? [],
      description: pickLang(lang, guide.description, guide.description_en),
      category: pickLang(lang, guide.category, guide.category_en),
      imageUrl: guide.image_url?.trim() || undefined,
    });
    guidesByCityId.set(guide.city_id, list);
  }

  return [...citiesById.values()]
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
    .map(city => ({
      slug: city.slug,
      name: city.name,
      id: city.id,
      guides: guidesByCityId.get(city.id) ?? [],
    }));
};
