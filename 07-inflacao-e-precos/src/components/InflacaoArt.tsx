export function InflacaoArt() {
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
          id="inflacao-dots"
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
          id="inflacao-hatch"
          width="4"
          height="4"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V4" stroke="var(--accent)" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* Grid de pontos */}
      <path d="M26 22H442V166H26Z" fill="url(#inflacao-dots)" />

      {/* Disco hachurado atrás do gráfico */}
      <circle cx="338" cy="76" r="56" fill="url(#inflacao-hatch)" />

      {/* Casario / skyline sutil */}
      <g stroke="var(--accent-ink)" opacity=".5" fill="var(--surface)">
        <path d="M22 158v-24h18v-14h16v38M392 158v-28h18v-16h16v44" />
      </g>

      {/* Quadro / eixo da curva de variação de preços */}
      <g stroke="var(--accent-ink)" strokeWidth="1.5" fill="var(--bg)">
        <rect x="234" y="42" width="182" height="106" rx="8" fill="var(--bg)" fillOpacity=".92" />
        {/* Grade horizontal */}
        <path
          d="M250 68h150M250 94h150M250 120h150"
          stroke="var(--ink-secondary)"
          strokeWidth=".85"
          opacity=".3"
        />
        {/* Eixos */}
        <path d="M250 56v78h150" strokeWidth="1.2" />
        {/* Área sob a curva */}
        <path
          d="M254 122l26-10 24 6 28-22 24 8 28-28 16-8v66H254z"
          fill="var(--accent)"
          opacity=".14"
          stroke="none"
        />
        {/* Curva de variação */}
        <path
          d="M254 122l26-10 24 6 28-22 24 8 28-28 16-8"
          stroke="#2563eb"
          strokeWidth="2.4"
        />
        {/* Nós da curva */}
        {[
          [254, 122],
          [280, 112],
          [304, 118],
          [332, 96],
          [356, 104],
          [384, 76],
          [400, 68],
        ].map(([cx, cy], idx) => (
          <circle
            key={cx}
            cx={cx}
            cy={cy}
            r={idx === 6 ? 4 : 3}
            fill={idx === 6 ? "#2563eb" : "var(--bg)"}
            stroke="var(--accent-ink)"
            strokeWidth="1.3"
          />
        ))}
      </g>

      {/* Sacola / cesta básica estruturada */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        {/* Itens despontando da cesta */}
        <rect x="68" y="64" width="20" height="44" rx="4" fill="var(--surface)" />
        <path d="M74 64v-8h8v8" strokeWidth="1.4" />
        <path d="M98 76c4-22 20-26 24-10v42H98z" fill="var(--surface)" />
        <path d="M104 74h12M104 82h10" strokeWidth="1.1" opacity=".7" />
        <circle cx="136" cy="84" r="14" fill="url(#inflacao-hatch)" />
        <path d="M136 70c4-6 8-6 10-2" strokeWidth="1.4" />

        {/* Alça arqueada */}
        <path d="M84 98V60a24 24 0 0 1 48 0v38" fill="none" strokeWidth="2.2" />

        {/* Corpo da sacola / cesta */}
        <path
          d="M48 92h124l-14 66H62z"
          fill="#2563eb"
          stroke="var(--accent-ink)"
          strokeWidth="1.6"
        />
        {/* Detalhes geométricos da trama da cesta */}
        <path
          d="M72 108l6 36M96 108l2 36M124 108l-2 36M148 108l-6 36"
          stroke="#bfdbfe"
          strokeWidth="1.5"
        />
        <path d="M44 92h132v9H44z" fill="var(--bg)" strokeWidth="1.5" />
      </g>

      {/* Etiqueta de preço pendente (R$ / %) */}
      <g transform="translate(178,108) rotate(-12)" stroke="var(--accent-ink)" strokeWidth="1.5">
        <path d="M-12-14c10-12 20-12 24-2" fill="none" strokeWidth="1.4" />
        <path
          d="M0 0h52l14 19-14 19H0z"
          fill="var(--bg)"
        />
        <circle cx="12" cy="19" r="3.5" fill="var(--accent)" />
        <text
          x="36"
          y="23"
          fontSize="12"
          fontFamily="var(--mono)"
          fontWeight="700"
          fill="#2563eb"
          stroke="none"
          textAnchor="middle"
        >
          R$
        </text>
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
