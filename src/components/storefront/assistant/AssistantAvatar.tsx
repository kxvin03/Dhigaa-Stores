'use client';

import React, { useId } from 'react';

/**
 * Dhigaa AI avatar (original artwork): a friendly zari-gold robot assistant with
 * glowing eyes and an antenna sparkle, on a kumkum-maroon disc. When animated,
 * the eyes blink and the sparkles twinkle. Static copy: /public/assistant/dhigaa-ai-avatar.svg
 */
export default function AssistantAvatar({
  size = 40,
  animated = false,
  className,
}: {
  size?: number;
  animated?: boolean;
  className?: string;
}) {
  const id = useId().replace(/:/g, '');
  const gold = `dai-gold-${id}`;
  const core = `dai-core-${id}`;
  const glow = `dai-glow-${id}`;
  const clip = `dai-clip-${id}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="Dhigaa AI"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gold} x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F6E2A8" />
          <stop offset="0.45" stopColor="#D4AE62" />
          <stop offset="0.75" stopColor="#B8924A" />
          <stop offset="1" stopColor="#8A6A2E" />
        </linearGradient>
        <radialGradient id={core} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#A3283C" />
          <stop offset="0.55" stopColor="#6B1527" />
          <stop offset="1" stopColor="#2E1218" />
        </radialGradient>
        <radialGradient id={glow} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF8E4" />
          <stop offset="0.6" stopColor="#F6E2A8" />
          <stop offset="1" stopColor="#F6E2A8" stopOpacity="0" />
        </radialGradient>
        <clipPath id={clip}>
          <circle cx="32" cy="32" r="28" />
        </clipPath>
      </defs>

      {/* Disc */}
      <circle cx="32" cy="32" r="30" fill={`url(#${core})`} />

      {/* Shoulders with a kurta-style neckline */}
      <g clipPath={`url(#${clip})`}>
        <path d="M14 64v-6.5C14 52.3 18.3 48 23.5 48h17c5.2 0 9.5 4.3 9.5 9.5V64z" fill={`url(#${gold})`} opacity="0.92" />
        <path d="M28 48l4 4.6 4-4.6" fill="none" stroke="#6B1527" strokeWidth="1.4" strokeLinejoin="round" />
      </g>

      {/* Zari rim */}
      <circle cx="32" cy="32" r="29" fill="none" stroke={`url(#${gold})`} strokeWidth="2.4" />

      {/* Antenna with sparkle */}
      <path d="M32 15.5v-5" stroke={`url(#${gold})`} strokeWidth="2" strokeLinecap="round" />
      <path
        className={animated ? 'dai-twinkle-slow' : undefined}
        style={{ transformOrigin: '32px 8.6px' }}
        d="M32 4.8c.5 2.6 1.2 3.3 3.8 3.8-2.6.5-3.3 1.2-3.8 3.8-.5-2.6-1.2-3.3-3.8-3.8 2.6-.5 3.3-1.2 3.8-3.8z"
        fill="#FFF6DD"
      />

      {/* Ears and head */}
      <rect x="11.4" y="26" width="4" height="9" rx="2" fill={`url(#${gold})`} />
      <rect x="48.6" y="26" width="4" height="9" rx="2" fill={`url(#${gold})`} />
      <rect x="14.5" y="15" width="35" height="29" rx="11" fill={`url(#${gold})`} />

      {/* Face screen */}
      <rect x="18.5" y="19.5" width="27" height="20" rx="7.5" fill="#2A0F16" />
      <ellipse cx="26.2" cy="28" rx="5" ry="6" fill={`url(#${glow})`} opacity="0.5" />
      <ellipse cx="37.8" cy="28" rx="5" ry="6" fill={`url(#${glow})`} opacity="0.5" />
      <g className={animated ? 'dai-blink' : undefined}>
        <rect x="24" y="24.4" width="4.4" height="7.2" rx="2.2" fill="#FFF6DD" />
        <rect x="35.6" y="24.4" width="4.4" height="7.2" rx="2.2" fill="#FFF6DD" />
      </g>
      <path d="M27.8 34.6q4.2 2.9 8.4 0" fill="none" stroke="#F6E2A8" strokeWidth="1.8" strokeLinecap="round" />

      {/* AI sparkle over the rim */}
      <path
        className={animated ? 'dai-twinkle' : undefined}
        style={{ transformOrigin: '51.5px 11.5px' }}
        d="M51.5 6.5c.5 3.6 1.4 4.5 5 5-3.6.5-4.5 1.4-5 5-.5-3.6-1.4-4.5-5-5 3.6-.5 4.5-1.4 5-5z"
        fill="#FFF6DD"
        stroke="#B8924A"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
