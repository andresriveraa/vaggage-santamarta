import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {Linking, NativeModules, Platform} from 'react-native';
import type {Session, User} from '@supabase/supabase-js';
import {supabase} from '../services/supabaseClient';
import { AppLang } from '../constants/lang';

const REDIRECT_SCHEME = 'vaggage';
const REDIRECT_URL = `${REDIRECT_SCHEME}://auth/callback`;

type AuthSessionModule = {
  open: (url: string, callbackScheme: string) => Promise<string | null>;
};
const AuthSession: AuthSessionModule | undefined = NativeModules.AuthSession;

async function exchangeUrlForSession(url: string, flowId?: string | null) {
  const parsed = new URL(url);
  // Supabase reports OAuth failures as error params, in the query or the hash.
  const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
  const errorDescription =
    parsed.searchParams.get('error_description') ??
    hashParams.get('error_description') ??
    parsed.searchParams.get('error') ??
    hashParams.get('error');
  if (errorDescription) {
    throw new Error(errorDescription);
  }
  const code = parsed.searchParams.get('code');
  if (!code) {
    throw new Error(`OAuth redirect missing code param: ${url}`);
  }
  const {error} = await supabase.auth.exchangeCodeForSession(
    code,
    flowId ? {flowId} : undefined,
  );
  if (error) {
    throw error;
  }
}

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  lang: AppLang,
  setLang: (e: AppLang) => void;
  toggleLang: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({children}: {children: React.ReactNode}) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lang, setLang] = useState<AppLang>('es');

  useEffect(() => {
    supabase.auth.getSession().then(({data}) => {
      setSession(data.session);
      setIsLoading(false);
    });

    const {
      data: {subscription},
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    // Android (and any iOS fallback) returns through the app's URL scheme.
    const handleUrl = (url: string | null) => {
      if (!url?.startsWith(REDIRECT_URL)) {
        return;
      }
      exchangeUrlForSession(url).catch(error =>
        console.log('Error exchanging OAuth code for session:', error),
      );
    };

    Linking.getInitialURL().then(handleUrl);
    const subscription = Linking.addEventListener('url', ({url}) =>
      handleUrl(url),
    );
    return () => subscription.remove();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const {data, error} = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {redirectTo: REDIRECT_URL, skipBrowserRedirect: true},
    });
    if (error) {
      throw error;
    }
    if (!data?.url) {
      return;
    }
    if (Platform.OS === 'ios' && AuthSession) {
      const callbackUrl = await AuthSession.open(data.url, REDIRECT_SCHEME);
      // null means the user closed the sheet; stay on the login screen.
      if (callbackUrl) {
        await exchangeUrlForSession(callbackUrl, data.flowId);
      }
      return;
    }
    await Linking.openURL(data.url);
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const toggleLang = useCallback(() => {
      setLang(l => l === 'es' ? 'en' : 'es');
  }, [setLang]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        isLoading,
        signInWithGoogle,
        signOut,
        lang,
        setLang,
        toggleLang,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
