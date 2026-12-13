import React from "react";

interface TeresinaEmblemProps {
  variant?: "mark" | "hero";
  className?: string;
}

/**
 * Emblema geométrico da Teresinapédia:
 * Ponte Estaiada + Encontro dos Rios Poti & Parnaíba, adaptado para Light e Dark mode.
 */
export function TeresinaEmblem({
  variant = "mark",
  className = "",
}: TeresinaEmblemProps) {
  if (variant === "mark") {
    return (
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="10"
          fill="#2563EB"
        />
        {/* Torre da Ponte Estaiada */}
        <path
          d="M20 8V25.5"
          stroke="#FFFFFF"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Estais */}
        <path
          d="M20 11.5L10 24.5M20 15L14 24.5M20 11.5L30 24.5M20 15L26 24.5"
          stroke="#DBEAFE"
          strokeOpacity="0.85"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        {/* Tabuleiro */}
        <path
          d="M8 25H32"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Encontro dos rios */}
        <path
          d="M8.5 30.5C12.8 28.7 16.6 32 20 30.5C23.4 29 27.2 32 31.5 30.5"
          stroke="#BFDBFE"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 360 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Ilustração geométrica de Teresina: Encontro dos Rios e Ponte Estaiada"
    >
      {/* Retícula cartográfica neutra */}
      <g stroke="var(--border-strong)" strokeOpacity="0.55" strokeWidth="0.8">
        <line x1="20" y1="44" x2="340" y2="44" strokeDasharray="3 4" />
        <line x1="20" y1="88" x2="340" y2="88" strokeDasharray="3 4" />
        <line x1="20" y1="132" x2="340" y2="132" strokeDasharray="3 4" />
        <line x1="90" y1="14" x2="90" y2="176" strokeDasharray="3 4" />
        <line x1="180" y1="14" x2="180" y2="176" strokeDasharray="3 4" />
        <line x1="270" y1="14" x2="270" y2="176" strokeDasharray="3 4" />
      </g>

      {/* Halo discreto de referência */}
      <circle cx="180" cy="70" r="34" stroke="var(--border-strong)" strokeWidth="1" />
      <circle
        cx="180"
        cy="70"
        r="20"
        fill="var(--accent-soft)"
        stroke="var(--accent)"
        strokeOpacity="0.55"
        strokeWidth="1.2"
      />

      {/* Estais da Ponte Estaiada */}
      <g stroke="var(--accent)" strokeOpacity="0.6" strokeWidth="1.1">
        <line x1="180" y1="36" x2="62" y2="130" />
        <line x1="180" y1="48" x2="90" y2="130" />
        <line x1="180" y1="60" x2="118" y2="130" />
        <line x1="180" y1="74" x2="146" y2="130" />
        <line x1="180" y1="36" x2="298" y2="130" />
        <line x1="180" y1="48" x2="270" y2="130" />
        <line x1="180" y1="60" x2="242" y2="130" />
        <line x1="180" y1="74" x2="214" y2="130" />
      </g>

      {/* Mastro + mirante */}
      <path d="M180 22L175 130H185L180 22Z" fill="var(--ink)" />
      <rect x="170" y="33" width="20" height="4.5" rx="2.2" fill="var(--accent)" />

      {/* Tabuleiro */}
      <line
        x1="30"
        y1="131"
        x2="330"
        y2="131"
        stroke="var(--ink)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Encontro dos Rios */}
      <path
        d="M36 154C92 142 132 164 180 154C228 144 268 164 324 154"
        stroke="var(--accent)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M64 168C110 159 144 174 180 167C216 160 250 174 296 168"
        stroke="var(--accent)"
        strokeOpacity="0.4"
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* Coordenadas */}
      <text
        x="24"
        y="24"
        fill="var(--ink-muted)"
        fontSize="8.5"
        fontFamily="monospace"
        letterSpacing="1"
      >
        05°05&apos;21&quot;S · 42°48&apos;07&quot;W
      </text>
      <text
        x="336"
        y="24"
        textAnchor="end"
        fill="var(--accent-ink)"
        fontSize="8.5"
        fontFamily="monospace"
        letterSpacing="1"
      >
        IBGE 2211001 · ESPECIAL #1
      </text>
    </svg>
  );
}
