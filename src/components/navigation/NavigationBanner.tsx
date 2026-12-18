import React from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import type {AppLang} from '../../constants/lang';
import colors from '../../constants/colors';
import type {NextManeuver, RouteStatus} from '../../hooks/useWalkingNavigation';
import {formatDistance} from '../../services/navigation/routeProgress';
import ManeuverIcon from './ManeuverIcon';

const COPY: Record<AppLang, {
  loading: string;
  error: string;
  retry: string;
  arriving: string;
  mute: string;
  unmute: string;
}> = {
  es: {
    loading: 'Calculando ruta a pie…',
    error: 'No pudimos calcular la ruta.',
    retry: 'Reintentar',
    arriving: 'Llegando a',
    mute: 'Silenciar indicaciones',
    unmute: 'Activar indicaciones',
  },
  en: {
    loading: 'Finding a walking route…',
    error: "We couldn't find a route.",
    retry: 'Retry',
    arriving: 'Arriving at',
    mute: 'Mute directions',
    unmute: 'Unmute directions',
  },
};

interface Props {
  lang: AppLang;
  status: RouteStatus;
  maneuver: NextManeuver | null;
  muted: boolean;
  onToggleMute: () => void;
  onRetry: () => void;
}

// Banner superior al estilo de las apps de navegación: la próxima maniobra en
// grande, legible de un vistazo con el teléfono en la mano.
const NavigationBanner = ({lang, status, maneuver, muted, onToggleMute, onRetry}: Props) => {
  const t = COPY[lang];

  let body: React.ReactNode;
  if (status === 'error' && !maneuver) {
    body = (
      <View style={styles.row}>
        <Text style={[styles.instruction, styles.flex]}>{t.error}</Text>
        <Pressable style={styles.retryButton} onPress={onRetry} hitSlop={8}>
          <Text style={styles.retryText}>{t.retry}</Text>
        </Pressable>
      </View>
    );
  } else if (!maneuver) {
    body = (
      <View style={styles.row}>
        <ActivityIndicator color="white" />
        <Text style={[styles.instruction, styles.loadingText]}>{t.loading}</Text>
      </View>
    );
  } else {
    body = (
      <View style={styles.row}>
        <View style={styles.iconBox}>
          <ManeuverIcon maneuver={maneuver.maneuver} />
          <Text style={styles.distance}>{formatDistance(maneuver.distance, lang)}</Text>
        </View>
        <Text style={[styles.instruction, styles.flex]} numberOfLines={3}>
          {maneuver.isArrival ? `${t.arriving} ${maneuver.instruction}` : maneuver.instruction}
        </Text>
        <Pressable
          style={styles.muteButton}
          onPress={onToggleMute}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={muted ? t.unmute : t.mute}>
          <Text style={styles.muteText}>{muted ? '🔇' : '🔊'}</Text>
        </Pressable>
      </View>
    );
  }

  return <View style={styles.banner}>{body}</View>;
};

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.brand.primary,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flex: {
    flex: 1,
  },
  iconBox: {
    alignItems: 'center',
    marginRight: 14,
    minWidth: 56,
  },
  distance: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
  },
  instruction: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 23,
  },
  loadingText: {
    marginLeft: 10,
  },
  muteButton: {
    marginLeft: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  muteText: {
    fontSize: 18,
  },
  retryButton: {
    marginLeft: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: 'white',
  },
  retryText: {
    color: colors.brand.primary,
    fontWeight: '700',
  },
});

export default NavigationBanner;
