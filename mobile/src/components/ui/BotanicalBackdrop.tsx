import React from 'react';
import { StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Rect, Circle } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

export const BotanicalBackdrop: React.FC = () => {
  return (
    <Svg
      width={width}
      height={height}
      style={StyleSheet.absoluteFill}
      viewBox={`0 0 ${width} ${height}`}
      pointerEvents="none"
    >
      <Defs>
        <LinearGradient id="creamSageGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FAF8F2" />
          <Stop offset="50%" stopColor="#F2F6EF" />
          <Stop offset="100%" stopColor="#E6EFE5" />
        </LinearGradient>
        <LinearGradient id="topWaveGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#DCE8DC" stopOpacity="0.85" />
          <Stop offset="100%" stopColor="#C1D7C3" stopOpacity="0.55" />
        </LinearGradient>
        <LinearGradient id="bottomWaveGrad" x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0%" stopColor="#C8DEC9" stopOpacity="0.75" />
          <Stop offset="100%" stopColor="#DFEADF" stopOpacity="0.4" />
        </LinearGradient>
      </Defs>

      {/* Base Cream-to-Sage Gradient */}
      <Rect x="0" y="0" width={width} height={height} fill="url(#creamSageGrad)" />

      {/* Top-Right Layered Botanical Sweeps */}
      <Path
        d={`M ${width * 0.35} 0 Q ${width * 0.68} 95 ${width} 55 L ${width} 0 Z`}
        fill="url(#topWaveGrad)"
      />
      <Path
        d={`M ${width * 0.62} 0 Q ${width * 0.86} 140 ${width} 125 L ${width} 0 Z`}
        fill="#B8D2BA"
        opacity={0.42}
      />

      {/* Subtle Warm Gold Botanical Accent Arc */}
      <Path
        d={`M ${width * 0.78} 0 Q ${width * 0.9} 70 ${width} 85`}
        stroke="#C49B66"
        strokeWidth="1.5"
        opacity={0.28}
        fill="none"
      />

      {/* Mid-Left Organic Sage Curve */}
      <Path
        d={`M 0 ${height * 0.22} Q ${width * 0.18} ${height * 0.3} 0 ${height * 0.44} Z`}
        fill="#DAE7DA"
        opacity={0.65}
      />

      {/* Mid-Right Subtle Ambient Glow */}
      <Circle
        cx={width * 0.92}
        cy={height * 0.56}
        r={width * 0.26}
        fill="#D6E5D6"
        opacity={0.35}
      />

      {/* Bottom-Left & Bottom-Right Layered Botanical Waves */}
      <Path
        d={`M 0 ${height * 0.82} Q ${width * 0.36} ${height * 0.91} ${width * 0.64} ${height} L 0 ${height} Z`}
        fill="url(#bottomWaveGrad)"
      />
      <Path
        d={`M ${width * 0.48} ${height} Q ${width * 0.8} ${height * 0.86} ${width} ${height * 0.9} L ${width} ${height} Z`}
        fill="#C4DBC5"
        opacity={0.55}
      />

      {/* Delicate Botanical Leaf Vein Accent */}
      <Path
        d={`M ${width * 0.08} ${height * 0.88} Q ${width * 0.22} ${height * 0.93} ${width * 0.34} ${height * 0.98}`}
        stroke="#173B2A"
        strokeWidth="1.2"
        opacity={0.09}
        fill="none"
      />
    </Svg>
  );
};
