export function Streaks() {
  return (
    <svg
      className="splash-streaks"
      viewBox="0 0 390 844"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="edge" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#D8AD43" stopOpacity="0" />
          <stop offset="0.35" stopColor="#D8AD43" stopOpacity="0.95" />
          <stop offset="0.7" stopColor="#fff1c2" stopOpacity="1" />
          <stop offset="1" stopColor="#D8AD43" stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id="logo-glow" cx="50%" cy="46%" r="32%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
      </defs>
      <rect width="390" height="844" fill="#000" />
      <rect width="390" height="844" fill="#0E0E0C" opacity="0.35" />
      <ellipse cx="195" cy="390" rx="170" ry="90" fill="url(#logo-glow)" />
      <g transform="rotate(-28 195 422)">
        <rect x="-160" y="40" width="760" height="78" rx="22" fill="#070707" stroke="url(#edge)" strokeWidth="1.6" />
        <rect x="-120" y="150" width="720" height="34" rx="14" fill="#050505" stroke="#D8AD43" strokeOpacity="0.75" />
        <rect x="-180" y="470" width="800" height="96" rx="26" fill="#0a0a0a" stroke="url(#edge)" strokeWidth="1.7" />
        <rect x="-90" y="600" width="700" height="28" rx="12" fill="#000" stroke="#D8AD43" strokeOpacity="0.55" />
        <rect x="-140" y="690" width="760" height="54" rx="18" fill="#080808" stroke="#D8AD43" strokeOpacity="0.8" />
      </g>
      <g fill="none" stroke="#D8AD43" filter="url(#soft)">
        <path d="M-20 150 C 90 90, 220 70, 420 10" strokeWidth="1.4" opacity="0.85" />
        <path d="M-30 250 C 120 170, 240 150, 430 80" strokeWidth="2.2" opacity="0.55" />
        <path d="M-10 620 C 140 540, 250 520, 430 450" strokeWidth="1.6" opacity="0.7" />
        <path d="M20 760 C 150 690, 260 670, 420 600" strokeWidth="2" opacity="0.45" />
      </g>
      <circle cx="48" cy="560" r="3" fill="#fff6d0" opacity="0.9" />
      <circle cx="330" cy="210" r="2.5" fill="#fff6d0" opacity="0.8" />
    </svg>
  );
}
