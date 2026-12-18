import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import useMainHook from '../../../useMain';
import type {AppLang} from '../../constants/lang';
import {roundDistance} from '../../services/guidance';
import {stylesApp} from '../../../App.style';
import LocationsMap from '../map/LocationsMap';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackArrowIcon from '../icons/BackArrowIcon';
import DownloadIcon from '../icons/DownloadIcon';
import KuascuaSymbol from '../brand/KuascuaSymbol';
import colors from '../../constants/colors';
import useWalkingNavigation from '../../hooks/useWalkingNavigation';
import NavigationBanner from '../navigation/NavigationBanner';
import {formatDistance, minutesFrom} from '../../services/navigation/routeProgress';
// Referencia estable: pasar `[]` inline en cada render cambiaría de
// identidad y dispararía de nuevo el efecto que arma las paradas.

const COPY: Record<
  AppLang,
  {
    nextStop: string;
    headingTo: string;
    stopsOf: (played: number, total: number) => string;
    metersAway: (m: number) => string;
    tourComplete: string;
    guideOn: string;
    guideOff: string;
    startTour: string;
    endTour: string;
    downloadTitle: string;
    downloadMeta: (stops: number) => string;
    downloadAction: string;
    downloadRetry: string;
    downloadingMeta: (done: number, total: number) => string;
    downloadError: string;
    audioMissing: (withAudio: number, total: number) => string;
    playing: string;
    walkingEta: (distance: string, minutes: number) => string;
    farAway: (distance: string) => string;
    getThere: string;
  }
> = {
  es: {
    nextStop: 'Siguiente parada',
    headingTo: 'Volviendo a',
    stopsOf: (played, total) => `${played} de ${total} paradas`,
    metersAway: m => `a unos ${m} m`,
    tourComplete: 'Recorrido completado',
    guideOn: 'Dejar de guiarme',
    guideOff: 'Guiarme a la parada',
    startTour: 'Iniciar recorrido',
    endTour: 'Terminar recorrido',
    downloadTitle: 'Descarga la guía',
    downloadMeta: stops =>
      `${stops} paradas. Se descargan una vez y quedan en tu teléfono.`,
    downloadAction: 'Descargar guía',
    downloadRetry: 'Reintentar descarga',
    downloadingMeta: (done, total) => `Descargando ${done} de ${total} paradas`,
    downloadError: 'No pudimos descargar la guía. Revisa tu conexión.',
    audioMissing: (withAudio, total) =>
      `${withAudio} de ${total} paradas tienen audio`,
    playing: 'Reproduciendo…',
    walkingEta: (distance, minutes) => `${distance} · ${minutes} min a pie`,
    farAway: distance => `A ${distance}: muy lejos para ir caminando`,
    getThere: 'Cómo llegar',
  },
  en: {
    nextStop: 'Next stop',
    headingTo: 'Heading to',
    stopsOf: (played, total) => `${played} of ${total} stops`,
    metersAway: m => `about ${m} m away`,
    tourComplete: 'Tour complete',
    guideOn: 'Stop guiding me',
    guideOff: 'Guide me to the stop',
    startTour: 'Start tour',
    endTour: 'End tour',
    downloadTitle: 'Download the guide',
    downloadMeta: stops =>
      `${stops} stops. Downloaded once, then stored on your phone.`,
    downloadAction: 'Download guide',
    downloadRetry: 'Retry download',
    downloadingMeta: (done, total) => `Downloading ${done} of ${total} stops`,
    downloadError: "We couldn't download the guide. Check your connection.",
    audioMissing: (withAudio, total) =>
      `${withAudio} of ${total} stops have audio`,
    playing: 'Playing…',
    walkingEta: (distance, minutes) => `${distance} · ${minutes} min walk`,
    farAway: distance => `${distance} away: too far to walk`,
    getThere: 'Get there',
  },
};


function GuideDetail() {
  const {state, actions} = useMainHook();
  const t = COPY[state.lang];
  const navTarget = state.isGuideActive ? state.guidanceTarget : null;
  const nav = useWalkingNavigation({
    position: state.currentPosition,
    target: navTarget,
    lang: state.lang,
    narrationPlaying: state.isAudioBusy,
  });
  const isWalkingNav = navTarget !== null && nav.mode === 'walking';
  const isFarNav = navTarget !== null && nav.mode === 'far';

  // Lo que se muestra bajo el nombre de la parada: con ruta, lo que falta por
  // calles y el tiempo a pie; sin ella, la distancia en línea recta.
  let distanceLabel: string | null = null;
  if (isWalkingNav && nav.remainingMeters !== null && nav.remainingSeconds !== null) {
    distanceLabel = t.walkingEta(
      formatDistance(nav.remainingMeters, state.lang),
      minutesFrom(nav.remainingSeconds),
    );
  } else if (isFarNav && state.distanceToTarget !== null) {
    distanceLabel = t.farAway(formatDistance(state.distanceToTarget, state.lang));
  } else if (state.distanceToTarget !== null) {
    distanceLabel = t.metersAway(roundDistance(state.distanceToTarget));
  }

  return (
    <SafeAreaView style={stylesApp.flex1} edges={[]}>
      <View style={stylesApp.locationMap}>
        <LocationsMap
          currentPosition={state.currentPosition ?? undefined}
          storyLocations={state.storyLocations}
          targetLocation={navTarget}
          routeCoords={nav.routeCoords}
          isNavigating={isWalkingNav && nav.routeCoords !== null}
          lang={state.lang}
          onGuideToLocation={actions.guideToLocation}
          audioPoints={state.audioPoints}
          previewingLocationId={state.previewingLocationId}
          downloadingLocationId={state.downloadingLocationId}
          onPlayPreview={actions.playPreview}
          onStopPreview={actions.stopPreview}
          onDownloadPreview={actions.downloadPreviewAudio}
        />
      </View>

      <Pressable style={styles.backButton} onPress={actions.onBack}>
        <BackArrowIcon size={22} color={colors.brand.textPrimary} />
      </Pressable>
      <View style={styles.overlaysLayer} pointerEvents="box-none">
        {/* Top Overlay: Back + Branding, o la próxima maniobra al navegar */}
        {isWalkingNav ? (
          <View style={styles.bannerContainer} pointerEvents="box-none">
            <NavigationBanner
              lang={state.lang}
              status={nav.status}
              maneuver={nav.maneuver}
              muted={nav.muted}
              onToggleMute={nav.toggleMute}
              onRetry={nav.retry}
            />
          </View>
        ) : (
          <View style={stylesApp.topOverlay} pointerEvents="box-none">
            <View style={styles.logo}>
              <KuascuaSymbol height={52} />
            </View>
          </View>
        )}

        {/* Bottom Overlay: Controls */}
        <View style={stylesApp.bottomOverlay} pointerEvents="box-none">
          {/* Tarjeta de progreso: qué sigue y cuánto falta, legible de un vistazo */}
          {state.isTourActive && state.guidanceTarget && (
            <View style={stylesApp.nextStopCard}>
              <Text style={stylesApp.nextStopLabel}>
                {state.guidanceTarget.played ? t.headingTo : t.nextStop}
              </Text>
              <Text style={stylesApp.nextStopTitle} numberOfLines={1}>
                {state.guidanceTarget.title}
              </Text>
              <View style={stylesApp.nextStopMetaRow}>
                {state.isAudioBusy ? (
                  <Text style={stylesApp.nextStopDistance}>{t.playing}</Text>
                ) : (
                  distanceLabel !== null && (
                    <Text style={stylesApp.nextStopDistance}>{distanceLabel}</Text>
                  )
                )}
                <Text style={stylesApp.nextStopProgress}>
                  {t.stopsOf(state.playedCount, state.totalCount)}
                </Text>
              </View>
              {isFarNav && (
                <Pressable style={styles.getThereButton} onPress={nav.openExternal}>
                  <Text style={styles.getThereText}>{t.getThere}</Text>
                </Pressable>
              )}
            </View>
          )}

          {!state.isTourActive && !state.isAudioReady && (
            <View style={stylesApp.nextStopCard}>
              <Text style={stylesApp.nextStopLabel}>{t.downloadTitle}</Text>
              <Text style={stylesApp.nextStopTitle} numberOfLines={2}>
                {state.isDownloading
                  ? t.downloadingMeta(state.completed, state.total)
                  : t.downloadMeta(state.totalCount)}
              </Text>
              {state.audioStatus === 'error' && (
                <Text style={stylesApp.downloadError}>{t.downloadError}</Text>
              )}
              {state.isDownloading && state.total > 0 && (
                <View style={stylesApp.downloadProgressTrack}>
                  <View
                    style={[
                      stylesApp.downloadProgressFill,
                      {
                        width: `${Math.round(
                          (state.completed / state.total) * 100,
                        )}%`,
                      },
                    ]}
                  />
                </View>
              )}
            </View>
          )}

          {/* Una guía puede quedar lista con paradas sin audio: el bucket todavía
            no tiene ese archivo. Se avisa, pero no bloquea el recorrido. */}
          {!state.isTourActive &&
            state.isAudioReady &&
            state.audioReadyCount < state.totalCount && (
              <View style={stylesApp.nextStopCard}>
                <Text style={stylesApp.nextStopProgress}>
                  {t.audioMissing(state.audioReadyCount, state.totalCount)}
                </Text>
              </View>
            )}

          {state.isTourActive &&
            !state.guidanceTarget &&
            state.isTourComplete && (
              <View style={stylesApp.nextStopCard}>
                <Text style={stylesApp.nextStopTitle}>{t.tourComplete}</Text>
                <Text style={stylesApp.nextStopProgress}>
                  {t.stopsOf(state.playedCount, state.totalCount)}
                </Text>
              </View>
            )}

          <View style={stylesApp.mainControls} pointerEvents="box-none">
            {state.isTourActive && !state.isTourComplete && (
              <Pressable
                style={[
                  stylesApp.guideButton,
                  state.isGuideActive && stylesApp.guideButtonActive,
                ]}
                onPress={actions.toggleGuide}>
                <Text style={stylesApp.guideButtonText}>
                  {state.isGuideActive ? t.guideOn : t.guideOff}
                </Text>
              </Pressable>
            )}

            {!state.isTourActive && !state.isAudioReady ? (
              <Pressable
                style={[
                  stylesApp.startButton,
                  state.isDownloading && stylesApp.startButtonDisabled,
                ]}
                disabled={state.isDownloading}
                onPress={actions.downloadGuideAudio}>
                {state.isDownloading && (
                  <ActivityIndicator size="small" color="white" />
                )}
                {!state.isDownloading && (
                  <View style={styles.buttonContent}>
                    <DownloadIcon size={20} color="white" />
                    <Text
                      style={[stylesApp.textStartButton, styles.textNoUppercase]}>
                      {state.audioStatus === 'error'
                        ? t.downloadRetry
                        : t.downloadAction}
                    </Text>
                  </View>
                )}
              </Pressable>
            ) : !state.isTourActive ? (
              <Pressable
                style={stylesApp.startButton}
                onPress={actions.onStart}>
                <Text style={stylesApp.textStartButton}>{t.startTour}</Text>
              </Pressable>
            ) : (
              <Pressable style={stylesApp.endButton} onPress={actions.onFinish}>
                <Text style={stylesApp.textEndButton}>{t.endTour}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // A diferencia de stylesApp.container, esta capa solo posiciona los
  // overlays absolutos (top/bottom) sobre el mapa: no debe pintar fondo,
  // o taparía el mapa que queda detrás.
  overlaysLayer: {
    flex: 1,
  },
  // Deja libre la esquina del botón de volver.
  bannerContainer: {
    position: 'absolute',
    top: 52,
    left: 72,
    right: 16,
    zIndex: 1,
  },
  getThereButton: {
    marginTop: 10,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brand.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  getThereText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 15,
  },
  logo: {
    top: 12,
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    position: 'absolute',
    left: 16,
    top: 56,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 2,
  },
  backButtonText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.brand.textPrimary,
    marginTop: -2,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textNoUppercase: {
    textTransform: 'none',
  },
  guideBadge: {
    backgroundColor: 'white',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    maxWidth: 220,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  guideBadgeTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.brand.textPrimary,
  },
  guideBadgeCity: {
    fontSize: 11,
    color: '#6B7280',
  },
});

export default GuideDetail;
