export function CalorArt() {
  return (
    <svg
      className="art w-full h-auto"
      aria-hidden="true"
      viewBox="0 0 460 196"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <pattern
          id="ambiente-dots"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          <circle
            cx="2"
            cy="2"
            r=".85"
            fill="var(--ink-secondary)"
            opacity=".33"
          />
        </pattern>
        <pattern
          id="ambiente-hatch"
          width="4"
          height="4"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V4" stroke="var(--accent)" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* Grid de pontos */}
      <path d="M26 22H442V166H26Z" fill="url(#ambiente-dots)" />

      {/* Sol central acima do termômetro */}
      <g stroke="var(--accent-ink)">
        <circle cx="230" cy="54" r="36" fill="url(#ambiente-hatch)" strokeWidth="1.3" />
        <path d="M174 54h14m84 0h14M190 26l10 10m60-10l-10 10M230 12v10" strokeWidth="1.4" />
      </g>

      {/* Lado esquerdo: Copa de árvore + sombra fresca */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        {/* Sombra projetada hachurada no chão */}
        <ellipse
          cx="118"
          cy="158"
          rx="62"
          ry="7"
          fill="url(#ambiente-hatch)"
          stroke="none"
          opacity=".85"
        />
        {/* Tronco e galhos */}
        <path d="M110 158l4-52h10l4 52" fill="var(--surface)" />
        <path d="M119 124l-16-14m16 8l18-12" strokeWidth="1.5" />
        {/* Copa frondosa */}
        <path
          d="M74 114a22 22 0 0 1 8-42 26 26 0 0 1 48-6 24 24 0 0 1 36 16 20 20 0 0 1-4 36H78z"
          fill="var(--surface)"
        />
        <circle cx="102" cy="88" r="14" fill="url(#ambiente-hatch)" stroke="none" opacity=".7" />
        <circle cx="136" cy="96" r="12" fill="url(#ambiente-hatch)" stroke="none" opacity=".55" />
        <path d="M88 102a14 14 0 0 1 16-12m20 4a12 12 0 0 1 14 10" strokeWidth="1.2" opacity=".7" />
      </g>

      {/* Lado direito: Asfalto e blocos urbanos irradiando calor */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        <path d="M286 158v-42h28v-18h26v60M348 158v-54h28v24h20v-18h22v48" fill="var(--surface)" />
        <path d="M298 124h6m0 10h6m26-26h6m0 10h6m0 10h6m36-10h6m0 10h6" strokeWidth="1.2" />
        {/* Faixa de asfalto */}
        <path d="M276 158l14-12h132l12 12z" fill="var(--accent)" opacity=".25" stroke="var(--accent-ink)" />
        {/* Ondas de calor subindo */}
        <path
          d="M300 94c-4-7 4-13 0-20M326 84c-4-7 4-13 0-20M362 92c-4-7 4-13 0-20M394 100c-4-7 4-13 0-20"
          stroke="#2563eb"
          strokeWidth="1.6"
        />
      </g>

      {/* Termômetro central dividindo sombra × asfalto */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        <path d="M218 42a12 12 0 0 1 24 0v72a23 23 0 1 1-24 0z" />
        <rect x="226" y="54" width="8" height="72" rx="4" fill="#2563eb" stroke="none" />
        <circle cx="230" cy="134" r="13.5" fill="#2563eb" stroke="var(--bg)" strokeWidth="2.2" />
        <circle cx="225" cy="129" r="2.6" fill="white" opacity=".8" stroke="none" />
        {/* Marcas laterais */}
        {[58, 70, 82, 94, 106].map((y) => (
          <path key={y} d={`M208 ${y}h7m30 0h7`} strokeWidth="1.2" />
        ))}
      </g>

      {/* Linhas de base */}
      <g stroke="var(--accent-ink)" strokeWidth="1">
        <path d="M16 158h428" />
        <path d="M44 168h118m48 0h96m28 0h48" opacity=".75" />
        <path d="M108 176h74m60 0h78" opacity=".55" />
      </g>
    </svg>
  );
}

export function QueimadasArt() {
  return (
    <svg
      className="art w-full h-auto"
      aria-hidden="true"
      viewBox="0 0 460 196"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <pattern
          id="queimadas-dots"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          <circle
            cx="2"
            cy="2"
            r=".85"
            fill="var(--ink-secondary)"
            opacity=".33"
          />
        </pattern>
        <pattern
          id="queimadas-hatch"
          width="4"
          height="4"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V4" stroke="var(--accent)" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* Grid de pontos */}
      <path d="M26 22H442V166H26Z" fill="url(#queimadas-dots)" />

      {/* Rosa dos ventos / disco hachurado ao fundo */}
      <g stroke="var(--accent-ink)">
        <circle cx="152" cy="84" r="54" fill="url(#queimadas-hatch)" strokeWidth="1.2" />
        <circle cx="152" cy="84" r="40" strokeDasharray="3 4" strokeWidth="1" opacity=".55" />
        <path d="M152 22v124M90 84h124" strokeWidth=".9" opacity=".4" />
        <text
          x="152"
          y="20"
          fontSize="9"
          fontFamily="var(--mono)"
          fontWeight="600"
          fill="var(--accent-ink)"
          stroke="none"
          textAnchor="middle"
        >
          NE → OSO
        </text>
      </g>

      {/* Pluma diagonal de fumaça vinda dos focos no horizonte */}
      <path
        d="M396 138c-28-46-88-68-156-68-56 0-112 10-162 24 44-24 102-44 166-48 76-4 134 26 168 92z"
        fill="url(#queimadas-hatch)"
        stroke="var(--accent-ink)"
        strokeWidth="1.2"
        opacity=".7"
      />

      {/* Linhas de fluxo de vento (NE → SO) */}
      <g stroke="var(--accent-ink)" strokeWidth="1.5">
        <path d="M352 44c-54-6-102 6-148 22m8-6l-8 6 9 4" />
        <path d="M326 68c-44-2-84 8-124 22m8-6l-8 6 9 4" />
        <path d="M294 94c-34 2-66 10-96 20" strokeDasharray="4 4" strokeWidth="1.2" />
      </g>

      {/* Biruta técnica em mastro */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        <path d="M108 158V52" strokeWidth="2.4" />
        <path d="M108 58l14-6m-14 6l14 14" strokeWidth="1.2" />
        {/* Cone listrado da biruta apontando para a esquerda/baixo */}
        <path
          d="M122 52l68 6-2 18-66 10z"
          fill="var(--bg)"
          strokeWidth="1.5"
        />
        <path d="M138 54l-1 30M156 55l-1 26M174 57l-1 21" strokeWidth="1.2" />
        <path d="M122 52l16 2-1 30-15 2z" fill="#2563eb" stroke="none" />
        <path d="M156 55l18 2-1 21-18 3z" fill="#2563eb" stroke="none" />
        <path d="M122 52l68 6-2 18-66 10z" fill="none" stroke="var(--accent-ink)" strokeWidth="1.5" />
      </g>

      {/* Horizonte e skyline de Teresina */}
      <g stroke="var(--accent-ink)" opacity=".55" fill="var(--surface)">
        <path d="M24 158v-20h18v-14h16v34h12v-16h16v16M210 158v-22h18v-14h16v36h10v-18h16v18" />
        <path d="M286 158c18-16 42-20 66-8 22-14 48-10 76 8" fill="var(--surface)" />
      </g>

      {/* Focos de calor estilizados no horizonte */}
      <g transform="translate(342,146)" stroke="var(--accent-ink)" strokeWidth="1.4">
        <path
          d="M0 10c-9-4-11-16-2-26 2 6 6 8 7 14 2-4 5-7 5-12 8 10 6 22-10 24z"
          fill="#2563eb"
        />
        <path
          d="M36 10c-7-3-8-12-1-20 1 5 4 6 5 11 2-3 4-5 4-9 6 8 4 16-8 18z"
          fill="var(--accent)"
        />
        <path
          d="M-28 10c-6-2-7-10-1-16 1 4 4 5 4 8 2-2 3-4 3-7 5 6 4 13-6 15z"
          fill="var(--bg)"
        />
      </g>

      {/* Linhas de base */}
      <g stroke="var(--accent-ink)" strokeWidth="1">
        <path d="M16 158h428" />
        <path d="M44 168h118m48 0h96m28 0h48" opacity=".75" />
        <path d="M108 176h74m60 0h78" opacity=".55" />
      </g>
    </svg>
  );
}

export function QuarentaAnosArt() {
  const layers = [
    {
      y: 112,
      year: "1985",
      fill: "var(--surface)",
      urban: "M190 124l24-8 26 8-22 10z",
      urbanFill: "var(--accent)",
      urbanOpacity: 0.35,
    },
    {
      y: 74,
      year: "2005",
      fill: "var(--bg)",
      urban: "M166 84l36-13 54 10 14 14-46 12-46-6z",
      urbanFill: "url(#quarenta-hatch)",
      urbanOpacity: 0.9,
    },
    {
      y: 36,
      year: "2025",
      fill: "var(--bg)",
      urban: "M142 48l48-18 82 14 26 20-62 18-72-6-28-14z",
      urbanFill: "#2563eb",
      urbanOpacity: 0.88,
    },
  ];

  return (
    <svg
      className="art w-full h-auto"
      aria-hidden="true"
      viewBox="0 0 460 196"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <pattern
          id="quarenta-dots"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          <circle
            cx="2"
            cy="2"
            r=".85"
            fill="var(--ink-secondary)"
            opacity=".33"
          />
        </pattern>
        <pattern
          id="quarenta-hatch"
          width="4"
          height="4"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V4" stroke="var(--accent)" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* Grid de pontos */}
      <path d="M26 22H442V166H26Z" fill="url(#quarenta-dots)" />

      {/* Disco hachurado de fundo */}
      <circle cx="348" cy="84" r="52" fill="url(#quarenta-hatch)" />

      {/* Eixo temporal vertical 1985 → 2025 */}
      <g stroke="var(--accent-ink)" strokeWidth="1.4">
        <path d="M72 134V42m-6 8l6-8 6 8" />
        <circle cx="72" cy="134" r="3" fill="var(--bg)" />
        <circle cx="72" cy="96" r="3" fill="var(--accent)" />
        <circle cx="72" cy="56" r="3.5" fill="#2563eb" />
      </g>

      {/* Camadas isométricas empilhadas (1985 → 2005 → 2025) */}
      {layers.map((layer) => (
        <g key={layer.year}>
          {/* Rótulo do ano */}
          <text
            x="60"
            y={layer.y + 26}
            fontSize="10.5"
            fontFamily="var(--mono)"
            fontWeight="700"
            fill="var(--accent-ink)"
            textAnchor="end"
          >
            {layer.year}
          </text>
          <path
            d={`M82 ${layer.y + 22}h22`}
            stroke="var(--accent-ink)"
            strokeWidth="1"
            strokeDasharray="2 3"
          />

          {/* Plano do mapa isométrico */}
          <path
            d={`M114 ${layer.y + 22}l110-32 146 32-110 32z`}
            fill={layer.fill}
            stroke="var(--accent-ink)"
            strokeWidth="1.5"
          />

          {/* Mancha urbana em expansão */}
          <path
            d={layer.urban}
            fill={layer.urbanFill}
            fillOpacity={layer.urbanOpacity}
            stroke="var(--accent-ink)"
            strokeWidth="1.1"
          />

          {/* Rios Parnaíba e Poti (encontro em Y) */}
          <path
            d={`M150 ${layer.y + 10}c34 10 56 12 78 16 18 4 42 12 76 16`}
            stroke={layer.year === "2025" ? "#bfdbfe" : "var(--accent-ink)"}
            strokeWidth="1.6"
          />
          <path
            d={`M288 ${layer.y + 8}c-26 6-46 12-60 18`}
            stroke={layer.year === "2025" ? "#bfdbfe" : "var(--accent-ink)"}
            strokeWidth="1.4"
          />
        </g>
      ))}

      {/* Selo de crescimento 2,7× */}
      <g transform="translate(362,48)">
        <rect
          width="66"
          height="30"
          rx="6"
          fill="var(--bg)"
          stroke="var(--accent-ink)"
          strokeWidth="1.4"
        />
        <text
          x="33"
          y="19"
          fontSize="12"
          fontFamily="var(--mono)"
          fontWeight="700"
          fill="#2563eb"
          textAnchor="middle"
        >
          2,7×
        </text>
      </g>

      {/* Linhas de base */}
      <g stroke="var(--accent-ink)" strokeWidth="1">
        <path d="M16 164h428" />
        <path d="M44 173h118m48 0h96m28 0h48" opacity=".75" />
        <path d="M108 181h74m60 0h78" opacity=".55" />
      </g>
    </svg>
  );
}
