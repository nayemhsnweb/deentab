export function DeenTabLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dt-bg" x1="16" y1="8" x2="112" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0D3B2E" />
          <stop offset="55%" stopColor="#08241C" />
          <stop offset="100%" stopColor="#05140F" />
        </linearGradient>
        <linearGradient
          id="dt-emerald"
          x1="32"
          y1="24"
          x2="96"
          y2="104"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id="dt-gold" x1="70" y1="30" x2="94" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EAD098" />
          <stop offset="100%" stopColor="#C8A253" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="116" height="116" rx="28" fill="url(#dt-bg)" />
      <rect
        x="7"
        y="7"
        width="114"
        height="114"
        rx="27"
        stroke="#10B981"
        strokeOpacity="0.32"
        strokeWidth="2"
      />
      <rect
        x="26"
        y="26"
        width="76"
        height="76"
        rx="14"
        stroke="#D6B879"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      <rect
        x="26"
        y="26"
        width="76"
        height="76"
        rx="14"
        transform="rotate(45 64 64)"
        stroke="#10B981"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      <path
        d="M72.5 34.5C56.2 35.8 43.5 49.4 43.5 66C43.5 83.4 57.6 97.5 75 97.5C82.4 97.5 89.2 94.9 94.6 90.6C82.6 92.2 71.5 83.8 69.8 71.8C68.1 59.8 76.2 48.5 88 46.2C83.5 39.2 78.3 35.1 72.5 34.5Z"
        fill="url(#dt-emerald)"
      />
      <path
        d="M84 34L86.4 40.6L93 43L86.4 45.4L84 52L81.6 45.4L75 43L81.6 40.6L84 34Z"
        fill="url(#dt-gold)"
      />
    </svg>
  );
}
