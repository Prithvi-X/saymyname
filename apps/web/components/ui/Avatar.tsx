import React from 'react';

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  theme?: 'legacy' | 'pixel-signal';
  src?: string;
  alt?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  verified?: boolean;
}

/**
 * SayMyName Avatar & Profile Frame
 * Rectangular framing preserving signed R2 / caller-provided media rules and crisp monogram fallback.
 */
export const Avatar: React.FC<AvatarProps> = ({
  theme = 'legacy',
  src,
  alt = 'Member avatar',
  name,
  size = 'md',
  verified = false,
  className = '',
  ...props
}) => {
  const isPixelSignal = theme === 'pixel-signal';

  const sizeMap = {
    sm: 'w-8 h-8 text-xs rounded-[6px]',
    md: 'w-11 h-11 text-sm rounded-[8px]',
    lg: 'w-16 h-16 text-lg rounded-[8px]',
    xl: 'w-24 h-24 text-2xl rounded-[10px]',
  };

  const legacySizeMap = {
    sm: 'w-8 h-8 text-xs rounded-[4px]',
    md: 'w-11 h-11 text-sm rounded-[6px]',
    lg: 'w-16 h-16 text-lg rounded-[8px]',
    xl: 'w-24 h-24 text-2xl rounded-[10px]',
  };

  const initials = name
    ? name
        .split(' ')
        .filter(Boolean)
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <div
      data-ui-theme={theme}
      className={`relative inline-block shrink-0 ${className}`}
      {...props}
    >
      <div
        className={`relative overflow-hidden border flex items-center justify-center font-semibold select-none ${
          isPixelSignal
            ? `bg-[#14213A] border-[#48699B] text-[#F1F5FB] ${sizeMap[size]}`
            : `bg-iron border-edge text-silver ${legacySizeMap[size]}`
        }`}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>

      {verified && (
        <span
          title="Verified Member"
          className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-[3px] flex items-center justify-center ${
            isPixelSignal
              ? 'bg-[#132B24] border border-[#77C5A1]/60 text-[#77C5A1]'
              : 'bg-[#10241A] border border-success/60 text-success'
          }`}
        >
          <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </span>
      )}
    </div>
  );
};
