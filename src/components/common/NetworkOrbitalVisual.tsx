export function NetworkOrbitalVisual() {
  return (
    <div
      className="relative mx-auto flex aspect-square w-full max-w-[440px] items-center justify-center"
      aria-hidden="true"
    >
      {/* Ambient radial glow */}
      <div
        className="absolute inset-6 rounded-full opacity-55 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 45% 45%, rgba(195,7,63,0.38), rgba(111,34,50,0.22) 55%, transparent 75%)',
        }}
      />

      <svg
        viewBox="0 0 420 420"
        className="relative h-full w-full drop-shadow-[0_0_24px_rgba(149,7,64,0.2)]"
        fill="none"
      >
        <defs>
          <linearGradient id="gathrRing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C3073F" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#950740" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#4E4E50" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="gathrCore" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C3073F" />
            <stop offset="100%" stopColor="#6F2232" />
          </linearGradient>
        </defs>

        {/* Concentric consent rings */}
        <circle cx="210" cy="210" r="176" stroke="url(#gathrRing)" strokeWidth="1" strokeDasharray="4 6" />
        <circle cx="210" cy="210" r="132" stroke="url(#gathrRing)" strokeWidth="1.25" />
        <circle cx="210" cy="210" r="84" stroke="rgba(195,7,63,0.45)" strokeWidth="1.25" />

        {/* Selective connection arcs */}
        <path
          d="M210 78 C 285 95, 325 148, 342 210"
          stroke="#C3073F"
          strokeWidth="1.5"
          strokeOpacity="0.7"
        />
        <path
          d="M95 148 C 135 128, 178 135, 210 210"
          stroke="#950740"
          strokeWidth="1.5"
          strokeOpacity="0.75"
        />
        <path
          d="M210 210 C 245 245, 282 268, 304 304"
          stroke="#C3073F"
          strokeWidth="1.5"
          strokeOpacity="0.65"
        />
        <path
          d="M116 304 C 150 268, 176 238, 210 210"
          stroke="#6F2232"
          strokeWidth="1.5"
          strokeOpacity="0.85"
        />

        {/* Event core */}
        <circle cx="210" cy="210" r="24" fill="url(#gathrCore)" stroke="#F5F5F7" strokeOpacity="0.25" strokeWidth="1.5" />
        <circle cx="210" cy="210" r="7" fill="#F5F5F7" />

        {/* Opted-in participant nodes */}
        <g>
          <circle cx="210" cy="78" r="10" fill="#26262B" stroke="#C3073F" strokeWidth="2" />
          <circle cx="210" cy="78" r="3.5" fill="#F5F5F7" />
        </g>
        <g>
          <circle cx="342" cy="210" r="11" fill="#26262B" stroke="#C3073F" strokeWidth="2" />
          <circle cx="342" cy="210" r="4" fill="#FF6B93" />
        </g>
        <g>
          <circle cx="95" cy="148" r="9" fill="#26262B" stroke="#950740" strokeWidth="2" />
          <circle cx="95" cy="148" r="3" fill="#F5F5F7" />
        </g>
        <g>
          <circle cx="304" cy="304" r="9" fill="#26262B" stroke="#C3073F" strokeWidth="2" />
          <circle cx="304" cy="304" r="3" fill="#F5F5F7" />
        </g>
        <g>
          <circle cx="116" cy="304" r="8" fill="#26262B" stroke="#6F2232" strokeWidth="2" />
          <circle cx="116" cy="304" r="2.5" fill="#B8B8C2" />
        </g>

        {/* Unconnected outer nodes (private by default) */}
        <circle cx="62" cy="242" r="5" fill="#26262B" stroke="#4E4E50" strokeWidth="1.5" />
        <circle cx="336" cy="108" r="5" fill="#26262B" stroke="#4E4E50" strokeWidth="1.5" />
        <circle cx="210" cy="384" r="5" fill="#26262B" stroke="#4E4E50" strokeWidth="1.5" />
      </svg>
    </div>
  )
}
