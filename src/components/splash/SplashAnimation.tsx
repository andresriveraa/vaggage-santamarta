import React, {useEffect, useRef} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
} from 'react-native';
import Svg, {
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import colors from '../../constants/colors';
import {SYMBOL_PATHS} from '../brand/KuascuaSymbol';

// Animación de entrada "K poste" (Animación de inicio - K poste.html, variante
// fondo azul): el poste sube desde la base, la flecha superior sale de su
// interior cortándolo, la inferior la sigue y una luz de vitrina recorre la K.
// Dura ~4 s; con "Reducir movimiento" activo solo aparece con un fundido.

const AnimatedG = Animated.createAnimatedComponent(G);

const BG = colors.palette.blue;
const FG = colors.palette.white;
// Luz azul translúcida sobre la K blanca, como en la variante de fondo azul.
const HIGHLIGHT = BG;

const VIEW_BOX = {x: 1004, y: 512, w: 87, h: 109};
const STAGE_WIDTH = 150;

const ease = (a: number, b: number, c: number, d: number) =>
  Easing.bezier(a, b, c, d);

const timing = (
  value: Animated.Value,
  duration: number,
  delay: number,
  easing: (t: number) => number,
) =>
  Animated.timing(value, {
    toValue: 1,
    duration,
    delay,
    easing,
    useNativeDriver: false,
  });

type Props = {
  // Se llama cuando la animación terminó y la pantalla ya se desvaneció.
  onFinish: () => void;
  // Mientras sea false, la animación se queda en su último cuadro esperando
  // (por ejemplo, a que termine de cargar la sesión).
  canFinish?: boolean;
};

function SplashAnimation({onFinish, canFinish = true}: Props) {
  const pole = useRef(new Animated.Value(0)).current;
  const armTop = useRef(new Animated.Value(0)).current;
  const armBottom = useRef(new Animated.Value(0)).current;
  const shine = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const symbolOpacity = useRef(new Animated.Value(1)).current;
  const [played, setPlayed] = React.useState(false);

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then(reduceMotion => {
      if (cancelled) {
        return;
      }
      if (reduceMotion) {
        pole.setValue(1);
        armTop.setValue(1);
        armBottom.setValue(1);
        symbolOpacity.setValue(0);
        Animated.timing(symbolOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: false,
        }).start(() => setPlayed(true));
        return;
      }
      Animated.parallel([
        timing(pole, 1000, 0, ease(0.4, 0, 0.2, 1)),
        timing(armTop, 1100, 950, ease(0.33, 0, 0.15, 1)),
        timing(armBottom, 1100, 1350, ease(0.33, 0, 0.15, 1)),
        timing(shine, 1400, 2550, ease(0.45, 0, 0.55, 1)),
      ]).start(() => setPlayed(true));
    });
    return () => {
      cancelled = true;
    };
  }, [pole, armTop, armBottom, shine, symbolOpacity]);

  useEffect(() => {
    if (!played || !canFinish) {
      return;
    }
    Animated.timing(opacity, {
      toValue: 0,
      duration: 450,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(() => onFinish());
  }, [played, canFinish, opacity, onFinish]);

  const poleY = pole.interpolate({inputRange: [0, 1], outputRange: [93, 0]});
  const armTopX = armTop.interpolate({inputRange: [0, 1], outputRange: [-75, 0]});
  const armTopY = armTop.interpolate({inputRange: [0, 1], outputRange: [27.4, 0]});
  const armBottomX = armBottom.interpolate({inputRange: [0, 1], outputRange: [-46, 0]});
  const armBottomY = armBottom.interpolate({inputRange: [0, 1], outputRange: [-16.3, 0]});
  // La franja de luz cruza la K de izquierda a derecha.
  const shineX = shine.interpolate({
    inputRange: [0, 1],
    outputRange: [-VIEW_BOX.w * 1.2, VIEW_BOX.w * 1.2],
  });
  const shineOpacity = shine.interpolate({
    inputRange: [0, 0.001, 0.999, 1],
    outputRange: [0, 1, 1, 0],
  });

  return (
    <Animated.View
      style={[styles.container, {opacity}]}
      accessibilityRole="image"
      accessibilityLabel="Kuascua">
      <Animated.View style={{opacity: symbolOpacity}}>
        <View style={styles.stage}>
          <Svg
            width="100%"
            height="100%"
            viewBox={`${VIEW_BOX.x} ${VIEW_BOX.y} ${VIEW_BOX.w} ${VIEW_BOX.h}`}>
            <Defs>
              {/* Línea de suelo: el poste no se ve por debajo de la base. */}
              <ClipPath id="clipPole">
                <Rect x={1000} y={500} width={100} height={112.57} />
              </ClipPath>
              {/* La flecha superior sale desde dentro del poste. */}
              <ClipPath id="clipTop">
                <Rect x={1016.206} y={500} width={100} height={140} />
              </ClipPath>
              {/* La flecha inferior sale de su ranura. */}
              <ClipPath id="clipBot">
                <Polygon points="1037.497,557.77 1100,534.9 1100,640 1037.497,640" />
              </ClipPath>
              {/* La luz solo se ve sobre la K terminada. */}
              <ClipPath id="clipLogo">
                <Path d={SYMBOL_PATHS.poleTop} />
                <Path d={SYMBOL_PATHS.poleBottom} />
                <Path d={SYMBOL_PATHS.armTop} />
                <Path d={SYMBOL_PATHS.armBottom} />
              </ClipPath>
              <LinearGradient
                id="shineGradient"
                x1="0"
                y1="0.35"
                x2="1"
                y2="0.65">
                <Stop offset="0.32" stopColor={HIGHLIGHT} stopOpacity={0} />
                <Stop offset="0.5" stopColor={HIGHLIGHT} stopOpacity={0.45} />
                <Stop offset="0.68" stopColor={HIGHLIGHT} stopOpacity={0} />
              </LinearGradient>
            </Defs>

            {/* 1. Poste completo */}
            <G clipPath="url(#clipPole)">
              <AnimatedG translateY={poleY}>
                <Path d={SYMBOL_PATHS.poleFull} fill={FG} />
              </AnimatedG>
            </G>

            {/* 2. Flecha superior: un borde del color del fondo corta el poste */}
            <G clipPath="url(#clipTop)">
              <AnimatedG translateX={armTopX} translateY={armTopY}>
                <Path
                  d={SYMBOL_PATHS.armTop}
                  fill="none"
                  stroke={BG}
                  strokeWidth={8}
                  strokeLinejoin="miter"
                />
                <Path d={SYMBOL_PATHS.armTop} fill={FG} />
              </AnimatedG>
            </G>

            {/* 3. Flecha inferior */}
            <G clipPath="url(#clipBot)">
              <AnimatedG translateX={armBottomX} translateY={armBottomY}>
                <Path d={SYMBOL_PATHS.armBottom} fill={FG} />
              </AnimatedG>
            </G>

            {/* 4. Luz de vitrina */}
            <G clipPath="url(#clipLogo)">
              <AnimatedG translateX={shineX} opacity={shineOpacity}>
                <Rect
                  x={VIEW_BOX.x}
                  y={VIEW_BOX.y}
                  width={VIEW_BOX.w}
                  height={VIEW_BOX.h}
                  fill="url(#shineGradient)"
                />
              </AnimatedG>
            </G>
          </Svg>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  stage: {
    width: STAGE_WIDTH,
    aspectRatio: VIEW_BOX.w / VIEW_BOX.h,
  },
});

export default SplashAnimation;
