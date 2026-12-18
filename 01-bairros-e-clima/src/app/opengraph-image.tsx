import { ImageResponse } from "next/og";
import { geoMercator, geoPath } from "d3-geo";
import neighborhoods from "../../public/data/teresina_geo.json";
import { shareImage } from "@/lib/metadata";

export const alt = shareImage.alt;
export const size = { width: shareImage.width, height: shareImage.height };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const collection = neighborhoods.bairros as unknown as GeoJSON.FeatureCollection;
  const projection = geoMercator().fitExtent([[18, 18], [402, 502]], collection);
  const path = geoPath(projection);

  return new ImageResponse(
    (
      <div style={{
        display: "flex",
        alignItems: "center",
        width: "100%",
        height: "100%",
        padding: "56px",
        backgroundColor: "#0c1426",
        backgroundImage: "linear-gradient(115deg, #111a30 20%, #162d55 100%)",
        color: "#f8fafc",
      }}>
        <div style={{ display: "flex", flexDirection: "column", width: 650 }}>
          <div style={{ fontSize: 24, color: "#93c5fd", letterSpacing: 3 }}>
            ATLAS CÍVICO DE TERESINA
          </div>
          <div style={{ fontSize: 84, fontWeight: 700, marginTop: 16 }}>
            Teresinapédia
          </div>
          <div style={{ fontSize: 32, color: "#dbeafe", marginTop: 16 }}>
            Bairros, qualidade de vida e clima
          </div>
        </div>
        <svg width="420" height="520" viewBox="0 0 420 520">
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
