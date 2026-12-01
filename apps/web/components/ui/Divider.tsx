import React from 'react';

export interface DividerProps extends React.HTMLAttributes<HTMLHRElement> {
  theme?: 'legacy' | 'pixel-signal';
  spacing?: 'sm' | 'md' | 'lg';
  label?: string;
}

/**
 * SayMyName Shared Divider
 */
export const Divider: React.FC<DividerProps> = ({
  theme = 'legacy',
  spacing = 'md',
  label,
  className = '',
  ...props
}) => {
  const isPixelSignal = theme === 'pixel-signal';
  const spaceMap = {
    sm: 'my-3',
    md: 'my-6',
    lg: 'my-10',
  };

  if (label) {
    return (
      <div
        data-ui-theme={theme}
        className={`flex items-center gap-4 ${spaceMap[spacing]} ${className}`}
      >
        <div className={`flex-1 h-[1px] ${isPixelSignal ? 'bg-[#2B4266]' : 'bg-edge'}`} />
        <span
          className={`text-xs font-medium font-ui select-none ${
            isPixelSignal ? 'text-[#8797B0]' : 'text-ash uppercase tracking-wider'
          }`}
        >
          {label}
        </span>
        <div className={`flex-1 h-[1px] ${isPixelSignal ? 'bg-[#2B4266]' : 'bg-edge'}`} />
      </div>
    );
  }

  return (
    <hr
      data-ui-theme={theme}
      className={`border-0 border-t w-full ${
        isPixelSignal ? 'border-[#2B4266]' : 'border-edge'
      } ${spaceMap[spacing]} ${className}`}
      {...props}
    />
  );
};
