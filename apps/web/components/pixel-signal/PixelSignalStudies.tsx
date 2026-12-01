import React from 'react';

/**
 * Pixel Signal Influence Studies (Phase 2 — Visual Constitution Prototypes)
 *
 * Standalone SVG/CSS exploration components demonstrating how pixels can inform
 * mutual connection, dissolution, loading, empty states, and connection status
 * without replacing production product components in this phase.
 */

export interface ConnectionSignalStudyProps {
  state?: 'approaching' | 'aligned';
  className?: string;
}

/** Study B: Two independent pixel constellations converging to form one central signal. */
export const ConnectionSignalStudy: React.FC<ConnectionSignalStudyProps> = ({
  state = 'aligned',
  className = '',
}) => {
  const isAligned = state === 'aligned';
  const offset = isAligned ? 0 : 14;

  return (
    <svg
      width="220"
      height="88"
      viewBox="0 0 220 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={`Connection signal study (${state})`}
    >
      <title>{`Connection Signal Study - ${state}`}</title>
      {/* Left identity cluster */}
      <g transform={`translate(${-offset}, 0)`}>
        <rect x="26" y="24" width="12" height="12" fill="#1249A8" fillOpacity="0.45" />
        <rect x="42" y="24" width="12" height="12" fill="#1677F2" fillOpacity="0.72" />
        <rect x="42" y="40" width="12" height="12" fill="#1677F2" />
        <rect x="58" y="40" width="12" height="12" fill="#35C8F4" />
        <rect x="42" y="56" width="12" height="12" fill="#1677F2" fillOpacity="0.65" />
        <rect x="74" y="40" width="8" height="8" fill="#6BB5FF" fillOpacity="0.85" />
      </g>

      {/* Central interval mutual resolution */}
      {isAligned ? (
        <g>
          <rect x="96" y="30" width="4" height="28" fill="#35C8F4" fillOpacity="0.55" />
          <rect x="120" y="30" width="4" height="28" fill="#35C8F4" fillOpacity="0.55" />
          <rect x="105" y="39" width="10" height="10" fill="#EB37A8" />
        </g>
      ) : (
        <rect x="107" y="41" width="6" height="6" stroke="#2B4266" strokeWidth="1.5" />
      )}

      {/* Right identity cluster */}
      <g transform={`translate(${offset}, 0)`}>
        <rect x="138" y="40" width="8" height="8" fill="#6BB5FF" fillOpacity="0.85" />
        <rect x="150" y="40" width="12" height="12" fill="#35C8F4" />
        <rect x="166" y="24" width="12" height="12" fill="#1677F2" fillOpacity="0.65" />
        <rect x="166" y="40" width="12" height="12" fill="#1677F2" />
        <rect x="166" y="56" width="12" height="12" fill="#1677F2" fillOpacity="0.72" />
        <rect x="182" y="56" width="12" height="12" fill="#1249A8" fillOpacity="0.45" />
      </g>
    </svg>
  );
};

/** Study C: Controlled rightward dissolution from dense cluster to single receding fragments. */
export const PixelDissolutionStudy: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    width="220"
    height="88"
    viewBox="0 0 220 88"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    role="img"
    aria-label="Pixel dissolution study"
  >
    <title>Pixel Dissolution Study</title>
    {/* Core Anchor */}
    <rect x="24" y="20" width="16" height="16" fill="#1677F2" />
    <rect x="24" y="40" width="16" height="16" fill="#35C8F4" />
    <rect x="24" y="60" width="16" height="16" fill="#1249A8" />
    <rect x="44" y="20" width="16" height="16" fill="#35C8F4" fillOpacity="0.82" />
    <rect x="44" y="40" width="16" height="16" fill="#1677F2" fillOpacity="0.9" />
    {/* Mid Dispersion */}
    <rect x="66" y="28" width="12" height="12" fill="#1677F2" fillOpacity="0.68" />
    <rect x="66" y="48" width="12" height="12" fill="#243C8F" fillOpacity="0.75" />
    <rect x="86" y="20" width="10" height="10" fill="#35C8F4" fillOpacity="0.54" />
    <rect x="90" y="42" width="10" height="10" fill="#1677F2" fillOpacity="0.48" />
    <rect x="88" y="62" width="8" height="8" fill="#EB37A8" fillOpacity="0.55" />
    {/* Far Dissipation */}
    <rect x="116" y="30" width="8" height="8" fill="#1677F2" fillOpacity="0.34" />
    <rect x="128" y="52" width="6" height="6" fill="#35C8F4" fillOpacity="0.32" />
    <rect x="150" y="24" width="6" height="6" fill="#1677F2" fillOpacity="0.22" />
    <rect x="164" y="44" width="4" height="4" fill="#6BB5FF" fillOpacity="0.22" />
    <rect x="186" y="36" width="4" height="4" fill="#1677F2" fillOpacity="0.14" />
  </svg>
);

export interface PixelLoadingIdentityProps {
  motion?: 'static' | 'subtle';
  label?: string;
  className?: string;
}

/** Study D: Architectural 5-module pixel progress signal (no spinning circles). */
export const PixelLoadingIdentity: React.FC<PixelLoadingIdentityProps> = ({
  motion = 'static',
  label = 'Synchronizing signal',
  className = '',
}) => {
  const animated = motion === 'subtle';
  return (
    <div
      className={`inline-flex items-center gap-3 ${className}`}
      role="status"
      aria-label={label}
    >
      <svg
        width="64"
        height="16"
        viewBox="0 0 64 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="2" y="5" width="6" height="6" fill="#1249A8" className={animated ? 'smn-ps-load-0' : undefined} />
        <rect x="14" y="5" width="6" height="6" fill="#1677F2" className={animated ? 'smn-ps-load-1' : undefined} />
        <rect x="26" y="4" width="8" height="8" fill="#35C8F4" className={animated ? 'smn-ps-load-2' : undefined} />
        <rect x="40" y="5" width="6" height="6" fill="#1677F2" fillOpacity="0.7" className={animated ? 'smn-ps-load-3' : undefined} />
        <rect x="52" y="5" width="6" height="6" fill="#EB37A8" fillOpacity="0.85" className={animated ? 'smn-ps-load-4' : undefined} />
      </svg>
      <span className="sr-only">{label}</span>
    </div>
  );
};

export type PixelEmptyStatePreset =
  | 'no-incoming-likes'
  | 'no-sent-likes'
  | 'no-discover-profiles'
  | 'no-conversations'
  | 'no-matches';

export interface PixelEmptyStateStudyProps {
  preset: PixelEmptyStatePreset;
  className?: string;
}

/** Study E: Unified visual constitution for calm empty-state placeholders (design study only). */
export const PixelEmptyStateStudy: React.FC<PixelEmptyStateStudyProps> = ({
  preset,
  className = '',
}) => {
  return (
    <svg
      width="148"
      height="96"
      viewBox="0 0 148 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={`Empty state composition: ${preset}`}
    >
      <title>{`Empty state visual study - ${preset}`}</title>
      {/* Unified faint background architectural bed */}
      <rect x="14" y="14" width="120" height="68" stroke="#2B4266" strokeWidth="1" strokeDasharray="3 3" />

      {preset === 'no-incoming-likes' && (
        <g>
          {/* Open receptive bracket waiting calmly */}
          <path d="M52 24H42V72H52" stroke="#1677F2" strokeWidth="3" />
          <path d="M96 24H106V72H96" stroke="#2B4266" strokeWidth="3" />
          <rect x="70" y="44" width="8" height="8" stroke="#35C8F4" strokeWidth="1.5" />
          <rect x="28" y="34" width="6" height="6" fill="#1677F2" fillOpacity="0.45" />
        </g>
      )}

      {preset === 'no-sent-likes' && (
        <g>
          {/* Calm outgoing horizon line from left square anchor */}
          <rect x="34" y="42" width="12" height="12" fill="#1677F2" />
          <rect x="54" y="45" width="6" height="6" fill="#35C8F4" fillOpacity="0.7" />
          <rect x="68" y="45" width="6" height="6" fill="#2B4266" />
          <rect x="82" y="45" width="6" height="6" fill="#2B4266" fillOpacity="0.6" />
          <rect x="104" y="42" width="10" height="10" stroke="#48699B" strokeWidth="1.5" />
        </g>
      )}

      {preset === 'no-discover-profiles' && (
        <g>
          {/* Quiet dark paused radar matrix */}
          <rect x="46" y="28" width="12" height="12" fill="#1B2C49" />
          <rect x="68" y="28" width="12" height="12" fill="#1677F2" fillOpacity="0.55" />
          <rect x="90" y="28" width="12" height="12" fill="#1B2C49" />
          <rect x="46" y="52" width="12" height="12" fill="#1B2C49" />
          <rect x="68" y="52" width="12" height="12" fill="#1B2C49" />
          <rect x="90" y="52" width="12" height="12" fill="#35C8F4" fillOpacity="0.45" />
        </g>
      )}

      {preset === 'no-conversations' && (
        <g>
          {/* Twin silent interval apertures */}
          <rect x="36" y="32" width="24" height="14" stroke="#48699B" strokeWidth="1.5" />
          <rect x="40" y="37" width="4" height="4" fill="#1677F2" />
          <rect x="88" y="50" width="24" height="14" stroke="#2B4266" strokeWidth="1.5" />
          <rect x="104" y="55" width="4" height="4" fill="#35C8F4" fillOpacity="0.65" />
        </g>
      )}

      {preset === 'no-matches' && (
        <g>
          {/* Two separated anchors before mutual signal */}
          <rect x="34" y="38" width="16" height="16" fill="#1677F2" fillOpacity="0.85" />
          <rect x="70" y="42" width="8" height="8" stroke="#48699B" strokeWidth="1.5" />
          <rect x="98" y="38" width="16" height="16" fill="#35C8F4" fillOpacity="0.55" />
        </g>
      )}
    </svg>
  );
};

export interface PixelConnectionIndicatorProps {
  status: 'connecting' | 'connected' | 'reconnecting';
  className?: string;
}

/** Study F: Compact status signal distinguishing states by pattern and accessible text + color. */
export const PixelConnectionIndicator: React.FC<PixelConnectionIndicatorProps> = ({
  status,
  className = '',
}) => {
  const meta = {
    connecting: { label: 'Connecting signal', color: '#6BB5FF' },
    connected: { label: 'Signal active', color: '#77C5A1' },
    reconnecting: { label: 'Reconnecting', color: '#E6BC69' },
  }[status];

  return (
    <span
      className={`inline-flex items-center gap-2 text-xs font-medium text-[#B6C3D6] ${className}`}
      role="status"
    >
      <svg width="22" height="10" viewBox="0 0 22 10" fill="none" aria-hidden="true">
        {status === 'connected' && (
          <>
            <rect x="1" y="3" width="4" height="4" fill={meta.color} />
            <rect x="8" y="2" width="6" height="6" fill={meta.color} />
            <rect x="17" y="3" width="4" height="4" fill={meta.color} />
          </>
        )}
        {status === 'connecting' && (
          <>
            <rect x="1" y="3" width="4" height="4" fill={meta.color} />
            <rect x="9" y="3" width="4" height="4" stroke={meta.color} strokeWidth="1.2" />
            <rect x="17" y="3" width="4" height="4" stroke="#48699B" strokeWidth="1.2" />
          </>
        )}
        {status === 'reconnecting' && (
          <>
            <rect x="1" y="1" width="4" height="4" fill={meta.color} />
            <rect x="9" y="5" width="4" height="4" fill={meta.color} />
            <rect x="17" y="1" width="4" height="4" stroke={meta.color} strokeWidth="1.2" />
          </>
        )}
      </svg>
      <span>{meta.label}</span>
    </span>
  );
};
