import Speech from '@mhpdev/react-native-speech';
import type {AppLang} from '../../constants/lang';

// Indicaciones de navegación con las voces del sistema (AVSpeechSynthesizer en
// iOS, TextToSpeech en Android): gratis, sin red y en el idioma del teléfono.
// La narración de las paradas sigue siendo audio pregrabado; esto es solo para
// "gira a la derecha".

const LOCALE: Record<AppLang, string> = {
  es: 'es-ES',
  en: 'en-US',
};

export async function speakCue(text: string, lang: AppLang): Promise<void> {
  try {
    // Una indicación nueva reemplaza a la que estuviera sonando: la vieja ya
    // no sirve si el usuario avanzó.
    await Speech.stop();
    await Speech.speak(text, {
      language: LOCALE[lang],
      // Baja el volumen de otras apps (música, podcast) mientras habla.
      ducking: true,
    });
  } catch (error) {
    console.warn('[voice] No se pudo hablar la indicación', error);
  }
}

export async function stopCue(): Promise<void> {
  try {
    await Speech.stop();
  } catch {
    // Nada que hacer: si no hay voz sonando, no hay nada que detener.
  }
}
