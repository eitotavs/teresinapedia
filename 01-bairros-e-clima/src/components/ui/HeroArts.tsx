interface HeroArtProps {
  className?: string;
  idPrefix?: string;
}

export function BairrosArt({
  className = "art",
  idPrefix = "bairros",
}: HeroArtProps) {
  const dotsId = `${idPrefix}-dots`;
  const hatchId = `${idPrefix}-hatch`;

  return (
    <svg
      className={className}
      aria-hidden="true"
      viewBox="0 0 460 196"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <pattern id={dotsId} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle
            cx="2"
            cy="2"
            r=".85"
            fill="var(--ink-secondary)"
            opacity=".33"
          />
        </pattern>
        <pattern
          id={hatchId}
          width="4"
          height="4"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V4" stroke="var(--accent)" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* Grid de pontos de fundo */}
      <path d="M24 20H442V168H24Z" fill={`url(#${dotsId})`} />

      {/* Disco solar / hachura diagonal */}
      <circle cx="348" cy="70" r="54" fill={`url(#${hatchId})`} />

      {/* Malha urbana sutil no canto direito (quadras e avenidas) */}
      <g stroke="var(--accent-ink)" strokeWidth="1" opacity=".5">
        <path d="M286 112l44-24 88 20-44 28z" fill="var(--surface)" />
        <path d="M308 100l44 26M330 88l44 26M314 128l44-24M342 135l44-24" />
        <path d="M268 134l32-16 42 11-32 16z" fill="var(--bg)" />
        <path d="M366 138l30-16 34 9-30 16z" fill="var(--bg)" />
      </g>

      {/* Casario de Teresina ao fundo (duas margens do Rio Poti) */}
      <g stroke="var(--accent-ink)" opacity=".55" fill="var(--surface)">
        <path d="M24 146v-24h18v-14h15v18h10V92h22v54M374 146v-32h16V84h18v44h10v-22h18v40" />
        <path d="M74 98v24m6-24v24m312-10v22m6-22v22" strokeWidth="1" />
        {/* Copa de árvores nas margens */}
        <circle cx="102" cy="134" r="9" />
        <circle cx="114" cy="137" r="7" />
        <circle cx="358" cy="134" r="8" />
      </g>

      {/* Ponte Estaiada Mestre Isidoro França (icônica de Teresina) */}
      <g stroke="var(--accent-ink)">
        {/* Cabos estaiados em leque simétrico */}
        {Array.from({ length: 7 }, (_, i) => (
          <path
            key={i}
            d={`M186 ${48 + i * 8}L${42 + i * 20} 142M186 ${48 + i * 8}L${330 - i * 20} 142`}
            strokeWidth="1.15"
            opacity=".85"
          />
        ))}
        {/* Pernas curvas ogivais da torre dupla */}
        <path
          d="M168 158c3-36 9-86 14-122h8c5 36 11 86 14 122h-7c-3-32-8-76-11-106-3 30-8 74-11 106z"
          fill="var(--bg)"
          strokeWidth="1.5"
        />
        {/* Travessa portal */}
        <path d="M174 114h24" strokeWidth="2.2" />
        {/* Mirante panorâmico horizontal em cápsula */}
        <rect
          x="166"
          y="33"
          width="40"
          height="11"
          rx="5.5"
          fill="#2563eb"
          stroke="var(--accent-ink)"
          strokeWidth="1.4"
        />
        <path d="M172 38.5h28" stroke="#bfdbfe" strokeWidth="1.8" />
        {/* Mastro superior */}
        <path d="M186 33V16" strokeWidth="1.5" />
        <circle cx="186" cy="15" r="2.6" fill="var(--accent)" stroke="var(--accent-ink)" strokeWidth="1.1" />
        {/* Tabuleiro contínuo */}
        <path d="M16 142h398v5H16z" fill="var(--accent)" strokeWidth="1.3" />
        {/* Pilares do tabuleiro */}
        <path d="M78 147v12M130 147v12M242 147v12M296 147v12" strokeWidth="1.5" />
      </g>

      {/* Marcadores / pinos de bairros sobre a malha */}
      <g stroke="var(--accent-ink)" strokeWidth="1.4">
        {[
          { x: 344, y: 98, main: true },
          { x: 300, y: 122, main: false },
          { x: 394, y: 118, main: false },
        ].map(({ x, y, main }) => (
          <g key={`${x}-${y}`} transform={`translate(${x},${y})`}>
            <path
              d="M0 0c-5-7-8-11-8-15a8 8 0 1 1 16 0c0 4-3 8-8 15z"
              fill={main ? "#2563eb" : "var(--bg)"}
            />
            <circle
              cx="0"
              cy="-15"
              r="3"
              fill={main ? "white" : "var(--accent)"}
              stroke="none"
            />
          </g>
        ))}
      </g>

      {/* Ondas sutis do Rio Poti + linhas de base */}
      <g stroke="var(--accent-ink)" strokeWidth="1">
        <path d="M16 160h428" />
        <path d="M46 168h88m28 0h66m36 0h52m30 0h48" opacity=".75" />
        <path d="M98 176h74m46 0h96m28 0h34" opacity=".55" />
      </g>
    </svg>
  );
}

export function ClimaArt({
  className = "art",
  idPrefix = "clima",
}: HeroArtProps) {
  const dotsId = `${idPrefix}-dots`;
  const hatchId = `${idPrefix}-hatch`;

  return (
    <svg
      className={className}
      aria-hidden="true"
      viewBox="0 0 460 196"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <pattern id={dotsId} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle
            cx="2"
            cy="2"
            r=".85"
            fill="var(--ink-secondary)"
            opacity=".33"
          />
        </pattern>
        <pattern
          id={hatchId}
          width="4"
          height="4"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V4" stroke="var(--accent)" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* Grid de pontos */}
      <path d="M24 20H442V168H24Z" fill={`url(#${dotsId})`} />

      {/* Sol forte do B-R-O Bró com hachura e raios técnicos */}
      <g stroke="var(--accent-ink)">
        <circle
          cx="114"
          cy="76"
          r="46"
          fill={`url(#${hatchId})`}
          strokeWidth="1.5"
        />
        <circle cx="114" cy="76" r="26" fill="var(--bg)" strokeWidth="1.4" />
        <circle cx="114" cy="76" r="14" fill="var(--accent)" strokeWidth="1.2" />
        {Array.from({ length: 12 }, (_, i) => {
          const ang = (i * Math.PI) / 6;
          const x1 = 114 + Math.cos(ang) * 52;
          const y1 = 76 + Math.sin(ang) * 52;
          const x2 = 114 + Math.cos(ang) * (i % 2 === 0 ? 64 : 58);
          const y2 = 76 + Math.sin(ang) * (i % 2 === 0 ? 64 : 58);
          return (
            <path
              key={i}
              d={`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`}
              strokeWidth="1.4"
            />
          );
        })}
      </g>

      {/* Horizonte e casario discreto */}
      <g stroke="var(--accent-ink)" opacity=".55" fill="var(--surface)">
        <path d="M28 158v-18h18v-10h16v28M362 158v-24h18v-16h18v40h8v-20h18v20" />
        <path d="M180 148c10-6 22-6 32 0m32-4c10-6 22-6 32 0" strokeWidth="1" fill="none" />
      </g>

      {/* Termômetro técnico central */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        <path d="M220 34a13 13 0 0 1 26 0v79a26 26 0 1 1-26 0z" />
        {/* Escala térmica à esquerda */}
        {Array.from({ length: 7 }, (_, i) => (
          <path
            key={i}
            d={`M208 ${44 + i * 11}h${i % 2 === 0 ? 9 : 6}`}
            strokeWidth="1.2"
          />
        ))}
        {/* Rótulo 40° */}
        <text
          x="190"
          y="48"
          fontSize="11"
          fontFamily="var(--mono)"
          fontWeight="600"
          fill="var(--accent-ink)"
          stroke="none"
          textAnchor="end"
        >
          40°
        </text>
        {/* Coluna e bulbo em cobalto */}
        <rect
          x="229"
          y="44"
          width="8"
          height="84"
          rx="4"
          fill="#2563eb"
          stroke="none"
        />
        <circle cx="233" cy="136" r="15" fill="#2563eb" stroke="var(--bg)" strokeWidth="2.2" />
        <circle cx="228" cy="131" r="3" fill="white" opacity=".8" stroke="none" />
      </g>

      {/* Nuvem de chuva geométrica e gotas inclinadas */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        <path d="M294 94h76a18 18 0 0 0 2-36 26 26 0 0 0-48-10 21 21 0 0 0-30 22 14 14 0 0 0 0 24z" />
        <path d="M312 72a14 14 0 0 1 22-8" stroke="var(--accent)" strokeWidth="1.4" opacity=".8" />
        {/* Gotas de chuva */}
        <g stroke="#2563eb" strokeWidth="1.8">
          <path d="M306 105l-6 15M324 105l-6 15M342 105l-6 15M360 105l-6 15" />
          <path d="M315 125l-4 10M333 125l-4 10M351 125l-4 10" stroke="var(--accent-ink)" strokeWidth="1.3" />
        </g>
      </g>

      {/* Retícula sutil de vigilância epidemiológica (mosquito Aedes estilizado) */}
      <g transform="translate(390,126)" stroke="var(--accent-ink)">
        <circle cx="0" cy="0" r="21" fill="var(--bg)" strokeWidth="1.2" strokeDasharray="3 3" />
        <path d="M-21 0h5m32 0h5M0-21v5m0 32v5" strokeWidth="1" opacity=".7" />
        {/* Silhueta mínima do mosquito */}
        <ellipse cx="0" cy="1" rx="6" ry="2.2" transform="rotate(-22)" fill="var(--accent)" strokeWidth="1" />
        <path d="M-4 0l-9-5m9 6l-10 2m2-5c-3-6-9-9-11-5m14 2c2-7 8-10 10-6M4-2l8-6m-6 8l8 5m-3-8l6-2" strokeWidth="1.05" />
        <path d="M5-1l5-3" strokeWidth="1.2" />
      </g>

      {/* Ondas térmicas / linha de base */}
      <g stroke="var(--accent-ink)" strokeWidth="1">
        <path d="M16 160h428" />
        <path d="M52 169h74m40 0h52m64 0h88" opacity=".75" />
        <path d="M90 177h46m128 0h92" opacity=".55" />
      </g>
    </svg>
  );
}

export function PerguntarArt({
  className = "art",
  idPrefix = "perguntar",
}: HeroArtProps) {
  const dotsId = `${idPrefix}-dots`;
  const hatchId = `${idPrefix}-hatch`;

  return (
    <svg
      className={className}
      aria-hidden="true"
      viewBox="0 0 460 196"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <pattern id={dotsId} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle
            cx="2"
            cy="2"
            r=".85"
            fill="var(--ink-secondary)"
            opacity=".33"
          />
        </pattern>
        <pattern
          id={hatchId}
          width="4"
          height="4"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V4" stroke="var(--accent)" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* Grid de pontos */}
      <path d="M24 20H442V168H24Z" fill={`url(#${dotsId})`} />

      {/* Disco hachurado atrás do terminal */}
      <circle cx="332" cy="78" r="56" fill={`url(#${hatchId})`} />

      {/* Mapa estilizado de Teresina com encontro dos rios Parnaíba e Poti */}
      <g stroke="var(--accent-ink)" strokeWidth="1.4">
        <path
          d="M54 58l34-18 52 6 38 22 18 38-14 38-42 12-52-8-38-28-14-34z"
          fill="var(--surface)"
          opacity=".85"
        />
        {/* Rios Parnaíba & Poti */}
        <path
          d="M84 36c4 28 12 46 22 64s4 38-8 60"
          stroke="var(--accent)"
          strokeWidth="2.2"
          opacity=".75"
        />
        <path
          d="M196 102c-26 2-52 0-90-2"
          stroke="var(--accent)"
          strokeWidth="1.8"
          opacity=".75"
        />
        {/* Pinos de dados no mapa */}
        <circle cx="116" cy="82" r="4" fill="#2563eb" stroke="var(--bg)" strokeWidth="1.5" />
        <circle cx="150" cy="116" r="3.5" fill="var(--bg)" />
        <circle cx="92" cy="126" r="3.5" fill="var(--bg)" />
        <circle cx="144" cy="68" r="3" fill="var(--accent)" stroke="none" />
        {/* Linhas de conexão até o terminal */}
        <path
          d="M120 82h66m-36 34l36-18"
          strokeDasharray="3 3"
          strokeWidth="1.1"
          opacity=".7"
        />
      </g>

      {/* Balão / terminal de consulta de dados */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        <path d="M188 38h178a10 10 0 0 1 10 10v72a10 10 0 0 1-10 10H234l-24 20v-20h-22a10 10 0 0 1-10-10V48a10 10 0 0 1 10-10z" />
        {/* Barra de título do terminal */}
        <path d="M178 58h198" strokeWidth="1.2" />
        <circle cx="192" cy="48" r="2.5" fill="var(--accent)" stroke="none" />
        <circle cx="202" cy="48" r="2.5" fill="var(--ink-secondary)" opacity=".4" stroke="none" />
        <circle cx="212" cy="48" r="2.5" fill="var(--ink-secondary)" opacity=".4" stroke="none" />
        {/* Prompt e linhas de resposta */}
        <path d="M194 74l5 4-5 4" stroke="#2563eb" strokeWidth="1.8" />
        <path d="M206 78h66" strokeWidth="1.8" />
        <path d="M194 94h54m-54 10h74m-74 10h42" strokeWidth="1.2" opacity=".7" />
        {/* Mini gráfico de barras no card */}
        <g stroke="none">
          <rect x="292" y="102" width="11" height="16" rx="2" fill="var(--accent)" opacity=".45" />
          <rect x="307" y="92" width="11" height="26" rx="2" fill="#2563eb" />
          <rect x="322" y="84" width="11" height="34" rx="2" fill="var(--accent)" opacity=".75" />
          <rect x="337" y="96" width="11" height="22" rx="2" fill="#2563eb" />
          <rect x="352" y="76" width="11" height="42" rx="2" fill="#2563eb" />
        </g>
        <path d="M288 118h78" strokeWidth="1.1" />
      </g>

      {/* Lupa inspecionando nó do mapa */}
      <g transform="translate(154,126)" stroke="var(--accent-ink)" strokeWidth="2">
        <circle cx="0" cy="0" r="20" fill="var(--bg)" fillOpacity=".65" />
        <circle cx="0" cy="0" r="14" stroke="#2563eb" strokeWidth="1.2" strokeDasharray="3 2" />
        <path d="M14 14l17 17" strokeWidth="5" stroke="#2563eb" />
        <path d="M14 14l17 17" strokeWidth="1.4" stroke="var(--accent-ink)" />
        <path d="M-7-6a9 9 0 0 1 8-4" stroke="var(--accent)" strokeWidth="1.4" />
      </g>

      {/* Faísca / estrela de 4 pontas (Copiloto IA) */}
      <g transform="translate(388,42)" stroke="var(--accent-ink)" strokeWidth="1.3">
        <path
          d="M0-18c2 10 6 14 16 16-10 2-14 6-16 16-2-10-6-14-16-16 10-2 14-6 16-16z"
          fill="#2563eb"
        />
        <path
          d="M19 16c1 5 3 7 8 8-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-8z"
          fill="var(--accent)"
          strokeWidth="1"
        />
      </g>

      {/* Linhas de base */}
      <g stroke="var(--accent-ink)" strokeWidth="1">
        <path d="M16 164h428" />
        <path d="M58 172h92m44 0h116m26 0h48" opacity=".7" />
        <path d="M126 180h62m78 0h84" opacity=".5" />
      </g>
    </svg>
  );
}

export function StatusArt({
  className = "art",
  idPrefix = "status",
}: HeroArtProps) {
  const dotsId = `${idPrefix}-dots`;
  const hatchId = `${idPrefix}-hatch`;

  return (
    <svg
      className={className}
      aria-hidden="true"
      viewBox="0 0 460 196"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <pattern id={dotsId} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle
            cx="2"
            cy="2"
            r=".85"
            fill="var(--ink-secondary)"
            opacity=".33"
          />
        </pattern>
        <pattern
          id={hatchId}
          width="4"
          height="4"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V4" stroke="var(--accent)" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* Grid de pontos */}
      <path d="M24 20H442V168H24Z" fill={`url(#${dotsId})`} />

      {/* Disco hachurado */}
      <circle cx="334" cy="78" r="56" fill={`url(#${hatchId})`} />

      {/* Silhueta discreta de banco de dados / linhas de barramento */}
      <g stroke="var(--accent-ink)" strokeWidth="1.1" opacity=".5">
        <path d="M140 62h54M140 96h54M140 130h54M314 134h64v24" />
        <circle cx="164" cy="62" r="2.5" fill="var(--accent)" stroke="none" />
        <circle cx="176" cy="96" r="2.5" fill="var(--accent)" stroke="none" />
        <circle cx="160" cy="130" r="2.5" fill="var(--accent)" stroke="none" />
      </g>

      {/* Rack / módulos de servidores dos 5 Especiais (01 · 02 · 03 · 04 · 07) */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        <rect x="44" y="34" width="106" height="126" rx="8" fill="var(--surface)" />
        {[46, 70, 94, 118, 140].map((y, idx) => (
          <g key={y}>
            <rect
              x="52"
              y={y}
              width="90"
              height={idx === 4 ? 14 : 18}
              rx="4"
              fill={idx === 1 ? "#2563eb" : "var(--bg)"}
              strokeWidth="1.3"
            />
            <circle
              cx="63"
              cy={y + (idx === 4 ? 7 : 9)}
              r="2.6"
              fill={idx === 1 ? "white" : "var(--accent)"}
              stroke="none"
            />
            <path
              d={`M74 ${y + (idx === 4 ? 7 : 9)}h${idx === 2 ? 36 : 44}`}
              stroke={idx === 1 ? "#bfdbfe" : "var(--accent-ink)"}
              strokeWidth="1.4"
            />
            <path
              d={`M126 ${y + (idx === 4 ? 7 : 9)}h8`}
              stroke={idx === 1 ? "white" : "var(--accent)"}
              strokeWidth="1.4"
            />
          </g>
        ))}
      </g>

      {/* Painel de telemetria e pulso de integridade */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        <rect x="190" y="42" width="176" height="98" rx="8" />
        <path d="M190 62h176" strokeWidth="1.2" />
        <text
          x="202"
          y="55"
          fontSize="9"
          fontFamily="var(--mono)"
          fontWeight="600"
          fill="var(--accent-ink)"
          stroke="none"
        >
          01 · 02 · 03 · 04 · 07
        </text>
        <circle cx="352" cy="52" r="3" fill="#2563eb" stroke="none" />

        {/* Grade interna do gráfico */}
        <path
          d="M202 80h152M202 98h152M202 116h152"
          stroke="var(--ink-secondary)"
          strokeWidth=".8"
          opacity=".28"
        />

        {/* Onda de telemetria (heartbeat de pipeline) */}
        <path
          d="M202 104h26l9-18 11 32 10-22 10 8h20l8-28 11 40 9-16 12 4h26"
          stroke="#2563eb"
          strokeWidth="2.2"
        />
        <circle cx="296" cy="76" r="3.4" fill="var(--bg)" stroke="#2563eb" strokeWidth="1.8" />

        {/* Mini barras de disponibilidade */}
        <g stroke="none">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
            <rect
              key={i}
              x={204 + i * 12.5}
              y={124}
              width="7"
              height="8"
              rx="1.5"
              fill={i === 9 ? "var(--accent)" : "#2563eb"}
              opacity={i === 9 ? 0.45 : 0.9}
            />
          ))}
        </g>
      </g>

      {/* Escudo / badge circular de saúde com check */}
      <g transform="translate(376,120)" stroke="var(--accent-ink)" strokeWidth="1.6">
        <circle cx="0" cy="0" r="28" fill="var(--bg)" />
        <circle cx="0" cy="0" r="22" fill="#2563eb" stroke="none" />
        <path
          d="M-9 0l6 6 13-13"
          stroke="white"
          strokeWidth="3.2"
        />
      </g>

      {/* Linhas de base */}
      <g stroke="var(--accent-ink)" strokeWidth="1">
        <path d="M16 160h428" />
        <path d="M44 169h112m38 0h88m46 0h76" opacity=".75" />
        <path d="M110 177h68m64 0h102" opacity=".55" />
      </g>
    </svg>
  );
}
