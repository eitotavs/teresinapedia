import { ImageResponse } from "next/og";
import apagoes from "../../public/data/apagoes.json";
import onibus from "../../public/data/onibus.json";

export const alt =
  "Luz e Linha — Mapa dos Apagões (ANEEL) e Ônibus & Calor em Teresina";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fmtNum = (v: number, d = 1) =>
  v.toLocaleString("pt-BR", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

export default function OpenGraphImage() {
  const ra = apagoes.resumo;
  const ro = onibus.resumo;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "54px 62px",
          backgroundColor: "#09090B",
          color: "#FAFAFA",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 20,
              color: "#60A5FA",
              letterSpacing: 2.5,
              fontWeight: 700,
            }}
          >
            REDE TERESINAPÉDIA · ESPECIAL #03
          </div>
          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: 999,
              border: "1px solid #242429",
              backgroundColor: "#111113",
              fontSize: 17,
              color: "#A1A1AA",
            }}
          >
            ANEEL · OSM · IBGE · LANDSAT 9
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 66,
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: -2,
            }}
          >
            Luz e Linha em Teresina
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              color: "#A1A1AA",
              marginTop: 16,
            }}
          >
            Mapa dos apagões da Equatorial Piauí e exposição solar nos pontos de ônibus
          </div>
        </div>

        <div style={{ display: "flex", gap: 20 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              padding: "22px 24px",
              borderRadius: 16,
              border: "1px solid #242429",
              backgroundColor: "#111113",
            }}
          >
            <div style={{ display: "flex", fontSize: 16, color: "#60A5FA" }}>
              APAGÕES EM {ra.ano_completo_mais_recente} (ANEEL)
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 42,
                fontWeight: 700,
                marginTop: 8,
              }}
            >
              {fmtNum(ra.dec_exclusivos_completo, 2)} h
            </div>
            <div style={{ display: "flex", fontSize: 17, color: "#A1A1AA", marginTop: 6 }}>
              {ra.conjuntos_acima_limite_dec_completo} de {ra.conjuntos_ativos_total} conjuntos acima do teto
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              padding: "22px 24px",
              borderRadius: 16,
              border: "1px solid #242429",
              backgroundColor: "#111113",
            }}
          >
            <div style={{ display: "flex", fontSize: 16, color: "#34D399" }}>
              COMPENSAÇÕES PAGAS
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 42,
                fontWeight: 700,
                marginTop: 8,
              }}
            >
              R$ {fmtNum(ra.compensacao_acumulada_todos_rs / 1_000_000, 1)} mi
            </div>
            <div style={{ display: "flex", fontSize: 17, color: "#A1A1AA", marginTop: 6 }}>
              creditados na fatura ({ra.compensacao_serie_ano_inicio}–{ra.ano_mais_recente})
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              padding: "22px 24px",
              borderRadius: 16,
              border: "1px solid #242429",
              backgroundColor: "#111113",
            }}
          >
            <div style={{ display: "flex", fontSize: 16, color: "#FBBF24" }}>
              ESPERAR ÔNIBUS NO SOL
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 42,
                fontWeight: 700,
                marginTop: 8,
              }}
            >
              {ro.total_paradas_osm} paradas
            </div>
            <div style={{ display: "flex", fontSize: 17, color: "#A1A1AA", marginTop: 6 }}>
              {ro.bairros_exposicao_critica} bairros críticos · {ro.bairros_sem_parada_osm} sem parada OSM
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
