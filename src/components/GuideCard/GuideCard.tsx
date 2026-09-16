import React from 'react';
import {Animated, ImageBackground, Pressable, Text, StyleSheet} from 'react-native';
import {CityGuides} from '../../services/PurchasesService';
import colors from '../../constants/colors';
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

function GuideCard({
  guide,
  pointsLabel,
  citySlug,
  onPress,
  style,
  textOpacity,
  height = CARD_HEIGHT,
}: {
  guide: CityGuides;
  pointsLabel: string;
  citySlug?: string;
  onPress?: () => void;
  style?: Animated.WithAnimatedValue<import('react-native').ViewStyle>;
  textOpacity?: Animated.AnimatedInterpolation<number>;
  height?: number;
}) {
  const durationSeconds = guide.points.reduce(
    (total, point) => total + (point.duration_seconds || 0),
    0,
  );

  return (
    <Animated.View style={[styles.card, {height}, style]}>
      <Pressable style={styles.pressable} onPress={onPress}>
        <ImageBackground
          source={getCityImage(citySlug)}
          style={styles.image}
          imageStyle={styles.imageRadius}>
          <Animated.View
            style={[styles.overlay, {opacity: textOpacity ?? 1}]}
          />
          <Animated.View
            style={[styles.textContainer, {opacity: textOpacity ?? 1}]}>
            <Text style={styles.cardName} numberOfLines={2}>
              {guide.name || guide.id}
            </Text>
            <Text style={styles.cardMeta}>
              {guide.points.length} {pointsLabel} · {formatDuration(durationSeconds)}
            </Text>
          </Animated.View>
        </ImageBackground>
      </Pressable>
    </Animated.View>
  );
}
export default GuideCard;

export const CARD_HEIGHT = 170;
export const CARD_RADIUS = 20;
// Banda oscura del pie de la card. Es un alto fijo (no un %) para que el
// caption se vea igual sin importar qué tan alta sea la card.
const CAPTION_HEIGHT = 120;

const styles = StyleSheet.create({
  card: {
    borderRadius: CARD_RADIUS,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  pressable: {
    flex: 1,
  },
  image: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  imageRadius: {
    borderRadius: CARD_RADIUS,
    backgroundColor: colors.green.background,
  },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: CAPTION_HEIGHT,
    borderBottomLeftRadius: CARD_RADIUS,
    borderBottomRightRadius: CARD_RADIUS,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  textContainer: {
    padding: 18,
    gap: 6,
  },
  cardName: {
    fontSize: 19,
    fontWeight: 'bold',
    color: colors.white.primary,
    lineHeight: 24,
  },
  cardMeta: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
  },
});
