import React from 'react';
import { PixelSignalField } from '../pixel-signal/PixelSignalField';

export interface LegalSectionItem {
  id: string;
  title: string;
}

export interface LegalDocumentLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  statusLabel?: string;
  sections: readonly LegalSectionItem[];
  children: React.ReactNode;
}

/**
 * Long-Form Legal Document Layout (Privacy Policy & Terms of Service)
 * - Prioritizes typography and reading comfort (`max-w-[68ch]`, zero decorative pixel noise).
 * - Desktop: sticky left-rail contents navigation alongside readable legal sections.
 * - Mobile: accessible native `<details>` contents toggle without unnecessary JavaScript state.
 */
export const LegalDocumentLayout: React.FC<LegalDocumentLayoutProps> = ({
  eyebrow,
  title,
  subtitle,
  statusLabel,
  sections,
  children,
}) => {
  return (
    <div className="flex-1 bg-[#070B16] text-[#F1F5FB] font-ui">
      <header className="relative border-b border-[#2B4266]/70 bg-[#070B16] overflow-hidden">
        <PixelSignalField
          variant="ambient"
          intensity="low"
          pixelScale="medium"
          pinkAccent="none"
          className="absolute inset-0 opacity-30"
        />
        <div className="relative z-10 ps-container-shell max-w-[1040px] py-10 sm:py-14">
          <p className="text-xs sm:text-[13px] font-medium text-[#6BB5FF] mb-2">{eyebrow}</p>
          <h1 className="text-[2rem] sm:text-[2.5rem] font-semibold text-[#F1F5FB] tracking-[-0.025em] leading-[1.1] max-w-2xl">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-[#B6C3D6] mt-3 leading-relaxed max-w-2xl">
            {subtitle}
          </p>
          {statusLabel && (
            <p className="text-xs text-[#8797B0] mt-4 pt-3 border-t border-[#2B4266]/60 inline-block">
              {statusLabel}
            </p>
          )}
        </div>
      </header>

      <div className="ps-container-shell max-w-[1040px] py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Mobile Collapsible Contents Control */}
        <details className="lg:hidden rounded-[10px] border border-[#2B4266] bg-[#0D172A] px-4 py-3">
          <summary className="cursor-pointer list-none flex items-center justify-between text-sm font-medium text-[#F1F5FB] min-h-[36px] ps-focus-ring rounded-[6px]">
            <span>Document Contents</span>
            <span className="text-xs text-[#6BB5FF]">Jump to section</span>
          </summary>
          <nav aria-label="Document section navigation" className="mt-3 pt-3 border-t border-[#2B4266]">
            <ol className="flex flex-col gap-1.5 text-sm">
              {sections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    className="min-h-[40px] px-2 flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] rounded-[6px] ps-focus-ring"
                  >
                    {sec.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </details>

        {/* Desktop Sticky Contents Navigation */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24">
          <nav
            aria-label="Document section navigation"
            className="border-l border-[#2B4266] pl-4 flex flex-col gap-1.5"
          >
            <p className="text-xs font-medium text-[#8797B0] mb-1.5">Contents</p>
            {sections.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="py-1.5 text-sm text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors rounded-[4px] ps-focus-ring leading-snug"
              >
                {sec.title}
              </a>
            ))}
          </nav>
        </aside>

        {/* Narrow Long-Form Reading Column */}
        <div className="lg:col-span-8 max-w-[68ch] flex flex-col divide-y divide-[#2B4266]/70">
          {children}
        </div>
      </div>
    </div>
  );
};
