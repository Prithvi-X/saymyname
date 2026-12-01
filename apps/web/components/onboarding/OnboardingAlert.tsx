import React from 'react';

export interface OnboardingAlertProps {
  variant?: 'danger' | 'warning' | 'info' | 'success';
  children: React.ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<OnboardingAlertProps['variant']>, string> = {
  danger: 'bg-[#34161D] border-[#F07878]/45 text-[#F8B4B4]',
  warning: 'bg-[#2E2412] border-[#E6BC69]/45 text-[#F6DFA8]',
  info: 'bg-[#0A1430] border-[#48699B] text-[#8CE7FF]',
  success: 'bg-[#132B24] border-[#77C5A1]/45 text-[#A7E6C8]',
};

export const OnboardingAlert: React.FC<OnboardingAlertProps> = ({
  variant = 'danger',
  children,
  className = '',
}) => {
  return (
    <div
      role={variant === 'danger' || variant === 'warning' ? 'alert' : 'status'}
      className={`rounded-[8px] border px-4 py-3 text-[13px] leading-relaxed ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </div>
  );
};
