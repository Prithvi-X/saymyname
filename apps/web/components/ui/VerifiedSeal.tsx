import React, { useId } from 'react';

export interface VerifiedSealProps {
  /** Pixel size of the circular scalloped seal (default 20px). */
  size?: number;
  /** Accessible hover tooltip. */
  title?: string;
  className?: string;
  /** Optional visible text label beside the seal (default false — icon only + sr-only "Verified"). */
  showLabel?: boolean;
}

/**
 * Shared Pixel Signal Verified Seal.
 * Mathematically symmetric 10-point circular scalloped badge (rOuter=10.60, rInner=8.80)
 * in Cyan (#35C8F4) -> Signal Blue (#1677F2) with a dark #0B0D10 checkmark.
 */
export const VerifiedSeal: React.FC<VerifiedSealProps> = ({
  size = 20,
  title = 'Verified 18+ IIT Madras BS member',
  className = '',
  showLabel = false,
}) => {
  const gradId = useId();

  return (
    <span
      title={title}
      aria-label={showLabel ? undefined : 'Verified'}
      className={`inline-flex items-center justify-center gap-1.5 shrink-0 ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_0_8px_rgba(53,200,244,0.36)]"
      >
        <defs>
          <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#35C8F4" />
            <stop offset="100%" stopColor="#1677F2" />
          </linearGradient>
        </defs>
        <path
          d="M12.00 1.40L14.72 3.63L18.23 3.42L19.12 6.83L22.08 8.73L20.80 12.00L22.08 15.27L19.12 17.17L18.23 20.58L14.72 20.37L12.00 22.60L9.28 20.37L5.77 20.58L4.88 17.17L1.92 15.27L3.20 12.00L1.92 8.73L4.88 6.83L5.77 3.42L9.28 3.63Z"
          fill={`url(#${gradId})`}
        />
        <path
          d="M8.5 12.2l2.3 2.3 4.8-4.8"
          stroke="#0B0D10"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showLabel ? (
        <span className="text-xs font-medium text-[#7FB5FF]">Verified</span>
      ) : (
        <span className="sr-only">Verified</span>
      )}
    </span>
  );
};
