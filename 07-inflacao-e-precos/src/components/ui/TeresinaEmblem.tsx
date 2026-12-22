export function TeresinaEmblem({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="1" y="1" width="38" height="38" rx="10" fill="#2563EB" />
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
