import React, {useRef, useState} from 'react';
import {
  ImageSourcePropType,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import colors from '../../constants/colors';
import fonts from '../../constants/typography';
import type {AppLang} from '../../constants/lang';
import {useAuth} from '../../context/AuthContext';
import KuascuaLogotype from '../brand/KuascuaLogotype';
import ShapePattern from '../brand/ShapePattern';
import ShapedImage from '../brand/ShapedImage';
import type {ShapeName} from '../brand/shapes';

// Bienvenida + tres pantallas de onboarding (mobile.jpg, cuadros 2 a 5).
// Se muestra una sola vez, después de elegir idioma y antes del login.

type TitlePart = {text: string; light?: boolean};

type Page = {
  title: TitlePart[];
  body: string;
  image?: {source: ImageSourcePropType; shape: ShapeName; ratio: number};
};

const IMAGES = {
  catedral: require('../../../assets/onboarding/catedral.jpg'),
  retrato: require('../../../assets/onboarding/retrato.jpg'),
  teatro: require('../../../assets/onboarding/teatro.jpg'),
};

const COPY: Record<AppLang, {pages: Page[]; next: string; finish: string}> = {
  es: {
    next: 'Siguiente',
    finish: 'Elegir mi guía',
    pages: [
      {
        title: [{text: 'Entiende '}, {text: 'lo', light: true}, {text: ' que ves'}],
        body: 'Audioguías en Bogotá que te explican cada lugar mientras lo recorres.',
      },
      {
        title: [{text: 'Elige cómo mirar la ciudad'}],
        body: 'Cada guía tiene una especialidad, como arquitectura, historia o ingeniería.',
        image: {source: IMAGES.catedral, shape: 'house', ratio: 0.74},
      },
      {
        title: [{text: 'Camina y escucha'}],
        body: 'Cuando llegas a una parada, el GPS activa su audio. Tú marcas el ritmo.',
        image: {source: IMAGES.retrato, shape: 'trapezoid', ratio: 0.66},
      },
      {
        title: [{text: 'Mira de dónde sale'}],
        body: 'En cada parada puedes consultar las fuentes de lo que escuchas.',
        image: {source: IMAGES.teatro, shape: 'bowl', ratio: 0.74},
      },
    ],
  },
  en: {
    next: 'Next',
    finish: 'Choose my guide',
    pages: [
      {
        title: [{text: 'Understand '}, {text: 'what', light: true}, {text: ' you see'}],
        body: 'Audio guides in Bogotá that explain each place as you walk through it.',
      },
      {
        title: [{text: 'Choose how to see the city'}],
        body: 'Each guide has a specialty, such as architecture, history or engineering.',
        image: {source: IMAGES.catedral, shape: 'house', ratio: 0.74},
      },
      {
        title: [{text: 'Walk and listen'}],
        body: 'When you reach a stop, GPS plays its audio. You set the pace.',
        image: {source: IMAGES.retrato, shape: 'trapezoid', ratio: 0.66},
      },
      {
        title: [{text: 'See where it comes from'}],
        body: 'At every stop you can check the sources behind what you hear.',
        image: {source: IMAGES.teatro, shape: 'bowl', ratio: 0.74},
      },
    ],
  },
};

// Bandas de formas de cada pantalla: dos filas arriba y tres abajo.
const TOP_ROWS: ShapeName[][][] = [
  [
    ['trapezoidInverted', 'square', 'trapezoidInverted', 'dome'],
    ['house', 'diamond', 'bowl', 'circle'],
  ],
  [
    ['arrow', 'dome', 'circle', 'trapezoid'],
    ['house', 'square', 'diamond', 'bowl'],
  ],
  [
    ['arrow', 'circle', 'dome', 'trapezoidInverted'],
    ['square', 'bowl', 'house', 'diamond'],
  ],
  [
    ['arrow', 'dome', 'circle', 'square'],
    ['diamond', 'house', 'trapezoid', 'bowl'],
  ],
];

const BOTTOM_ROWS: ShapeName[][][] = [
  [
    ['arrow', 'bowl', 'dome', 'square'],
    ['dome', 'circle', 'trapezoid', 'house'],
    ['dome', 'trapezoid', 'house', 'diamond'],
  ],
  [
    ['house', 'trapezoid', 'square', 'arrow'],
    ['bowl', 'square', 'trapezoid', 'circle'],
    ['dome', 'trapezoid', 'square', 'diamond'],
  ],
  [
    ['square', 'house', 'trapezoid', 'circle'],
    ['dome', 'square', 'trapezoidInverted', 'bowl'],
    ['bowl', 'trapezoid', 'house', 'diamond'],
  ],
  [
    ['bowl', 'square', 'house', 'trapezoid'],
    ['circle', 'trapezoid', 'square', 'dome'],
    ['dome', 'trapezoid', 'square', 'diamond'],
  ],
];

const SIDE_PADDING = 24;
const PATTERN_GAP = 14;
const BUTTON_HEIGHT = 50;

type Props = {
  onFinish: () => void;
};

function Onboarding({onFinish}: Props) {
  const {lang} = useAuth();
  const copy = COPY[lang];
  const {width, height} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const lastIndex = copy.pages.length - 1;

  const patternWidth = width - SIDE_PADDING * 2;
  const imageWidth = Math.min(width * 0.68, 320);
  // El botón queda centrado sobre la primera fila de la banda inferior,
  // como en el diseño. Mismas medidas que calcula ShapePattern.
  const cellWidth = (patternWidth - PATTERN_GAP * 3) / 4;
  const rowHeight = cellWidth * 0.78;
  const bottomRows = 3;
  const buttonBottom =
    insets.bottom +
    (bottomRows - 1) * (rowHeight + PATTERN_GAP) +
    rowHeight / 2 -
    BUTTON_HEIGHT / 2;

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setPageIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  const onPressButton = () => {
    if (pageIndex >= lastIndex) {
      onFinish();
      return;
    }
    const next = pageIndex + 1;
    scrollRef.current?.scrollTo({x: next * width, animated: true});
    setPageIndex(next);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}>
        {copy.pages.map((page, index) => (
          <View key={index} style={[styles.page, {width, height}]}>
            <ShapePattern
              width={patternWidth}
              rows={TOP_ROWS[index % TOP_ROWS.length]}
              style={[styles.topPattern, {top: insets.top}]}
            />

            <View style={styles.content}>
              {page.image ? (
                <ShapedImage
                  source={page.image.source}
                  shape={page.image.shape}
                  width={imageWidth}
                  height={imageWidth * page.image.ratio}
                />
              ) : (
                <KuascuaLogotype width={Math.min(width * 0.46, 220)} />
              )}
              <Text style={styles.title} accessibilityRole="header">
                {page.title.map((part, partIndex) => (
                  <Text
                    key={partIndex}
                    style={part.light ? styles.titleLight : undefined}>
                    {part.text}
                  </Text>
                ))}
              </Text>
              <Text style={styles.body}>{page.body}</Text>
            </View>

            <ShapePattern
              width={patternWidth}
              rows={BOTTOM_ROWS[index % BOTTOM_ROWS.length]}
              style={[styles.bottomPattern, {bottom: insets.bottom}]}
            />
          </View>
        ))}
      </ScrollView>

      <View
        style={[styles.footer, {bottom: buttonBottom}]}
        pointerEvents="box-none">
        <Pressable
          style={({pressed}) => [styles.button, pressed && styles.buttonPressed]}
          onPress={onPressButton}
          accessibilityRole="button">
          <Text style={styles.buttonText}>
            {pageIndex >= lastIndex ? copy.finish : copy.next}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.palette.white,
  },
  page: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  topPattern: {
    position: 'absolute',
    left: SIDE_PADDING,
  },
  bottomPattern: {
    position: 'absolute',
    left: SIDE_PADDING,
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 32,
    marginTop: -40,
  },
  title: {
    marginTop: 32,
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 30,
    color: colors.palette.black,
    textAlign: 'center',
  },
  titleLight: {
    fontFamily: fonts.regular,
  },
  body: {
    marginTop: 10,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 20,
    color: colors.palette.black,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  button: {
    backgroundColor: colors.palette.blue,
    width: '64%',
    height: BUTTON_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    fontFamily: fonts.medium,
    fontSize: 18,
    color: colors.palette.white,
  },
});

export default Onboarding;
