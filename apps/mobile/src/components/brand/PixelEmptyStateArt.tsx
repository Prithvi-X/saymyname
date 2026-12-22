import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';

export type PixelEmptyStatePreset =
  | 'no-incoming-likes'
  | 'no-sent-likes'
  | 'no-discover-profiles'
  | 'no-conversations'
  | 'no-matches';

export interface PixelEmptyStateArtProps {
  preset: PixelEmptyStatePreset;
  width?: number;
  style?: StyleProp<ViewStyle>;
}

const VIEW_WIDTH = 148;
const VIEW_HEIGHT = 96;

/**
 * PixelEmptyStateArt — Exact 5-preset port from PixelSignalStudies.tsx.
 */
export const PixelEmptyStateArt = React.memo<PixelEmptyStateArtProps>(
  ({ preset, width = VIEW_WIDTH, style }) => {
    const height = Math.round((width * VIEW_HEIGHT) / VIEW_WIDTH);

    return (
      <Svg
        width={width}
        height={height}
        viewBox="0 0 148 96"
        fill="none"
        style={style}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        {/* Unified faint background architectural bed */}
        <Rect
          x={14}
          y={14}
          width={120}
          height={68}
          stroke="#2B4266"
          strokeWidth={1}
          strokeDasharray={[3, 3]}
        />

        {preset === 'no-incoming-likes' && (
          <G>
            {/* Open receptive bracket waiting calmly */}
            <Path d="M52 24H42V72H52" stroke="#1677F2" strokeWidth={3} />
            <Path d="M96 24H106V72H96" stroke="#2B4266" strokeWidth={3} />
            <Rect x={70} y={44} width={8} height={8} stroke="#35C8F4" strokeWidth={1.5} />
            <Rect x={28} y={34} width={6} height={6} fill="#1677F2" fillOpacity={0.45} />
          </G>
        )}

        {preset === 'no-sent-likes' && (
          <G>
            {/* Calm outgoing horizon line from left square anchor */}
            <Rect x={34} y={42} width={12} height={12} fill="#1677F2" />
            <Rect x={54} y={45} width={6} height={6} fill="#35C8F4" fillOpacity={0.7} />
            <Rect x={68} y={45} width={6} height={6} fill="#2B4266" />
            <Rect x={82} y={45} width={6} height={6} fill="#2B4266" fillOpacity={0.6} />
            <Rect x={104} y={42} width={10} height={10} stroke="#48699B" strokeWidth={1.5} />
          </G>
        )}

        {preset === 'no-discover-profiles' && (
          <G>
            {/* Quiet dark paused radar matrix */}
            <Rect x={46} y={28} width={12} height={12} fill="#1B2C49" />
            <Rect x={68} y={28} width={12} height={12} fill="#1677F2" fillOpacity={0.55} />
            <Rect x={90} y={28} width={12} height={12} fill="#1B2C49" />
            <Rect x={46} y={52} width={12} height={12} fill="#1B2C49" />
            <Rect x={68} y={52} width={12} height={12} fill="#1B2C49" />
            <Rect x={90} y={52} width={12} height={12} fill="#35C8F4" fillOpacity={0.45} />
          </G>
        )}

        {preset === 'no-conversations' && (
          <G>
            {/* Twin silent interval apertures */}
            <Rect x={36} y={32} width={24} height={14} stroke="#48699B" strokeWidth={1.5} />
            <Rect x={40} y={37} width={4} height={4} fill="#1677F2" />
            <Rect x={88} y={50} width={24} height={14} stroke="#2B4266" strokeWidth={1.5} />
            <Rect x={104} y={55} width={4} height={4} fill="#35C8F4" fillOpacity={0.65} />
          </G>
        )}

        {preset === 'no-matches' && (
          <G>
            {/* Two separated anchors before mutual signal */}
            <Rect x={34} y={38} width={16} height={16} fill="#1677F2" fillOpacity={0.85} />
            <Rect x={70} y={42} width={8} height={8} stroke="#48699B" strokeWidth={1.5} />
            <Rect x={98} y={38} width={16} height={16} fill="#35C8F4" fillOpacity={0.55} />
          </G>
        )}
      </Svg>
    );
  }
);

PixelEmptyStateArt.displayName = 'PixelEmptyStateArt';
