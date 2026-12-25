import { ImageResponse } from "next/og";
import { geoMercator, geoPath } from "d3-geo";
import neighborhoods from "../../public/data/teresina_geo.json";
import redeResumo from "../../public/data/rede_resumo.json";
import { shareImage } from "@/lib/metadata";

export const alt = shareImage.alt;
export const size = { width: shareImage.width, height: shareImage.height };
export const contentType = "image/png";

const fmtBRL = (v: number | null | undefined) =>
  v == null ? "—" : `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function OpenGraphImage() {
  const collection = neighborhoods.bairros as unknown as GeoJSON.FeatureCollection;
  const projection = geoMercator().fitExtent([[18, 18], [382, 482]], collection);
  const path = geoPath(projection);
  const gas = redeResumo.gasolina;
  const cesta = redeResumo.inflacao.cestaBasica;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "52px 56px",
          backgroundColor: "#0c1426",
          backgroundImage: "linear-gradient(115deg, #0b1324 18%, #162d55 100%)",
          color: "#f8fafc",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 670 }}>
          <div style={{ display: "flex", fontSize: 21, color: "#93c5fd", letterSpacing: 3 }}>
            REDE TERESINAPÉDIA · DADOS OFICIAIS
          </div>
          <div style={{ display: "flex", fontSize: 78, fontWeight: 700, marginTop: 14 }}>
            Teresinapédia
          </div>
          <div style={{ display: "flex", fontSize: 27, color: "#dbeafe", marginTop: 14 }}>
            Bairros, apagões, ônibus, calor, 40 anos, bolso e inflação
          </div>
          <div style={{ display: "flex", gap: 16, marginTop: 38 }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "14px 18px",
                borderRadius: 14,
                border: "1px solid rgba(147,197,253,0.28)",
                backgroundColor: "rgba(15,23,42,0.58)",
                minWidth: 165,
              }}
            >
              <div style={{ display: "flex", fontSize: 16, color: "#93c5fd" }}>BAIRROS</div>
              <div style={{ display: "flex", fontSize: 28, fontWeight: 700, marginTop: 4 }}>123</div>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "14px 18px",
                borderRadius: 14,
                border: "1px solid rgba(147,197,253,0.28)",
                backgroundColor: "rgba(15,23,42,0.58)",
                minWidth: 195,
              }}
            >
              <div style={{ display: "flex", fontSize: 16, color: "#93c5fd" }}>GASOLINA MÍN.</div>
              <div style={{ display: "flex", fontSize: 28, fontWeight: 700, marginTop: 4 }}>
                {fmtBRL(gas.min)}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "14px 18px",
                borderRadius: 14,
                border: "1px solid rgba(147,197,253,0.28)",
                backgroundColor: "rgba(15,23,42,0.58)",
                minWidth: 215,
              }}
            >
              <div style={{ display: "flex", fontSize: 16, color: "#93c5fd" }}>CESTA BÁSICA</div>
              <div style={{ display: "flex", fontSize: 28, fontWeight: 700, marginTop: 4 }}>
                {fmtBRL(cesta.valor)}
              </div>
            </div>
          </div>
        </div>
        <svg width="400" height="500" viewBox="0 0 400 500">
          {collection.features.map((feature, index) => (
            <path
              key={index}
              d={path(feature) ?? ""}
              fill="#60a5fa"
              stroke="#102047"
              strokeWidth="1"
            />
          ))}
        </svg>
      </div>
    ),
    size,
  );
}
