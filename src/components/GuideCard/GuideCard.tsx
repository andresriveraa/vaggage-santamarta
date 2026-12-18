import React, {useState} from 'react';
import {
  ImageBackground,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {CityGuides} from '../../services/PurchasesService';
import colors from '../../constants/colors';
import fonts from '../../constants/typography';
import {getCityImage} from '../../constants/cityImages';

export function formatDuration(totalSeconds: number): string {
  const totalMinutes = Math.max(1, Math.round(totalSeconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) {
    return `${minutes} min`;
  }
  if (minutes === 0) {
    return `${hours} h`;
  }
  return `${hours} h ${minutes} min`;
}

// Tarjeta de "Tus guías" (mobile.jpg, último cuadro): foto de fondo y un panel
// crema con una de las formas de la marca (trapecio o casa, alternando),
// con título, descripción, datos de la guía y el botón naranja "comenzar".

export type GuideCardShape = 'trapezoid' | 'house';

type Props = {
  guide: CityGuides;
  citySlug?: string;
  shape: GuideCardShape;
  pointsLabel: string;
  startLabel: string;
  onPress: () => void;
};

const PANEL_INSET = 0.07; // cuánto se angosta el trapecio arriba, por lado
const ROOF = 22; // alto del techo de la forma "casa"

function GuideCard({
  guide,
  citySlug,
  shape,
  pointsLabel,
  startLabel,
  onPress,
}: Props) {
  const [panelSize, setPanelSize] = useState({width: 0, height: 0});
  const durationSeconds = guide.points.reduce(
    (total, point) => total + (point.duration_seconds || 0),
    0,
  );

  const onPanelLayout = (event: LayoutChangeEvent) => {
    const {width, height} = event.nativeEvent.layout;
    setPanelSize({width, height});
  };

  const {width: pw, height: ph} = panelSize;
  const panelPath =
    shape === 'house'
      ? `M0,${ROOF}L${pw / 2},0L${pw},${ROOF}L${pw},${ph}L0,${ph}Z`
      : `M${pw * PANEL_INSET},0L${pw * (1 - PANEL_INSET)},0L${pw},${ph}L0,${ph}Z`;

  // El trapecio se angosta arriba: el texto deja ese margen extra.
  const contentInset =
    shape === 'trapezoid' ? panelSize.width * PANEL_INSET + 14 : 22;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${guide.name}. ${startLabel}`}
      style={({pressed}) => [styles.card, pressed && styles.cardPressed]}>
      <ImageBackground
        source={guide.imageUrl ? {uri: guide.imageUrl} : getCityImage(citySlug)}
        style={styles.image}>
        <View
          style={[styles.panel, shape === 'trapezoid' && styles.panelWide]}
          onLayout={onPanelLayout}>
          {panelSize.width > 0 ? (
            <Svg
              style={StyleSheet.absoluteFill}
              width={panelSize.width}
              height={panelSize.height}>
              <Path
                d={panelPath}
                fill={colors.palette.cream}
              />
            </Svg>
          ) : null}

          <View
            style={[
              styles.panelContent,
              {
                paddingTop: shape === 'house' ? ROOF + 10 : 16,
                paddingHorizontal: contentInset,
              },
            ]}>
            <Text style={styles.title} numberOfLines={2}>
              {guide.name || guide.id}
            </Text>
            {guide.description ? (
              <Text style={styles.description} numberOfLines={2}>
                {guide.description}
              </Text>
            ) : null}
          </View>

          <View
            style={[
              styles.meta,
              {paddingHorizontal: shape === 'trapezoid' ? 22 : 16},
            ]}>
            <Text style={styles.metaText}>
              {guide.points.length} {pointsLabel}
            </Text>
            <Text style={styles.metaText}>{formatDuration(durationSeconds)}.</Text>
            {guide.category ? (
              <Text style={styles.metaText} numberOfLines={1}>
                {guide.category}.
              </Text>
            ) : null}
          </View>

          <View style={styles.startBar}>
            <Text style={styles.startText}>{startLabel}</Text>
          </View>
        </View>
      </ImageBackground>
    </Pressable>
  );
}

export default GuideCard;

const styles = StyleSheet.create({
  card: {
    width: '100%',
    aspectRatio: 1.18,
    backgroundColor: colors.palette.black,
    overflow: 'hidden',
  },
  cardPressed: {
    opacity: 0.92,
  },
  image: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  panel: {
    width: '86%',
    marginBottom: '6%',
  },
  panelWide: {
    width: '94%',
  },
  panelContent: {
    gap: 6,
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: 20,
    lineHeight: 22,
    color: colors.palette.blue,
  },
  description: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 17,
    color: colors.palette.black,
  },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 8,
    gap: 8,
  },
  metaText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.palette.black,
    flexShrink: 1,
  },
  startBar: {
    height: 40,
    backgroundColor: colors.palette.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startText: {
    fontFamily: fonts.medium,
    fontSize: 18,
    color: colors.palette.white,
  },
});
