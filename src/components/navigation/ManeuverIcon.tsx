import React from 'react';
import Svg, {Circle, Path} from 'react-native-svg';

// Rotación de la flecha según el código de maniobra de Google Routes.
const ROTATION: Record<string, number> = {
  TURN_SLIGHT_LEFT: -45,
  TURN_LEFT: -90,
  TURN_SHARP_LEFT: -135,
  UTURN_LEFT: -180,
  TURN_SLIGHT_RIGHT: 45,
  TURN_RIGHT: 90,
  TURN_SHARP_RIGHT: 135,
  UTURN_RIGHT: 180,
  ROUNDABOUT_LEFT: -90,
  ROUNDABOUT_RIGHT: 90,
  FORK_LEFT: -30,
  FORK_RIGHT: 30,
  RAMP_LEFT: -30,
  RAMP_RIGHT: 30,
  MERGE: 0,
  STRAIGHT: 0,
  DEPART: 0,
};

interface Props {
  maneuver: string;
  size?: number;
  color?: string;
}

const ManeuverIcon = ({maneuver, size = 36, color = 'white'}: Props) => {
  if (maneuver === 'ARRIVE') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7z"
          fill={color}
        />
        <Circle cx={12} cy={9} r={2.6} fill="rgba(0,0,0,0.25)" />
      </Svg>
    );
  }
  const rotation = ROTATION[maneuver] ?? 0;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={{transform: [{rotate: `${rotation}deg`}]}}>
      <Path d="M12 3l7 8h-4.5v10h-5V11H5z" fill={color} />
    </Svg>
  );
};

export default ManeuverIcon;
