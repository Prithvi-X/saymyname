'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

export type PreviewMode = 'review' | 'presentation';

interface PrototypeChromeContextValue {
  mode: PreviewMode;
  isPresentation: boolean;
  setMode: (mode: PreviewMode) => void;
  toggleMode: () => void;
}

const PrototypeChromeContext = createContext<PrototypeChromeContextValue>({
  mode: 'review',
  isPresentation: false,
  setMode: () => {},
  toggleMode: () => {},
});

export const PrototypeChromeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const searchParams = useSearchParams();
  const urlMode = searchParams?.get('mode');
  const [mode, setModeState] = useState<PreviewMode>(
    urlMode === 'presentation' ? 'presentation' : 'review',
  );

  useEffect(() => {
    if (urlMode === 'presentation') {
      setModeState('presentation');
    } else if (urlMode === 'review') {
      setModeState('review');
    }
  }, [urlMode]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && mode === 'presentation') {
        setModeState('review');
        if (typeof window !== 'undefined') {
          const url = new URL(window.location.href);
          url.searchParams.delete('mode');
          window.history.replaceState({}, '', url.toString());
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode]);

  const setMode = (next: PreviewMode) => {
    setModeState(next);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (next === 'presentation') {
        url.searchParams.set('mode', 'presentation');
      } else {
        url.searchParams.delete('mode');
      }
      window.history.replaceState({}, '', url.toString());
    }
  };

  const toggleMode = () => setMode(mode === 'review' ? 'presentation' : 'review');

  return (
    <PrototypeChromeContext.Provider
      value={{
        mode,
        isPresentation: mode === 'presentation',
        setMode,
        toggleMode,
      }}
    >
      {children}
    </PrototypeChromeContext.Provider>
  );
};

export function usePrototypeChrome(): PrototypeChromeContextValue {
  return useContext(PrototypeChromeContext);
}
