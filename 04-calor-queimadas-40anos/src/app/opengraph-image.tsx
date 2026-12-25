import { ImageResponse } from "next/og";
import ilhas from "../../public/data/ilhas_calor.json";
import queimadas from "../../public/data/queimadas.json";
import mapbiomas from "../../public/data/mapbiomas_40anos.json";

export const alt =
  "Teresina em 40 Verões — Ilhas de calor, queimadas e expansão urbana";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fmtDec = (v: number, d = 1) =>
  v.toLocaleString("pt-BR", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

export default function OpenGraphImage() {
  const amp = ilhas.resumo.amplitude_total_c;
  const maxForno = ilhas.resumo.mais_critico_forno;
  const totalFocos = queimadas.resumo.total_focos_serie;
  const pctBro = queimadas.resumo.pct_focos_bro_bro;
  const urbFator = mapbiomas.resumo.urbana_fator ?? 2.7;
  const vegPct = Math.abs(mapbiomas.resumo.vegetacao_delta_pct ?? 21);

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "56px 64px",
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
              alignItems: "center",
              gap: 14,
              fontSize: 22,
              color: "#60A5FA",
              letterSpacing: 2,
              fontWeight: 700,
            }}
          >
            REDE TERESINAPÉDIA · ESPECIAL #04
          </div>
          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: 999,
              border: "1px solid #32323A",
              backgroundColor: "#111113",
              fontSize: 18,
              color: "#A1A1AA",
            }}
          >
            LANDSAT 9 · INPE · OPEN-METEO · MAPBIOMAS COL. 11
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
            Teresina em 40 Verões
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              color: "#A1A1AA",
              marginTop: 16,
            }}
          >
            Ilhas de calor no B-R-O Bró, radar de queimadas e 41 anos de
            expansão urbana
          </div>
        </div>

        <div style={{ display: "flex", gap: 22 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              padding: "24px 26px",
              borderRadius: 18,
              border: "1px solid #242429",
              backgroundColor: "#111113",
            }}
          >
            <div style={{ display: "flex", fontSize: 17, color: "#F59E0B" }}>
              AMPLITUDE TÉRMICA (LANDSAT 9)
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 44,
                fontWeight: 700,
                marginTop: 8,
              }}
            >
              {fmtDec(amp)}°C
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 18,
                color: "#A1A1AA",
                marginTop: 6,
              }}
            >
              Topo do Forno: {maxForno.nome} ({fmtDec(maxForno.indice_forno)}/100)
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              padding: "24px 26px",
              borderRadius: 18,
              border: "1px solid #242429",
              backgroundColor: "#111113",
            }}
          >
            <div style={{ display: "flex", fontSize: 17, color: "#F87171" }}>
              QUEIMADAS NA REGIÃO (2016–2026)
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 44,
                fontWeight: 700,
                marginTop: 8,
              }}
            >
              {totalFocos.toLocaleString("pt-BR")} focos
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 18,
                color: "#A1A1AA",
                marginTop: 6,
              }}
            >
              {fmtDec(pctBro)}% no B-R-O Bró · INPE Sat. Ref.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              padding: "24px 26px",
              borderRadius: 18,
              border: "1px solid #242429",
              backgroundColor: "#111113",
            }}
          >
            <div style={{ display: "flex", fontSize: 17, color: "#60A5FA" }}>
              MANCHA URBANA (1985–2025)
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 44,
                fontWeight: 700,
                marginTop: 8,
              }}
            >
              {fmtDec(urbFator)}× maior
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 18,
                color: "#A1A1AA",
                marginTop: 6,
              }}
            >
              −{fmtDec(vegPct)}% de vegetação nativa
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
