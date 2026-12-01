import React from 'react';

export interface StructuredListRowProps extends React.HTMLAttributes<HTMLDivElement> {
  theme?: 'legacy' | 'pixel-signal';
  selected?: boolean;
  muted?: boolean;
  media?: React.ReactNode;
  children: React.ReactNode;
  actions?: React.ReactNode;
  testId?: string;
}

/**
 * StructuredListRow
 * Clean horizontal row for Likes, Matches, and member directories.
 */
export const StructuredListRow: React.FC<StructuredListRowProps> = ({
  theme = 'legacy',
  selected = false,
  muted = false,
  media,
  children,
  actions,
  testId,
  className = '',
  ...props
}) => {
  const isPixelSignal = theme === 'pixel-signal';

  const stateClass = isPixelSignal
    ? `border-[#2B4266] ${
        muted
          ? 'bg-[#070B16]/85 opacity-75'
          : selected
            ? 'bg-[#1B2C49]'
            : 'bg-[#0D172A] hover:bg-[#14213A]'
      }`
    : `border-edge ${
        muted
          ? 'bg-stage/80 opacity-75'
          : selected
            ? 'bg-slate'
            : 'bg-coal hover:bg-iron'
      }`;

  return (
    <div
      data-testid={testId}
      data-ui-theme={theme}
      className={`px-4 py-4 sm:px-5 sm:py-4.5 border-b last:border-b-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-120 ${stateClass} ${className}`}
      {...props}
    >
      <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
        {media && <div className="shrink-0">{media}</div>}
        <div className="min-w-0 flex-1">{children}</div>
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0 sm:justify-end">
          {actions}
        </div>
      )}
    </div>
  );
};
