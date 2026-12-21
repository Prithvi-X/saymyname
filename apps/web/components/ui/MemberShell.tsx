import React from 'react';

export interface MemberShellProps {
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'full';
  className?: string;
}

const WIDTH_CLASSES = {
  sm: 'max-w-[680px]',
  md: 'max-w-[920px]',
  lg: 'max-w-[1080px]',
  full: 'max-w-full',
};

/**
 * Reusable MemberShell wrapper enforcing member-quiet tonal canvas (#0B0D10),
 * consistent horizontal gutters, and mobile BottomNav safe-area clearance.
 */
export const MemberShell: React.FC<MemberShellProps> = ({
  children,
  maxWidth = 'md',
  className = '',
}) => {
  return (
    <div
      data-member-shell="true"
      className="flex-1 w-full bg-[#0B0D10] text-[#F0F1EE]"
    >
      <div
        className={`w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 md:pb-12 ${WIDTH_CLASSES[maxWidth]} ${className}`}
      >
        {children}
      </div>
    </div>
  );
};

export default MemberShell;
