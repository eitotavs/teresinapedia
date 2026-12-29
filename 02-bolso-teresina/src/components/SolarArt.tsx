export function SolarArt() {
  return (
    <svg
      className="art"
      aria-hidden="true"
      viewBox="0 0 460 196"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <pattern
          id="solar-dots"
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
          id="solar-hatch"
          width="4"
          height="4"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V4" stroke="var(--accent)" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* Grid de pontos */}
      <path d="M28 22H442V166H28Z" fill="url(#solar-dots)" />

      {/* Sol de Teresina com hachura diagonal */}
      <g stroke="var(--accent-ink)">
        <circle
          cx="346"
          cy="66"
          r="44"
          fill="url(#solar-hatch)"
          strokeWidth="1.5"
        />
        <circle cx="346" cy="66" r="22" fill="var(--bg)" strokeWidth="1.4" />
        <circle cx="346" cy="66" r="11" fill="var(--accent)" strokeWidth="1.2" />
        {/* Raios solares direcionados ao telhado */}
        <path
          d="M294 64l-32 4M300 84l-38 14M314 100l-34 22M336 112l-20 22"
          strokeWidth="1.3"
          strokeDasharray="4 4"
        />
        <path
          d="M346 16v-8M398 66h12M382 32l8-8M384 98l8 8"
          strokeWidth="1.4"
        />
      </g>

      {/* Casario e arborização ao fundo */}
      <g stroke="var(--accent-ink)" opacity=".55" fill="var(--surface)">
        <path d="M26 156v-26h18v-14h16v18h10V104h20v52M380 156v-28h16V98h18v34h12v24" />
        <path d="M74 110v22m6-22v22m320-26v24" strokeWidth="1" />
      </g>

      {/* Casa residencial com telhado inclinado e placas fotovoltaicas */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        {/* Corpo da casa */}
        <path d="M78 158v-54l76-36 106 36v54z" />
        {/* Beiral e cobertura */}
        <path d="M62 108l92-45 120 42-4 8-116-40-88 43z" fill="var(--surface)" />
        {/* Janelas e porta */}
        <rect x="96" y="122" width="26" height="20" rx="2" fill="var(--surface)" />
        <path d="M109 122v20M96 132h26" strokeWidth="1.1" />
        <rect x="136" y="120" width="20" height="38" rx="2" fill="var(--accent)" />
        <circle cx="151" cy="140" r="1.5" fill="var(--bg)" stroke="none" />

        {/* Arranjo de placas fotovoltaicas montado sobre o plano do telhado */}
        <g>
          {/* Suportes metálicos sobre a telha */}
          <path
            d="M164 78v-6M204 91v-6M244 104v-6"
            stroke="var(--accent-ink)"
            strokeWidth="1.6"
          />
          {/* Painel único 4×2 alinhado ao caimento (paralelogramo exato) */}
          <polygon
            points="162,60 256,91 242,103 148,72"
            fill="#2563eb"
            stroke="var(--accent-ink)"
            strokeWidth="1.5"
          />
          {/* Grade de células fotovoltaicas */}
          <path
            d="M155 66L249 97M185.5 67.8L171.5 79.8M209 75.5L195 87.5M232.5 83.3L218.5 95.3"
            stroke="#bfdbfe"
            strokeWidth="1.2"
          />
        </g>

        {/* Eletroduto conectando as placas ao medidor bidirecional */}
        <path
          d="M260 124h32v-8"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
        />
        <path
          d="M260 124h32v-8"
          fill="none"
          stroke="var(--accent-ink)"
          strokeWidth="1.1"
          strokeDasharray="3 3"
        />

        {/* Medidor bidirecional */}
        <g transform="translate(292,84)">
          <rect
            width="76"
            height="74"
            rx="6"
            fill="var(--bg)"
            stroke="var(--accent-ink)"
            strokeWidth="1.6"
          />
          <rect
            x="10"
            y="10"
            width="56"
            height="24"
            rx="3"
            fill="#2563eb"
            stroke="var(--accent-ink)"
            strokeWidth="1.2"
          />
          <text
            x="38"
            y="26"
            fontSize="11"
            fontFamily="var(--mono)"
            fontWeight="700"
            fill="white"
            stroke="none"
            textAnchor="middle"
          >
            kWh
          </text>
          {/* Setas opostas bidirecionais (injeção e consumo) */}
          <path d="M18 48h34m-6-5l6 5-6 5" stroke="#2563eb" strokeWidth="1.9" />
          <path d="M58 60H24m6-5l-6 5 6 5" stroke="var(--accent-ink)" strokeWidth="1.6" />
        </g>
      </g>

      {/* Base e linhas de registro */}
      <g stroke="var(--accent-ink)" strokeWidth="1">
        <path d="M16 158h428" />
        <path d="M56 168h118m48 0h96m28 0h48" opacity=".75" />
        <path d="M110 176h84m58 0h66" opacity=".55" />
      </g>
    </svg>
  );
}
