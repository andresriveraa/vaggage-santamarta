import React, {useId} from 'react';
import {ImageSourcePropType} from 'react-native';
import Svg, {ClipPath, Defs, Image as SvgImage, Path} from 'react-native-svg';
import {ShapeName, shapePath} from './shapes';

// Foto recortada con una de las formas de la marca (casa, trapecio, cuenco…).

type Props = {
  source: ImageSourcePropType;
  shape: ShapeName;
  width: number;
  height: number;
};

function ShapedImage({source, shape, width, height}: Props) {
  const clipId = `shape-${useId().replace(/:/g, '')}`;
  return (
    <Svg width={width} height={height}>
      <Defs>
        <ClipPath id={clipId}>
          <Path d={shapePath(shape, 0, 0, width, height)} />
        </ClipPath>
      </Defs>
      <SvgImage
        href={source}
        x={0}
        y={0}
        width={width}
        height={height}
        preserveAspectRatio="xMidYMid slice"
        clipPath={`url(#${clipId})`}
      />
    </Svg>
  );
}

export default ShapedImage;
