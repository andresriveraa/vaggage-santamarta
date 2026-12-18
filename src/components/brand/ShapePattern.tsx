import React from 'react';
import {StyleProp, ViewStyle, View} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import colors from '../../constants/colors';
import {ShapeName, shapePath} from './shapes';

// Banda decorativa de formas color crema que enmarca arriba y abajo las
// pantallas de bienvenida y onboarding. `rows` es una matriz de formas por
// fila (4 columnas); cada pantalla usa su propia combinación.

type Props = {
  width: number;
  rows: ShapeName[][];
  cellHeight?: number;
  gap?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

function ShapePattern({
  width,
  rows,
  cellHeight,
  gap = 14,
  color = colors.palette.cream,
  style,
}: Props) {
  const columns = Math.max(...rows.map(row => row.length), 1);
  const cellWidth = (width - gap * (columns - 1)) / columns;
  const rowHeight = cellHeight ?? cellWidth * 0.78;
  const height = rows.length * rowHeight + (rows.length - 1) * gap;

  return (
    <View style={style} pointerEvents="none">
      <Svg width={width} height={height}>
        {rows.map((row, rowIndex) =>
          row.map((shape, colIndex) => (
            <Path
              key={`${rowIndex}-${colIndex}`}
              d={shapePath(
                shape,
                colIndex * (cellWidth + gap),
                rowIndex * (rowHeight + gap),
                cellWidth,
                rowHeight,
              )}
              fill={color}
            />
          )),
        )}
      </Svg>
    </View>
  );
}

export default ShapePattern;
