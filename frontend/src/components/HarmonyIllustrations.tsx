import React from 'react';

export const HarmonyLogo: React.FC<{ className?: string }> = ({ className = 'h-9 w-9' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <rect width="48" height="48" rx="14" className="fill-forest-800" />
    <circle cx="24" cy="24" r="14" className="stroke-tealcalm-300" strokeWidth="2" strokeDasharray="3 3" />
    <path
      d="M24 12C19.5 16.5 18 20.5 18 24C18 27.5 20.7 30.5 24 30.5C27.3 30.5 30 27.5 30 24C30 20.5 28.5 16.5 24 12Z"
      className="fill-tealcalm-400/90"
    />
    <circle cx="24" cy="33" r="3" className="fill-warmwhite" />
  </svg>
);

export const HeroHarmonyIllustration: React.FC = () => (
  <svg viewBox="0 0 460 360" fill="none" className="w-full h-auto" aria-hidden="true">
    <defs>
      <linearGradient id="bgGlow" x1="0" y1="0" x2="460" y2="360" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#dcebe3" />
        <stop offset="100%" stopColor="#d7f0ee" />
      </linearGradient>
    </defs>
    <rect x="20" y="20" width="420" height="320" rx="32" fill="url(#bgGlow)" />
    {/* Outer concentric harmony rings */}
    <circle cx="230" cy="180" r="126" stroke="#8dbba5" strokeWidth="1.5" strokeDasharray="6 6" />
    <circle cx="230" cy="180" r="92" stroke="#49aba5" strokeWidth="1.75" opacity="0.7" />
    <circle cx="230" cy="180" r="56" fill="#ffffff" fillOpacity="0.92" />

    {/* Four pillars nodes: Self, Relationships, Nature, Technology */}
    <g>
      <rect x="172" y="34" width="116" height="40" rx="20" fill="#ffffff" />
      <circle cx="192" cy="54" r="9" fill="#27624b" />
      <text x="209" y="58" fill="#153429" fontSize="12" fontWeight="600">Self-Harmony</text>
    </g>
    <g>
      <rect x="304" y="160" width="124" height="40" rx="20" fill="#ffffff" />
      <circle cx="324" cy="180" r="9" fill="#2e8f8a" />
      <text x="341" y="184" fill="#153429" fontSize="12" fontWeight="600">Relationships</text>
    </g>
    <g>
      <rect x="166" y="286" width="128" height="40" rx="20" fill="#ffffff" />
      <circle cx="186" cy="306" r="9" fill="#397c60" />
      <text x="203" y="310" fill="#153429" fontSize="12" fontWeight="600">Nature &amp; Earth</text>
    </g>
    <g>
      <rect x="32" y="160" width="118" height="40" rx="20" fill="#ffffff" />
      <circle cx="52" cy="180" r="9" fill="#1f4e3c" />
      <text x="69" y="184" fill="#153429" fontSize="12" fontWeight="600">Tech Ethics</text>
    </g>

    {/* Center lotus / growth emblem */}
    <path d="M230 144C219 158 214 170 214 182C214 191 221 198 230 198C239 198 246 191 246 182C246 170 241 158 230 144Z" fill="#27624b" />
    <path d="M214 188C204 180 199 170 202 161C211 163 220 171 224 184" fill="#49aba5" opacity="0.85" />
    <path d="M246 188C256 180 261 170 258 161C249 163 240 171 236 184" fill="#49aba5" opacity="0.85" />
    <circle cx="230" cy="206" r="4" fill="#2e8f8a" />
  </svg>
);
