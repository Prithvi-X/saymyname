'use client';

import React, { useState } from 'react';
import { APPROVED_PROGRAMME_FAMILIES } from './HomeStoryData';

/**
 * Interactive "Four Constellations" track rows for Eligibility & Independence.
 * Zero heavy card borders; hovering/focusing lights the star pixel node and domain code.
 */
export const HomeStoryTracks: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState<number>(0);

  return (
    <div
      className="relative pl-7 sm:pl-9"
      aria-label="Four approved IIT Madras non-campus BS programme families"
    >
      {/* Vertical constellation signal stem */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[9px] top-3 bottom-3 w-px bg-[linear-gradient(to_bottom,rgba(53,200,244,0.55),rgba(107,181,255,0.22),rgba(255,124,201,0.3))]"
      />

      <ul className="divide-y divide-[#2B4266]/45">
        {APPROVED_PROGRAMME_FAMILIES.map((track, idx) => {
          const isActive = idx === activeIndex;
          return (
            <li key={track.code}>
              <button
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                className="group relative w-full py-5 sm:py-6 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6 ps-focus-ring rounded-[8px] transition-colors"
              >
                {/* Constellation pixel star node anchored on the stem */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-[25px] sm:-left-[33px] top-1/2 -translate-y-1/2 transition-all duration-300 ${
                    isActive
                      ? 'w-[12px] h-[12px] bg-[#35C8F4] shadow-[0_0_16px_rgba(53,200,244,0.75)]'
                      : 'w-[7px] h-[7px] ml-[2.5px] bg-[#6BB5FF]/55 group-hover:bg-[#8CE7FF]'
                  }`}
                />

                <div className="min-w-0">
                  <p
                    className={`text-[15px] sm:text-[17px] font-semibold tracking-[-0.01em] transition-colors ${
                      isActive ? 'text-[#F1F5FB]' : 'text-[#C8D4E6] group-hover:text-[#F1F5FB]'
                    }`}
                  >
                    {track.title}
                  </p>
                  <p className="text-[12.5px] text-[#8797B0] mt-0.5">{track.pathways}</p>
                </div>

                <span
                  className={`font-mono text-[11px] sm:text-[11.5px] shrink-0 transition-colors ${
                    isActive ? 'text-[#8CE7FF]' : 'text-[#647896]'
                  }`}
                >
                  {track.domain}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
