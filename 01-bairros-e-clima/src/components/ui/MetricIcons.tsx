import React from "react";

interface MetricIconProps {
  name: string;
  className?: string;
}

const ALIAS_MAP: Record<string, string> = {
  arborizacao: "arborizacao_pct",
  arborizacao_5plus: "arborizacao_5plus_pct",
  iluminacao: "iluminacao_pct",
  asfalto: "asfalto_pct",
  calcada: "calcada_pct",
  obstaculo_calcada: "obstaculo_calcada_pct",
  rampa: "rampa_pct",
  bueiro: "bueiro_pct",
  ponto_onibus: "ponto_onibus_pct",
  ciclovia: "ciclovia_pct",
  deficit_sombra: "sombra",
  asfalto_sem_bueiro: "alagamento",
  calcada_ilusoria: "acessibilidade",
  bro_bro: "calor",
  temp_superficie_c: "calor",
  esgoto_rede_pct: "alagamento",
  agua_rede_pct: "chuva",
  lixo_coletado_pct: "bueiro_pct",
  alfabetizacao_pct: "indice_urbano",
  calcada_livre_pct: "acessibilidade",
  dengue_nowcast: "dengue",
  dengue_rt: "dengue",
  tempo_real: "clima",
};

/**
 * Ícones geométricos autorais (stroke 1.75, traço limpo 24x24) para métricas urbanas e climáticas.
 */
export function MetricIcon({
  name,
  className = "h-5 w-5",
}: MetricIconProps): React.ReactElement {
  const key = ALIAS_MAP[name] ?? name;

  const baseProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };

  switch (key) {
    case "indice_urbano":
      return (
        <svg {...baseProps}>
          <path d="M12 3L19.8 7.5V16.5L12 21L4.2 16.5V7.5L12 3Z" />
          <path d="M12 8V12L15.5 14" />
          <circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
        </svg>
      );

    case "arborizacao_pct":
      return (
        <svg {...baseProps}>
          <path d="M12 20V11" />
          <path d="M12 14L9.5 12" />
          <path d="M12 12.5L14.5 10.5" />
          <path d="M12 3.5C8.5 3.5 6 6.1 6 9.3C6 12.2 8.4 14.5 12 14.5C15.6 14.5 18 12.2 18 9.3C18 6.1 15.5 3.5 12 3.5Z" />
          <path d="M7.5 20H16.5" />
        </svg>
      );

    case "arborizacao_5plus_pct":
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="7.5" r="3.5" />
          <circle cx="6.8" cy="11" r="2.8" />
          <circle cx="17.2" cy="11" r="2.8" />
          <path d="M12 11V20" />
          <path d="M7 13.8V20" />
          <path d="M17 13.8V20" />
          <path d="M4 20H20" />
        </svg>
      );

    case "iluminacao_pct":
      return (
        <svg {...baseProps}>
          <path d="M7 20V6.5C7 4.8 8.3 3.5 10 3.5H15.5" />
          <path d="M13.5 3.5H17.5L16.5 6.5H14.5L13.5 3.5Z" />
          <path d="M15.5 9.5V11" />
          <path d="M12.3 9L11.3 10.2" />
          <path d="M18.7 9L19.7 10.2" />
          <path d="M4.5 20H9.5" />
        </svg>
      );

    case "asfalto_pct":
      return (
        <svg {...baseProps}>
          <path d="M7.5 4L3.5 20" />
          <path d="M16.5 4L20.5 20" />
          <path d="M12 5V8" />
          <path d="M12 11.2V14.2" />
          <path d="M12 17.4V20" />
        </svg>
      );

    case "calcada_pct":
      return (
        <svg {...baseProps}>
          <path d="M3 16.5H21" />
          <path d="M3 16.5L6.5 7.5H17.5L21 16.5" />
          <path d="M3 16.5V19.5H21V16.5" />
          <path d="M12 7.5V16.5" />
          <path d="M5 12H19" />
        </svg>
      );

    case "obstaculo_calcada_pct":
      return (
        <svg {...baseProps}>
          <path d="M3 19.5H21" />
          <path d="M7.5 19.5L11.2 6.5C11.4 5.7 12.6 5.7 12.8 6.5L16.5 19.5" />
          <path d="M9.7 12H14.3" />
          <path d="M8.6 15.8H15.4" />
        </svg>
      );

    case "rampa_pct":
      return (
        <svg {...baseProps}>
          <path d="M3 19H21" />
          <path d="M4.5 19L19.5 10.5V19" />
          <path d="M8.5 11.5L13.5 8.6" />
          <path d="M11 7.6L13.8 8.4L12.8 11.2" />
        </svg>
      );

    case "bueiro_pct":
      return (
        <svg {...baseProps}>
          <rect x="3.5" y="7" width="17" height="10" rx="2" />
          <path d="M7.5 7V17" />
          <path d="M12 7V17" />
          <path d="M16.5 7V17" />
          <path d="M12 3.5V5" />
          <path d="M8 20H16" />
        </svg>
      );

    case "ponto_onibus_pct":
      return (
        <svg {...baseProps}>
          <rect x="5" y="5" width="14" height="12" rx="2.5" />
          <path d="M5 11.5H19" />
          <path d="M8 17V19.5" />
          <path d="M16 17V19.5" />
          <circle cx="8.5" cy="14.3" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="15.5" cy="14.3" r="0.9" fill="currentColor" stroke="none" />
          <path d="M9 8.2H15" />
        </svg>
      );

    case "ciclovia_pct":
      return (
        <svg {...baseProps}>
          <circle cx="6.5" cy="15.5" r="3.2" />
          <circle cx="17.5" cy="15.5" r="3.2" />
          <path d="M6.5 15.5L10.5 9.5H15L17.5 15.5" />
          <path d="M10.5 9.5L12.5 15.5H6.5" />
          <path d="M14.2 7.5H16.8" />
          <path d="M9 7.5H11.5" />
        </svg>
      );

    case "populacao":
      return (
        <svg {...baseProps}>
          <circle cx="9.2" cy="8.2" r="2.8" />
          <path d="M3.8 19C3.8 15.9 6.2 13.8 9.2 13.8C12.2 13.8 14.6 15.9 14.6 19" />
          <circle cx="16.2" cy="9.2" r="2.2" />
          <path d="M15.8 14.2C18.2 14.4 20.2 16.3 20.2 19" />
        </svg>
      );

    case "clima":
      return (
        <svg {...baseProps}>
          <circle cx="9" cy="8.5" r="3" />
          <path d="M9 3V4" />
          <path d="M3.5 8.5H4.5" />
          <path d="M5.1 4.6L5.8 5.3" />
          <path d="M12.9 4.6L12.2 5.3" />
          <path d="M8.5 18.5H17C19.2 18.5 20.8 16.9 20.8 14.8C20.8 12.9 19.4 11.4 17.5 11.2C16.9 9.1 15 7.7 12.8 7.7C10.5 7.7 8.6 9.3 8.1 11.5C6.3 11.8 5 13.3 5 15.1C5 17 6.5 18.5 8.5 18.5Z" />
        </svg>
      );

    case "calor":
      return (
        <svg {...baseProps}>
          <path d="M10 4.5C10 3.4 10.9 2.5 12 2.5C13.1 2.5 14 3.4 14 4.5V13.4C15.2 14.1 16 15.4 16 17C16 19.2 14.2 21 12 21C9.8 21 8 19.2 8 17C8 15.4 8.8 14.1 10 13.4V4.5Z" />
          <circle cx="12" cy="17" r="1.5" fill="currentColor" stroke="none" />
          <path d="M12 11.5V15.5" />
          <path d="M18.2 7.5C19.2 8.5 19.2 10 18.2 11" />
          <path d="M5.8 7.5C4.8 8.5 4.8 10 5.8 11" />
        </svg>
      );

    case "chuva":
      return (
        <svg {...baseProps}>
          <path d="M7 14.5H17.2C19.3 14.5 20.8 13 20.8 11.1C20.8 9.3 19.5 7.9 17.7 7.7C17 5.4 14.9 3.8 12.4 3.8C9.5 3.8 7.2 6 7 8.8C5.1 9.1 3.8 10.6 3.8 12.3C3.8 13.6 5.2 14.5 7 14.5Z" />
          <path d="M8.5 17.5L7.3 20.5" />
          <path d="M12.7 17.5L11.5 20.5" />
          <path d="M16.9 17.5L15.7 20.5" />
        </svg>
      );

    case "dengue":
      return (
        <svg {...baseProps}>
          <path d="M12 3.2L19 6.2V11.8C19 16.3 15.9 19.7 12 21C8.1 19.7 5 16.3 5 11.8V6.2L12 3.2Z" />
          <path d="M8.2 12.2H10.2L11.4 9.5L13.1 14.6L14.2 12.2H16" />
        </svg>
      );

    case "zona":
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 3.5V20.5" />
          <path d="M3.5 12H20.5" />
          <circle cx="12" cy="12" r="2.2" />
        </svg>
      );

    case "alagamento":
      return (
        <svg {...baseProps}>
          <path d="M4 10.5H20" />
          <path d="M7.5 4.5L5.5 10.5" />
          <path d="M16.5 4.5L18.5 10.5" />
          <path d="M12 5.5V8.5" />
          <path d="M3.5 15.2C5.2 13.8 6.8 13.8 8.5 15.2C10.2 16.6 11.8 16.6 13.5 15.2C15.2 13.8 16.8 13.8 18.5 15.2C19.3 15.9 20 16.1 20.5 16" />
          <path d="M3.5 19.2C5.2 17.8 6.8 17.8 8.5 19.2C10.2 20.6 11.8 20.6 13.5 19.2C15.2 17.8 16.8 17.8 18.5 19.2C19.3 19.9 20 20.1 20.5 20" />
        </svg>
      );

    case "sombra":
      return (
        <svg {...baseProps}>
          <circle cx="17.5" cy="6.5" r="2.5" />
          <path d="M17.5 2.5V3" />
          <path d="M21 6.5H21.5" />
          <path d="M9.5 7.5C6.5 7.5 4.2 9.8 4.2 12.6C4.2 15.2 6.3 17.2 9.5 17.2C12.7 17.2 14.8 15.2 14.8 12.6C14.8 9.8 12.5 7.5 9.5 7.5Z" />
          <path d="M9.5 14V20.5" />
          <path d="M5 20.5H19" />
        </svg>
      );

    case "acessibilidade":
      return (
        <svg {...baseProps}>
          <circle cx="10.5" cy="5.2" r="1.7" />
          <path d="M10.5 8.5V13.5H15.5L17.5 18.5" />
          <path d="M10.5 10.5H14.5" />
          <path d="M13.3 16.6C12.6 18.3 10.9 19.5 9 19.5C6.5 19.5 4.5 17.5 4.5 15C4.5 13.2 5.6 11.6 7.2 10.9" />
        </svg>
      );

    default:
      return (
        <svg {...baseProps}>
          <rect x="4" y="13" width="3.5" height="7" rx="1" />
          <rect x="10.25" y="9" width="3.5" height="11" rx="1" />
          <rect x="16.5" y="5" width="3.5" height="15" rx="1" />
        </svg>
      );
  }
}
