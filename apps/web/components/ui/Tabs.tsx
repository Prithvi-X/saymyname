'use client';

import React, { useRef } from 'react';

export interface TabItem {
  id: string;
  label: string;
  badge?: string | number;
  icon?: React.ReactNode;
  panelId?: string;
}

export interface TabsProps {
  theme?: 'legacy' | 'pixel-signal';
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  idPrefix?: string;
  ariaLabel?: string;
  mobileWrap?: boolean;
  className?: string;
}

/**
 * SayMyName Accessible Tabs
 * Supports roving ArrowLeft / ArrowRight / Home / End keyboard navigation,
 * ARIA panel relationships, and opt-in `theme="pixel-signal"` styling.
 */
export const Tabs: React.FC<TabsProps> = ({
  theme = 'legacy',
  tabs,
  activeTab,
  onChange,
  idPrefix,
  ariaLabel = 'Tabs',
  mobileWrap = false,
  className = '',
}) => {
  const isPixelSignal = theme === 'pixel-signal';
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (tabs.length === 0) return;
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIndex = (index + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = tabs.length - 1;
    }
    if (nextIndex !== null) {
      e.preventDefault();
      const targetTab = tabs[nextIndex];
      onChange(targetTab.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      data-ui-theme={theme}
      className={`${
        mobileWrap ? 'flex flex-wrap sm:inline-flex sm:flex-nowrap' : 'inline-flex overflow-x-auto'
      } items-center border-b gap-1 w-full ${
        isPixelSignal ? 'border-[#2B4266]' : 'border-edge'
      } ${className}`}
    >
      {tabs.map((tab, index) => {
        const isActive = tab.id === activeTab;
        const tabDomId = idPrefix ? `${idPrefix}-tab-${tab.id}` : undefined;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={tabDomId}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={tab.panelId}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            className={`min-h-[44px] h-11 sm:h-12 ${
              mobileWrap ? 'px-3 sm:px-4' : 'px-4'
            } inline-flex items-center gap-2 text-sm font-medium transition-colors duration-120 relative select-none whitespace-nowrap ${
              isPixelSignal
                ? `ps-focus-ring rounded-t-[6px] ${
                    isActive
                      ? 'text-[#F1F5FB] font-semibold'
                      : 'text-[#8797B0] hover:text-[#F1F5FB]'
                  }`
                : `focus-visible:outline-2 focus-visible:outline-iris focus-visible:outline-offset-2 ${
                    isActive ? 'text-chalk font-semibold' : 'text-silver/75 hover:text-chalk'
                  }`
            }`}
          >
            {tab.icon && <span className="shrink-0">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={`text-xs px-1.5 py-0.5 rounded-[4px] border tabular-nums ${
                  isPixelSignal
                    ? isActive
                      ? 'bg-[#14213A] text-[#F1F5FB] border-[#48699B]'
                      : 'bg-[#0D172A] text-[#B6C3D6] border-[#2B4266]'
                    : isActive
                      ? 'bg-slate text-chalk border-edge'
                      : 'bg-coal text-silver border-edge/70'
                }`}
              >
                {tab.badge}
              </span>
            )}
            {isActive && (
              <span
                aria-hidden="true"
                className={`absolute bottom-0 left-0 right-0 h-[2px] ${
                  isPixelSignal ? 'bg-[#1677F2]' : 'bg-iris'
                }`}
              />
            )}
          </button>
        );
      })}
    </div>
  );
};
