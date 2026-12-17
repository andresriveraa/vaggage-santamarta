import React from 'react';
import Svg, {Path} from 'react-native-svg';
import colors from '../../constants/colors';

// Símbolo K de Kuascua (logo.svg): poste partido en dos y dos flechas.
// Las coordenadas son las originales del archivo de diseño, por eso el
// viewBox no empieza en 0. La animación de entrada usa los mismos trazos.
export const SYMBOL_PATHS = {
  poleTop:
    'M1033.497,536.266L1016.206,542.586L1016.206,525.38C1016.206,523.997 1016.755,522.67 1017.734,521.692C1018.712,520.713 1020.039,520.164 1021.422,520.164L1028.281,520.164C1031.162,520.164 1033.497,522.499 1033.497,525.38Z',
  poleBottom: 'M1016.206,612.57L1016.206,566.306L1033.497,559.986L1033.497,612.57Z',
  armTop:
    'M1016.206,562.047L1016.206,546.845L1070.447,527.019L1078.978,531.849L1070.447,542.221Z',
  armBottom:
    'M1037.497,568.466L1037.497,558.524L1047.826,554.749L1070.566,562.796L1078.978,574.631L1070.566,580.169Z',
  // Poste completo, sin el corte que dejan las flechas.
  poleFull:
    'M1016.206,612.57L1016.206,525.38C1016.206,523.997 1016.755,522.67 1017.734,521.692C1018.712,520.713 1020.039,520.164 1021.422,520.164L1028.281,520.164C1031.162,520.164 1033.497,522.499 1033.497,525.38L1033.497,612.57Z',
};

const VIEW_BOX = '1016.206 520.164 62.772 92.406';
export const SYMBOL_RATIO = 62.772 / 92.406;

type Props = {
  height: number;
  color?: string;
};

function KuascuaSymbol({height, color = colors.palette.blue}: Props) {
  return (
    <Svg
      width={height * SYMBOL_RATIO}
      height={height}
      viewBox={VIEW_BOX}
      accessibilityRole="image"
      accessibilityLabel="Kuascua">
      <Path d={SYMBOL_PATHS.poleTop} fill={color} />
      <Path d={SYMBOL_PATHS.poleBottom} fill={color} />
      <Path d={SYMBOL_PATHS.armTop} fill={color} />
      <Path d={SYMBOL_PATHS.armBottom} fill={color} />
    </Svg>
  );
}

export default KuascuaSymbol;
