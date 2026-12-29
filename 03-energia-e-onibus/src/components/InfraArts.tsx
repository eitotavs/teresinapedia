export function EnergiaArt() {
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
          id="infra-dots"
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
          id="infra-hatch"
          width="4"
          height="4"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V4" stroke="var(--accent)" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* Grid de pontos */}
      <path d="M26 22H442V166H26Z" fill="url(#infra-dots)" />

      {/* Disco hachurado atrás da torre e do raio */}
      <circle cx="196" cy="78" r="56" fill="url(#infra-hatch)" />

      {/* Nuvem de chuva discreta no alto à direita (pico de apagões na chuva) */}
      <g stroke="var(--accent-ink)" strokeWidth="1.3" fill="var(--surface)" opacity=".8">
        <path d="M286 52h52a12 12 0 0 0 1-24 18 18 0 0 0-33-7 14 14 0 0 0-20 15 10 10 0 0 0 0 16z" />
        <path d="M298 58l-4 9m14-9l-4 9m14-9l-4 9" stroke="var(--accent)" strokeWidth="1.3" />
      </g>

      {/* Casario de Teresina ao fundo */}
      <g stroke="var(--accent-ink)" opacity=".5" fill="var(--surface)">
        <path d="M22 156v-20h18v-14h16v34M164 156v-28h16v-12h16v40M392 156v-26h18v-12h16v38" />
      </g>

      {/* Cabos catenários ligando torre → poste → subestação */}
      <g stroke="var(--accent-ink)" strokeWidth="1.15">
        <path d="M138 60c42 18 76 16 116 4" />
        <path d="M148 84c36 16 68 14 106 4" />
        <path d="M268 64c24 16 44 26 68 28" />
        <path d="M268 88c24 10 46 14 68 14" />
      </g>

      {/* Torre de transmissão treliçada */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        {/* Estrutura principal em A */}
        <path d="M84 158l14-96 8-34 8 34 14 96" />
        {/* Braços horizontais (cruzetas) */}
        <path d="M68 60h76M58 84h96" strokeWidth="2.2" />
        {/* Isoladores pendentes */}
        <path d="M72 60v8m68-8v8M62 84v8m86-8v8" stroke="var(--accent)" strokeWidth="2" />
        {/* Treliça interna */}
        <path
          d="M94 84l20 18-24 22 30 22-34 12M118 84l-20 18 24 22-30 22 34 12"
          strokeWidth="1.1"
        />
        <path d="M92 102h28M88 124h36" strokeWidth="1.1" />
      </g>

      {/* Poste urbano com transformador cilíndrico */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        <path d="M254 158V52h8v106z" fill="var(--surface)" />
        <path d="M236 64h44" strokeWidth="2.2" />
        <path d="M238 88h40" strokeWidth="1.6" />
        {/* Transformador */}
        <rect
          x="266"
          y="96"
          width="22"
          height="30"
          rx="3"
          fill="#2563eb"
          stroke="var(--accent-ink)"
          strokeWidth="1.4"
        />
        <path d="M270 104h14M270 112h14M270 120h14" stroke="#bfdbfe" strokeWidth="1.1" />
        <path d="M262 104h4m-4 14h4" strokeWidth="1.4" />
      </g>

      {/* Subestação compacta à direita */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        <rect x="316" y="102" width="80" height="56" rx="4" />
        <path d="M326 102V86m16 16V86m16 16V86" strokeWidth="2.2" />
        <path d="M322 92h8m8 0h8m8 0h8" stroke="var(--accent)" strokeWidth="1.8" />
        <rect x="328" y="114" width="24" height="32" rx="2" fill="url(#infra-hatch)" strokeWidth="1.2" />
        <rect x="360" y="114" width="24" height="32" rx="2" fill="var(--surface)" strokeWidth="1.2" />
        <path d="M366 122h12m-12 6h12m-12 6h8" strokeWidth="1.1" />
      </g>

      {/* Raio focal em cobalto */}
      <g transform="translate(194,76)" stroke="var(--bg)" strokeWidth="1.6">
        <path
          d="M8-34L-18 4h16L-8 34l28-40H4z"
          fill="#2563eb"
        />
        <path
          d="M8-34L-18 4h16L-8 34l28-40H4z"
          stroke="var(--accent-ink)"
          strokeWidth="1.4"
        />
      </g>

      {/* Base e linhas de registro */}
      <g stroke="var(--accent-ink)" strokeWidth="1">
        <path d="M16 158h428" />
        <path d="M44 168h118m48 0h96m28 0h48" opacity=".75" />
        <path d="M108 176h74m60 0h78" opacity=".55" />
      </g>
    </svg>
  );
}

export function OnibusArt() {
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
          id="onibus-dots"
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
          id="onibus-hatch"
          width="4"
          height="4"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V4" stroke="var(--accent)" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* Grid de pontos */}
      <path d="M26 22H442V166H26Z" fill="url(#onibus-dots)" />

      {/* Sol intenso de Teresina irradiando sobre a parada */}
      <g stroke="var(--accent-ink)">
        <circle
          cx="352"
          cy="56"
          r="38"
          fill="url(#onibus-hatch)"
          strokeWidth="1.5"
        />
        <circle cx="352" cy="56" r="18" fill="var(--bg)" strokeWidth="1.4" />
        <circle cx="352" cy="56" r="9" fill="var(--accent)" strokeWidth="1.2" />
        {/* Ondas de calor descendo sobre o abrigo */}
        <path
          d="M322 96c-3 5 3 9 0 14M342 98c-3 5 3 9 0 14M362 96c-3 5 3 9 0 14"
          strokeWidth="1.2"
          opacity=".75"
        />
      </g>

      {/* Casario e árvore discreta ao fundo */}
      <g stroke="var(--accent-ink)" opacity=".5" fill="var(--surface)">
        <path d="M24 156v-24h18v-16h16v22h10v-18h18v36M386 156v-28h18v-14h16v42" />
        <circle cx="308" cy="126" r="12" />
        <path d="M308 138v18" strokeWidth="1.4" />
      </g>

      {/* Abrigo de parada de ônibus */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        {/* Cobertura inclinada */}
        <path d="M294 114l96-10 4 7-96 10z" fill="var(--accent)" strokeWidth="1.4" />
        {/* Colunas e vidro traseiro */}
        <path d="M304 120v38M382 112v46" strokeWidth="2.2" />
        <rect x="310" y="122" width="66" height="24" rx="2" fill="var(--surface)" strokeWidth="1.1" opacity=".8" />
        {/* Banco da parada */}
        <path d="M318 148h46M324 148v10M358 148v10" strokeWidth="1.8" />
        {/* Placa de ponto de ônibus */}
        <path d="M404 158V92" strokeWidth="1.8" />
        <rect x="394" y="80" width="20" height="22" rx="3" fill="#2563eb" stroke="var(--accent-ink)" strokeWidth="1.3" />
        <rect x="399" y="85" width="10" height="8" rx="1" fill="white" stroke="none" />
        <circle cx="401" cy="96" r="1.4" fill="white" stroke="none" />
        <circle cx="407" cy="96" r="1.4" fill="white" stroke="none" />
      </g>

      {/* Ônibus urbano (cobalto + janelas brancas/azul claro) */}
      <g stroke="var(--accent-ink)" strokeWidth="1.6" fill="var(--bg)">
        {/* Carroceria principal */}
        <path
          d="M36 150V90a10 10 0 0 1 10-10h198a18 18 0 0 1 18 18v52z"
          fill="#2563eb"
        />
        {/* Teto / ar-condicionado */}
        <rect x="78" y="71" width="76" height="9" rx="3" fill="var(--bg)" strokeWidth="1.4" />
        {/* Letreiro digital */}
        <rect x="208" y="86" width="38" height="8" rx="2" fill="var(--bg)" stroke="none" />
        <path d="M214 90h26" stroke="#2563eb" strokeWidth="1.6" />
        {/* Janelas */}
        <g fill="#bfdbfe" fillOpacity=".35" stroke="#bfdbfe" strokeWidth="1.3">
          <rect x="46" y="96" width="34" height="26" rx="2" />
          <rect x="86" y="96" width="34" height="26" rx="2" />
          <rect x="126" y="96" width="34" height="26" rx="2" />
          <rect x="166" y="96" width="34" height="26" rx="2" />
          {/* Para-brisa dianteiro */}
          <path d="M208 98h36a10 10 0 0 1 10 10v24h-46z" />
        </g>
        {/* Porta dupla */}
        <path d="M200 124v26M192 124h16" stroke="white" strokeWidth="1.4" />
        {/* Faixa lateral e farol */}
        <path d="M38 134h160" stroke="#93c5fd" strokeWidth="2.2" />
        <rect x="252" y="138" width="9" height="6" rx="1.5" fill="white" stroke="none" />
        {/* Rodas */}
        {[90, 212].map((x) => (
          <g key={x}>
            <circle cx={x} cy="152" r="14" fill="var(--bg)" strokeWidth="1.7" />
            <circle cx={x} cy="152" r="6" fill="var(--accent)" strokeWidth="1.2" />
          </g>
        ))}
      </g>

      {/* Pista e linhas de registro */}
      <g stroke="var(--accent-ink)" strokeWidth="1">
        <path d="M16 158h428" />
        <path d="M40 168h114m36 0h108m30 0h76" opacity=".75" />
        <path d="M98 176h78m58 0h84" opacity=".55" />
      </g>
    </svg>
  );
}
