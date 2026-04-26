import React from "react";

export const Logo = ({ size = 36 }) => (
  <div className="flex items-center gap-2 no-tap" data-testid="app-logo">
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <defs>
        <linearGradient id="pl-g" x1="0" y1="0" x2="48" y2="48">
          <stop offset="0%" stopColor="#F5D061" />
          <stop offset="100%" stopColor="#D4AF37" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="12" stroke="url(#pl-g)" strokeWidth="1.5" fill="rgba(212,175,55,0.06)" />
      <path d="M16 12 V36 M16 12 H26 a6 6 0 0 1 6 6 v0 a6 6 0 0 1 -6 6 H16" stroke="url(#pl-g)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <line x1="14" y1="40" x2="34" y2="40" stroke="#D4AF37" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
    <div className="leading-none">
      <div className="font-serif-pl text-xl tracking-tight text-white">ParshLedger</div>
      <div className="text-[10px] uppercase tracking-[0.25em] text-[#D4AF37]/80">Premium Ledger</div>
    </div>
  </div>
);

export default Logo;
