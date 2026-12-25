import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import {
  BookOpen,
  Calendar,
  Gamepad2,
  Mic,
  Sparkles,
} from 'lucide-react-native';

export interface InterestIconProps {
  label: string;
  size?: number;
  color?: string;
}

/**
 * Shared bespoke SVG icon renderer for curated & custom member interests (React Native).
 * Mirrors apps/web/components/ui/InterestIcon.tsx keyword matching 1:1.
 */
export function InterestIcon({
  label,
  size = 14,
  color = '#35C8F4',
}: InterestIconProps) {
  const k = label.toLowerCase();
  const base = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
  };
  const stroke = {
    stroke: color,
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  if (k.includes('aero') || k.includes('space') || k.includes('astro') || k.includes('rocket')) {
    return (
      <Svg {...base}>
        <Path {...stroke} d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z" />
        <Path {...stroke} d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z" />
        <Path {...stroke} d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
        <Path {...stroke} d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
      </Svg>
    );
  }
  if (k.includes('travel') || k.includes('trip') || k.includes('flight') || k.includes('wander') || k.includes('road')) {
    return (
      <Svg {...base}>
        <Path {...stroke} d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2Z" />
      </Svg>
    );
  }
  if (k.includes('cook') || k.includes('bak') || k.includes('food') || k.includes('culin') || k.includes('chef') || k.includes('street')) {
    return (
      <Svg {...base}>
        <Path {...stroke} d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z" />
        <Line {...stroke} x1={6} x2={18} y1={17} y2={17} />
      </Svg>
    );
  }
  if (k.includes('cycl') || k.includes('bike') || k.includes('bicycle')) {
    return (
      <Svg {...base}>
        <Circle {...stroke} cx={18.5} cy={17.5} r={3.5} />
        <Circle {...stroke} cx={5.5} cy={17.5} r={3.5} />
        <Circle {...stroke} cx={15} cy={5} r={1} />
        <Path {...stroke} d="M12 17.5V14l-3-3 4-3 2 3h2" />
      </Svg>
    );
  }
  if (k.includes('cinema') || k.includes('movie') || k.includes('film') || k.includes('series') || k.includes('anime') || k.includes('drama')) {
    return (
      <Svg {...base}>
        <Path {...stroke} d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z" />
        <Path {...stroke} d="m6.2 5.3 3.1 3.9" />
        <Path {...stroke} d="m12.4 3.4 3.1 4" />
        <Path {...stroke} d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
      </Svg>
    );
  }
  if (k.includes('coffee') || k.includes('tea') || k.includes('chai') || k.includes('cafe')) {
    return (
      <Svg {...base}>
        <Path {...stroke} d="M10 2v2" />
        <Path {...stroke} d="M14 2v2" />
        <Path {...stroke} d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" />
        <Path {...stroke} d="M6 2v2" />
      </Svg>
    );
  }
  if (k.includes('photo') || k.includes('camera')) {
    return (
      <Svg {...base}>
        <Path {...stroke} d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
        <Circle {...stroke} cx={12} cy={13} r={3} />
      </Svg>
    );
  }
  if (k.includes('machine') || k.includes('ml') || k.includes('ai') || k.includes('deep') || k.includes('robot')) {
    return (
      <Svg {...base}>
        <Circle {...stroke} cx={6} cy={6} r={2.5} />
        <Circle {...stroke} cx={18} cy={6} r={2.5} />
        <Circle {...stroke} cx={12} cy={18} r={2.5} />
        <Path {...stroke} d="M8.5 6h7" />
        <Path {...stroke} d="m7.2 8.2 3.6 7.6" />
        <Path {...stroke} d="m16.8 8.2-3.6 7.6" />
      </Svg>
    );
  }
  if (k.includes('stat') || k.includes('math') || k.includes('data') || k.includes('quant') || k.includes('finan') || k.includes('invest')) {
    return (
      <Svg {...base}>
        <Path {...stroke} d="M3 3v18h18" />
        <Path {...stroke} d="M7 16c1.5 0 2.5-8 5-8s3.5 8 5 8 2.5-2 3-3" />
      </Svg>
    );
  }
  if (k.includes('embed') || k.includes('arduino') || k.includes('circuit') || k.includes('electron') || k.includes('hard')) {
    return (
      <Svg {...base}>
        <Rect {...stroke} x={6} y={6} width={12} height={12} rx={2} />
        <Rect {...stroke} x={10} y={10} width={4} height={4} />
        <Path {...stroke} d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
      </Svg>
    );
  }
  if (k.includes('open') || k.includes('code') || k.includes('dev') || k.includes('prog') || k.includes('soft') || k.includes('web') || k.includes('cyber') || k.includes('hack')) {
    return (
      <Svg {...base}>
        <Line {...stroke} x1={6} x2={6} y1={3} y2={15} />
        <Circle {...stroke} cx={18} cy={6} r={3} />
        <Circle {...stroke} cx={6} cy={18} r={3} />
        <Path {...stroke} d="M18 9a9 9 0 0 1-9 9" />
      </Svg>
    );
  }
  if (k.includes('chess') || k.includes('strat') || k.includes('board')) {
    return (
      <Svg {...base}>
        <Path {...stroke} d="M5 20h14" />
        <Path {...stroke} d="M7 20v-4l1-5h8l1 5v4" />
        <Path {...stroke} d="M6 7h12v4H6Z" />
        <Path {...stroke} d="M7 7V4h2.5v2h1V4h3v2h1V4H17v3" />
      </Svg>
    );
  }
  if (k.includes('night') || k.includes('study call') || k.includes('moon') || k.includes('stargaz')) {
    return (
      <Svg {...base}>
        <Path {...stroke} d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </Svg>
    );
  }
  if (k.includes('music') || k.includes('sing') || k.includes('guitar') || k.includes('piano') || k.includes('dance')) {
    return (
      <Svg {...base}>
        <Path {...stroke} d="M9 18V5l12-2v13" />
        <Circle {...stroke} cx={6} cy={18} r={3} />
        <Circle {...stroke} cx={18} cy={16} r={3} />
      </Svg>
    );
  }
  if (k.includes('lit') || k.includes('phil') || k.includes('book') || k.includes('read') || k.includes('writ') || k.includes('poet') || k.includes('hist')) {
    return <BookOpen size={size} color={color} strokeWidth={1.75} />;
  }
  if (k.includes('hik') || k.includes('trek') || k.includes('mount') || k.includes('nature') || k.includes('camp') || k.includes('beach') || k.includes('garden')) {
    return (
      <Svg {...base}>
        <Path {...stroke} d="m8 3 4 8 5-5 5 15H2L8 3z" />
      </Svg>
    );
  }
  if (k.includes('run') || k.includes('gym') || k.includes('fit') || k.includes('work') || k.includes('yoga') || k.includes('swim')) {
    return (
      <Svg {...base}>
        <Path {...stroke} d="m6.5 6.5 11 11" />
        <Path {...stroke} d="m21 21-1-1" />
        <Path {...stroke} d="m3 3 1 1" />
        <Path {...stroke} d="m18 22 4-4" />
        <Path {...stroke} d="m2 6 4-4" />
        <Path {...stroke} d="m3 10 7-7" />
        <Path {...stroke} d="m14 21 7-7" />
      </Svg>
    );
  }
  if (k.includes('art') || k.includes('sketch') || k.includes('draw') || k.includes('design') || k.includes('paint') || k.includes('origami') || k.includes('callig')) {
    return (
      <Svg {...base}>
        <Path {...stroke} d="M12 19l7-7 3 3-7 7-3-3z" />
        <Path {...stroke} d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
        <Path {...stroke} d="M2 2l7.586 7.586" />
        <Circle {...stroke} cx={11} cy={11} r={2} />
      </Svg>
    );
  }
  if (k.includes('game') || k.includes('gaming') || k.includes('esport') || k.includes('valorant') || k.includes('f1') || k.includes('formula')) {
    return <Gamepad2 size={size} color={color} strokeWidth={1.75} />;
  }
  if (k.includes('pod') || k.includes('comedy') || k.includes('stand') || k.includes('audio') || k.includes('debat')) {
    return <Mic size={size} color={color} strokeWidth={1.75} />;
  }
  if (k.includes('event') || k.includes('fest') || k.includes('plan') || k.includes('volunteer')) {
    return <Calendar size={size} color={color} strokeWidth={1.75} />;
  }
  if (k.includes('badminton') || k.includes('sport') || k.includes('cricket') || k.includes('foot') || k.includes('tennis') || k.includes('basket')) {
    return (
      <Svg {...base}>
        <Circle {...stroke} cx={12} cy={12} r={9} />
        <Path {...stroke} d="M3.6 9h16.8" />
        <Path {...stroke} d="M3.6 15h16.8" />
        <Path {...stroke} d="M11.5 3a17 17 0 0 0 0 18" />
        <Path {...stroke} d="M12.5 3a17 17 0 0 1 0 18" />
      </Svg>
    );
  }
  if (k.includes('pet') || k.includes('dog') || k.includes('cat')) {
    return (
      <Svg {...base}>
        <Circle {...stroke} cx={11} cy={4} r={2} />
        <Circle {...stroke} cx={18} cy={8} r={2} />
        <Circle {...stroke} cx={20} cy={16} r={2} />
        <Path {...stroke} d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z" />
      </Svg>
    );
  }

  return <Sparkles size={size} color={color} strokeWidth={1.75} />;
}
