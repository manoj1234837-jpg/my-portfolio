export function GMLogo({
  size = 40,
  glow = true,
  className = '',
}: {
  size?: number;
  glow?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      style={glow ? { filter: 'drop-shadow(0 0 10px rgba(0, 229, 255, 0.35))' } : undefined}
      aria-label="GM Neural Nexus Logo"
    >
      <rect width="64" height="64" rx="14" fill="#050816" />
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="12"
        stroke="url(#gm_grad)"
        strokeWidth="2"
        strokeOpacity="0.9"
      />
      {/* Processor pins */}
      <path
        d="M20 4V11M32 4V11M44 4V11M20 53V60M32 53V60M44 53V60M4 20H11M4 32H11M4 44H11M53 20H60M53 32H60M53 44H60"
        stroke="var(--nn-primary, #00E5FF)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />
      {/* Inner chip */}
      <rect
        x="11"
        y="11"
        width="42"
        height="42"
        rx="8"
        fill="#0B1220"
        stroke="var(--nn-secondary, #8B5CF6)"
        strokeWidth="1.6"
      />
      <circle cx="17" cy="17" r="1.8" fill="var(--nn-primary, #00E5FF)" />
      <circle cx="47" cy="47" r="1.8" fill="var(--nn-secondary, #8B5CF6)" />
      {/* G and M processor traces */}
      <path
        d="M29 24H21.5C19.5 24 18 25.5 18 27.5V36.5C18 38.5 19.5 40 21.5 40H28.5V33H24.5"
        stroke="var(--nn-primary, #00E5FF)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M33 40V24L39.5 32.5L46 24V40"
        stroke="#F1F5F9"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="gm_grad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00E5FF" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
    </svg>
  );
}
