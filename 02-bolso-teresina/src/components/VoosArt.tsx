export function VoosArt() {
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
          id="voos-dots"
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
          id="voos-hatch"
          width="4"
          height="4"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V4" stroke="var(--accent)" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* Grid de pontos */}
      <path d="M26 22H442V166H26Z" fill="url(#voos-dots)" />

      {/* Disco de radar / sol com anéis concêntricos */}
      <circle cx="316" cy="78" r="56" fill="url(#voos-hatch)" />
      <g stroke="var(--accent-ink)" strokeWidth="1" opacity=".45">
        <circle cx="316" cy="78" r="70" strokeDasharray="3 4" />
        <circle cx="316" cy="78" r="38" />
        <path d="M244 78h144M316 14v128" />
      </g>

      {/* Horizonte e skyline discreto de Teresina */}
      <g stroke="var(--accent-ink)" opacity=".5" fill="var(--surface)">
        <path d="M22 154v-16h16v-10h14v26M378 154v-22h16v-14h16v36h10v-18h16v18" />
      </g>

      {/* Terminal e Torre de Controle — Aeroporto Petrônio Portella (THE) */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        {/* Terminal baixo horizontal */}
        <path d="M28 154v-28h118v28z" fill="var(--surface)" />
        <path d="M22 126h130v5H22z" fill="var(--accent)" strokeWidth="1.2" />
        <path d="M38 136h16v10H38zm24 0h16v10H62zm24 0h16v10H86zm24 0h22v18h-22z" strokeWidth="1.2" />
        <text
          x="87"
          y="120"
          fontSize="10"
          fontFamily="var(--mono)"
          fontWeight="700"
          fill="var(--accent-ink)"
          stroke="none"
          textAnchor="middle"
        >
          THE · SBTE
        </text>

        {/* Torre de controle */}
        <path d="M162 154l7-86h16l7 86z" />
        {/* Cabine panorâmica alargada */}
        <path d="M150 68l5-20h40l5 20z" fill="#2563eb" stroke="var(--accent-ink)" strokeWidth="1.5" />
        <path d="M158 55h34v7h-34z" fill="white" opacity=".9" stroke="none" />
        <path d="M170 55v7m10-7v7" stroke="#2563eb" strokeWidth="1.2" />
        {/* Antena / radar no topo da torre */}
        <path d="M175 48V34m-10 2c4-5 16-5 20 0" strokeWidth="1.4" />
        <circle cx="175" cy="31" r="2.2" fill="var(--accent)" stroke="none" />
      </g>

      {/* Pista de decolagem em perspectiva */}
      <g stroke="var(--accent-ink)" strokeWidth="1.4">
        <path d="M188 158h244l-42-22H212z" fill="var(--surface)" />
        <path
          d="M214 150h190"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeDasharray="14 10"
        />
        {/* Marcas de cabeceira */}
        <path d="M222 140v14m8-14v14m148-14v14" strokeWidth="1.3" opacity=".7" />
      </g>

      {/* Trajetória tracejada de decolagem */}
      <path
        d="M214 146C260 128 292 98 318 76"
        stroke="var(--accent-ink)"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />

      {/* Avião comercial decolando (cobalto + detalhes brancos/azuis claros) */}
      <g transform="translate(332,68) rotate(-25)" stroke="#93c5fd" strokeWidth="1.4">
        {/* Asa traseira / estabilizador */}
        <path d="M-38 -2l-14-18 11-1 18 17z" fill="#2563eb" />
        {/* Fuselagem */}
        <path
          d="M-44 -5h72c12 0 22 4 24 8-2 4-12 7-24 7h-72l-6-7z"
          fill="#2563eb"
        />
        {/* Asa principal */}
        <path d="M-8 3l-16 19 13 1 24-18z" fill="#2563eb" stroke="var(--bg)" strokeWidth="1.2" />
        {/* Janelas da cabine e passageiros */}
        <path d="M28 -2h12l4 4H28z" fill="white" stroke="none" />
        <path d="M-24 1h4m6 0h4m6 0h4m6 0h4m6 0h4m6 0h4" stroke="#bfdbfe" strokeWidth="2.1" />
        {/* Turbina */}
        <rect x="-4" y="9" width="13" height="6" rx="3" fill="var(--bg)" stroke="var(--accent-ink)" strokeWidth="1.2" />
      </g>

      {/* Linhas de base */}
      <g stroke="var(--accent-ink)" strokeWidth="1">
        <path d="M16 160h428" />
        <path d="M46 169h108m44 0h98m32 0h58" opacity=".75" />
        <path d="M120 177h72m68 0h88" opacity=".55" />
      </g>
    </svg>
  );
}
