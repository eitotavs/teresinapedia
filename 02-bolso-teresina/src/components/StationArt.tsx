export function StationArt() {
  return (
    <svg
      className="art"
      aria-hidden
      viewBox="0 0 460 196"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse">
          <circle
            cx="2"
            cy="2"
            r=".85"
            fill="var(--ink-secondary)"
            opacity=".33"
          />
        </pattern>
        <pattern
          id="hatch"
          width="4"
          height="4"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V4" stroke="var(--accent)" strokeWidth="1.5" />
        </pattern>
      </defs>
      <path d="M35 23H444V166H35Z" fill="url(#dots)" />
      <circle cx="332" cy="74" r="58" fill="url(#hatch)" />
      <g stroke="var(--accent-ink)">
        <g opacity=".55" fill="var(--surface)">
          <path d="M32 152v-26h16v-16h13v19h9V96h19v46h7v-30h18v19h23v24M345 159v-40h16V84h16v55h6v-31h14v20h5v-28h19v48h12v10" />
          <path d="M75 101v31m5-31v26m5-26v27M366 90v37m5-37v37m37-21v34m6-34v34" />
        </g>
        {Array.from({ length: 7 }, (_, i) => (
          <path
            key={i}
            d={`M142 ${47 + i * 9}L${20 + i * 17} 142M142 ${47 + i * 9}L${264 - i * 17} 142`}
            strokeWidth="1.2"
          />
        ))}
        <path
          d="M142 24l-5 131h10zM134 38h16v4h-16zM12 142h270v4H12z"
          fill="var(--accent)"
        />
        <path d="M33 164h140m-117 7h60m-28 7h65m222-7h46M15 158h430" />
      </g>
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        <path d="M195 71h192l37 15H167z" fill="var(--accent)" />
        <path d="M167 86h257v11H167z" />
        <path d="M168 89h255" strokeWidth="3" />
        <path d="M196 98h11v60h-11zM357 98h11v60h-11z" fill="url(#hatch)" />
        {[218, 317].map((x) => (
          <g key={x} transform={`translate(${x},109)`}>
            <rect width="28" height="49" rx="3" fill="#2563eb" />
            <path d="M4 5h20v14H4z" stroke="white" />
            <path d="M8 12h12m-12 3h5M4 26h20" stroke="white" />
            <path
              d="M29 24c13 0 1 17 9 17s3-26 3-31l-7-7m6 7h-5v6h6"
              fill="none"
            />
          </g>
        ))}
        <path d="M164 158h249l10 5H158z" />
        <path
          d="M116 164l3-14 26-6 22-16h42l26 16 27 5 3 15z"
          fill="#2563eb"
          stroke="#93c5fd"
        />
        <path
          d="M156 144l15-12h14v12zm34-12h17l19 12h-36zM254 151h9v4h-9z"
          stroke="#bfdbfe"
        />
        <path d="M170 149h7m18 0h7m-37 10h55" stroke="#bfdbfe" />
        {[145, 235].map((x) => (
          <g key={x}>
            <circle cx={x} cy="163" r="11" />
            <circle cx={x} cy="163" r="5" fill="var(--accent)" />
          </g>
        ))}
        <path d="M102 175h290m-99 7h45m-204 0h81" strokeWidth="1" />
      </g>
    </svg>
  );
}
