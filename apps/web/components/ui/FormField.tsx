import React from 'react';

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  helperText?: string;
  error?: string | null;
  rightMeta?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Consistent dark FormField wrapper for member workspace forms.
 */
export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  helperText,
  error,
  rightMeta,
  children,
  className = '',
}) => {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={htmlFor}
          className="text-[13px] font-medium text-[#A6B0BC]"
        >
          {label}
        </label>
        {rightMeta && <span className="text-[11px] text-[#6F7A87] tabular-nums">{rightMeta}</span>}
      </div>
      {children}
      {error ? (
        <p role="alert" className="text-[12px] text-[#F07878]">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-[11.5px] text-[#6F7A87]">{helperText}</p>
      ) : null}
    </div>
  );
};

export const memberInputClassName =
  'w-full min-h-[44px] px-3.5 rounded-[10px] bg-[#0E1116] border border-white/[0.08] text-[14px] text-[#F0F1EE] placeholder:text-[#6F7A87] focus:border-[#2F7CF6] focus:outline-none transition-colors';

export const memberTextareaClassName =
  'w-full px-3.5 py-2.5 rounded-[10px] bg-[#0E1116] border border-white/[0.08] text-[14px] text-[#F0F1EE] placeholder:text-[#6F7A87] focus:border-[#2F7CF6] focus:outline-none transition-colors resize-y';

export default FormField;
