import {useCallback, useEffect, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {isAppLang, type AppLang} from './constants/lang';
import {useAuth} from './context/AuthContext';

export const LANG_STORAGE_KEY = '@tts_lang';
export const ONBOARDING_STORAGE_KEY = '@onboarding_completed';

export type AuthInitialRoute = 'LngSelect' | 'Onboarding' | 'Login';

// Guarda el idioma elegido. Con un idioma guardado, el selector no vuelve a
// salir en el siguiente arranque.
export const saveLang = async (lang: AppLang) => {
  try {
    await AsyncStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch (error) {
    console.log('Error saving language:', error);
  }
};

export const isOnboardingCompleted = async (): Promise<boolean> => {
  try {
    return (await AsyncStorage.getItem(ONBOARDING_STORAGE_KEY)) === 'true';
  } catch (error) {
    console.log('Error reading onboarding status:', error);
    return false;
  }
};

export const markOnboardingCompleted = async () => {
  try {
    await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
  } catch (error) {
    console.log('Error saving onboarding status:', error);
  }
};

// Estado de arranque: la animación de entrada sale en cada apertura; el
// selector de idioma y el onboarding solo la primera vez, en ese orden, antes
// del login.
const useAppContent = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [authInitialRoute, setAuthInitialRoute] =
    useState<AuthInitialRoute>('LngSelect');
  const [isSplashVisible, setIsSplashVisible] = useState(true);
  const {user, isLoading: isAuthLoading, lang, setLang} = useAuth();

  useEffect(() => {
    const loadInitialState = async () => {
      try {
        const [onboarding, savedLang] = await Promise.all([
          AsyncStorage.getItem(ONBOARDING_STORAGE_KEY),
          AsyncStorage.getItem(LANG_STORAGE_KEY),
        ]);

        if (isAppLang(savedLang)) {
          setLang(savedLang);
          setAuthInitialRoute(onboarding === 'true' ? 'Login' : 'Onboarding');
        } else {
          setAuthInitialRoute('LngSelect');
        }
      } catch (error) {
        console.log('Error loading initial state:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadInitialState();
  }, [setLang]);

  const onSplashFinish = useCallback(() => setIsSplashVisible(false), []);

  return {
    isLoading,
    isAuthLoading,
    lang,
    authInitialRoute,
    isSplashVisible,
    onSplashFinish,
    user,
  };
};

export default useAppContent;
