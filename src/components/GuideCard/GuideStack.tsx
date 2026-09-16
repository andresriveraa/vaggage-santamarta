import React, {useCallback, useMemo, useRef, useState} from 'react';
import {
  Animated,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {CityGuides} from '../../services/PurchasesService';
import GuideCard from './GuideCard';

// Carrusel vertical estilo Apple Wallet ("Manage Your Cards"): la card enfocada
// queda centrada y por encima de todas; las que ya pasaron se abanican HACIA
// ARRIBA y las que vienen HACIA ABAJO, ocupando todo el alto disponible.
//
// `progress` es la posición continua del carrusel: progress === i significa
// "la card i está enfocada". Arrastrar hacia arriba (dy < 0) aumenta progress.
// Para cada card, d = progress - index: d > 0 => ya pasó (arriba),
// d < 0 => todavía viene (abajo).

const CARD_HEIGHT_RATIO = 1 / 3; // del alto disponible
const CARD_HEIGHT_RANGE: [number, number] = [230, 420];
const VISIBLE_ABOVE = 3; // cards del abanico de arriba
const VISIBLE_BELOW = 3; // cards del abanico de abajo
const SCALE_STEP_ABOVE = 0.1; // las de arriba casi no se achican (como Wallet)
const SCALE_STEP_BELOW = 0.1;
const OPACITY_STEP_ABOVE = 0.2;
const OPACITY_STEP_BELOW = 0.2;
const MIN_OPACITY = 0.2;
const PEEK = 90; // asomo visible de cada card apilada, arriba y abajo
const STEP_RATIO = 0.5; // px de arrastre (sobre el alto de card) por paso
const STEP_RANGE: [number, number] = [90, 170];
const VELOCITY_PROJECTION = 0.4; // cuánto proyecta un flick (vy en px/ms)
const SPRING = {friction: 9, tension: 60, useNativeDriver: true};

// d de cada parada del abanico, de la más lejana abajo a la más lejana arriba.
const FAN_OFFSETS = Array.from(
  {length: VISIBLE_BELOW + VISIBLE_ABOVE + 1},
  (_unused, i) => i - VISIBLE_BELOW,
);

type Navigation = NativeStackNavigationProp<{MapGuide: {guide?: CityGuides}}>;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function GuideStack({
  guides,
  pointsLabel,
  citySlug,
}: {
  guides: CityGuides[];
  pointsLabel: string;
  citySlug?: string;
}) {
  const navigation = useNavigation<Navigation>();
  const count = guides.length;
  const maxProgress = Math.max(0, count - 1);

  const [available, setAvailable] = useState(0);
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    setAvailable(event.nativeEvent.layout.height);
  }, []);

  const metrics = useMemo(() => {
    if (!available) {
      return null;
    }
    const cardHeight = clamp(
      available * CARD_HEIGHT_RATIO,
      ...CARD_HEIGHT_RANGE,
    );
    return {
      cardHeight,
      peekAbove: PEEK,
      gapBelow: PEEK,
      stepPx: clamp(cardHeight * STEP_RATIO, ...STEP_RANGE),
    };
  }, [available]);

  const progress = useRef(new Animated.Value(0)).current;
  const progressValue = useRef(0);
  const dragStart = useRef(0);

  // El PanResponder se crea una sola vez, así que lee lo mutable por ref.
  const maxProgressRef = useRef(maxProgress);
  maxProgressRef.current = maxProgress;
  const stepPxRef = useRef(STEP_RANGE[0]);
  stepPxRef.current = metrics?.stepPx ?? STEP_RANGE[0];

  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);

  const commitProgress = useCallback((value: number) => {
    progressValue.current = value;
    const nextActive = Math.round(value);
    if (nextActive !== activeIndexRef.current) {
      activeIndexRef.current = nextActive;
      setActiveIndex(nextActive);
    }
  }, []);

  const snapTo = useCallback(
    (target: number) => {
      const clamped = clamp(target, 0, maxProgressRef.current);
      commitProgress(clamped);
      Animated.spring(progress, {toValue: clamped, ...SPRING}).start();
    },
    [commitProgress, progress],
  );

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        maxProgressRef.current > 0 &&
        Math.abs(gesture.dy) > 6 &&
        Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        dragStart.current = progressValue.current;
        // Si venía un spring corriendo, arrancamos desde donde quedó visualmente.
        progress.stopAnimation(value => {
          progressValue.current = value;
          dragStart.current = value;
        });
      },
      onPanResponderMove: (_evt, gesture) => {
        // dy < 0 (arrastre hacia arriba) => avanzamos a la siguiente card.
        const next = clamp(
          dragStart.current - gesture.dy / stepPxRef.current,
          0,
          maxProgressRef.current,
        );
        progressValue.current = next;
        progress.setValue(next);
        const nextActive = Math.round(next);
        if (nextActive !== activeIndexRef.current) {
          activeIndexRef.current = nextActive;
          setActiveIndex(nextActive);
        }
      },
      onPanResponderRelease: (_evt, gesture) => {
        const current = progressValue.current;
        const projected = current - gesture.vy * VELOCITY_PROJECTION;
        // Un flick puede completar el paso, pero nunca saltar más de una card.
        const target = clamp(
          Math.round(projected),
          Math.floor(current),
          Math.ceil(current),
        );
        snapTo(target);
      },
      onPanResponderTerminate: () => {
        snapTo(Math.round(progressValue.current));
      },
    }),
  ).current;

  const cards = useMemo(() => {
    const peekAbove = metrics?.peekAbove ?? PEEK;
    const gapBelow = metrics?.gapBelow ?? PEEK;
    return guides.map((_guide, index) => {
      const inputRange = FAN_OFFSETS.map(d => index + d);
      const translateY = progress.interpolate({
        inputRange,
        // d > 0 => la card ya pasó y sube; d < 0 => todavía espera abajo.
        outputRange: FAN_OFFSETS.map(d => -(d >= 0 ? peekAbove : gapBelow) * d),
        extrapolate: 'clamp',
      });
      const scale = progress.interpolate({
        inputRange,
        outputRange: FAN_OFFSETS.map(d =>
          d >= 0 ? 1 - SCALE_STEP_ABOVE * d : 1 + SCALE_STEP_BELOW * d,
        ),
        extrapolate: 'clamp',
      });
      const opacity = progress.interpolate({
        // Paradas del abanico + un stop extra a cada lado que lleva a 0, para
        // que la card desaparezca antes de salirse del contenedor.
        inputRange: [
          index - VISIBLE_BELOW - 0.6,
          ...inputRange,
          index + VISIBLE_ABOVE + 0.6,
        ],
        outputRange: [
          0,
          ...FAN_OFFSETS.map(d =>
            Math.max(
              MIN_OPACITY,
              d >= 0 ? 1 - OPACITY_STEP_ABOVE * d : 1 + OPACITY_STEP_BELOW * d,
            ),
          ),
          0,
        ],
        extrapolate: 'clamp',
      });
      // Solo la card enfocada muestra su texto; las vecinas se desvanecen a
      // un simple asomo de foto para que no se note el texto encimado.
      const textOpacity = progress.interpolate({
        inputRange: [index - 0.85, index, index + 0.85],
        outputRange: [0, 1, 0],
        extrapolate: 'clamp',
      });
      return {translateY, scale, opacity, textOpacity};
    });
  }, [guides, metrics, progress]);

  // El zIndex animado no reordena de forma confiable (sobre todo en Android),
  // así que además pintamos en orden: las más lejanas al foco primero, la
  // enfocada de última => siempre queda por encima de la anterior y la siguiente.
  const paintOrder = useMemo(
    () =>
      guides
        .map((_guide, index) => index)
        .sort((a, b) => Math.abs(b - activeIndex) - Math.abs(a - activeIndex)),
    [guides, activeIndex],
  );

  return (
    <Animated.View
      style={styles.container}
      onLayout={onLayout}
      {...panResponder.panHandlers}>
      {metrics &&
        paintOrder.map(index => {
          const guide = guides[index];
          const distance = Math.abs(index - activeIndex);
          const card = cards[index];
          return (
            <Animated.View
              key={guide.id}
              style={[
                styles.cardWrapper,
                {
                  marginTop: -metrics.cardHeight / 2,
                  zIndex: count - distance,
                  opacity: card.opacity,
                  transform: [
                    {translateY: card.translateY},
                    {scale: card.scale},
                  ],
                },
              ]}>
              <GuideCard
                guide={guide}
                pointsLabel={pointsLabel}
                citySlug={citySlug}
                height={metrics.cardHeight}
                textOpacity={card.textOpacity}
                style={{elevation: Math.max(1, 12 - distance * 2)}}
                onPress={() => {
                  // Tocar una card del stack la trae al centro en vez de abrirla.
                  if (index !== activeIndexRef.current) {
                    snapTo(index);
                    return;
                  }
                  navigation.navigate('MapGuide', {guide});
                }}
              />
            </Animated.View>
          );
        })}
    </Animated.View>
  );
}
export default GuideStack;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // El abanico se extiende más allá del contenedor (PEEK * VISIBLE_ABOVE
    // puede superar el medio alto disponible); sin recorte las cards se pintan
    // encima de los tabs de ciudad y del título.
    overflow: 'hidden',
  },
  cardWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
  },
});
