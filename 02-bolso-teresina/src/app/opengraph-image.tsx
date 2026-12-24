import { ImageResponse } from "next/og";
import gasolina from "../../public/data/gasolina.json";
import voos from "../../public/data/voos.json";
import solar from "../../public/data/solar.json";

export const alt = "Quanto Custa, Teresina? — Gasolina, voos e energia solar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fmtBRL = (v: number) =>
  `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function OpenGraphImage() {
  const lastWeek = gasolina[gasolina.length - 1];
  const prices = lastWeek.postos.map((p: { preco: number }) => p.preco);
  const minGas = Math.min(...prices);
  const avgGas = prices.reduce((a: number, b: number) => a + b, 0) / prices.length;

  const byHour = new Map<string, [number, number]>();
  for (const v of voos as Array<{ situacao: string; minutos: number | null; prevista: string }>) {
    if (v.situacao === "CANCELADO" || (v.situacao === "REALIZADO" && v.minutos != null)) {
      const h = v.prevista.slice(11, 13);
      const cur = byHour.get(h) ?? [0, 0];
      cur[0] += v.situacao === "CANCELADO" || (v.minutos ?? 0) > 30 ? 1 : 0;
      cur[1] += 1;
      byHour.set(h, cur);
    }
  }
  const worst = [...byHour.entries()]
    .filter(([, [, n]]) => n >= 50)
    .map(([h, [r, n]]) => ({ hora: `${h}h`, pct: (r / n) * 100 }))
    .sort((a, b) => b.pct - a.pct)[0];

  const peakSolar = Math.max(...solar.whMesDia);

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
          backgroundColor: "#0c1426",
          backgroundImage: "linear-gradient(120deg, #0b1324 15%, #162d55 100%)",
          color: "#f8fafc",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 22, color: "#93c5fd", letterSpacing: 3 }}>
            REDE TERESINAPÉDIA · ESPECIAL #02
          </div>
          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: 999,
              border: "1px solid rgba(147,197,253,0.35)",
              fontSize: 18,
              color: "#dbeafe",
            }}
          >
            ANP · ANAC · INPE · ANEEL
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 70, fontWeight: 700, lineHeight: 1.08 }}>
            Quanto Custa, Teresina?
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#dbeafe", marginTop: 18 }}>
            Preços de gasolina, pontualidade de voos em SBTE e simulador solar
          </div>
        </div>

        <div style={{ display: "flex", gap: 22 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              padding: "22px 24px",
              borderRadius: 18,
              border: "1px solid rgba(147,197,253,0.28)",
              backgroundColor: "rgba(15,23,42,0.58)",
            }}
          >
            <div style={{ display: "flex", fontSize: 18, color: "#93c5fd" }}>GASOLINA (ANP)</div>
            <div style={{ display: "flex", fontSize: 42, fontWeight: 700, marginTop: 8 }}>
              {fmtBRL(minGas)}
            </div>
            <div style={{ display: "flex", fontSize: 18, color: "#cbd5e1", marginTop: 6 }}>
              média {fmtBRL(avgGas)} · {prices.length} postos
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              padding: "22px 24px",
              borderRadius: 18,
              border: "1px solid rgba(147,197,253,0.28)",
              backgroundColor: "rgba(15,23,42,0.58)",
            }}
          >
            <div style={{ display: "flex", fontSize: 18, color: "#93c5fd" }}>PIOR HORA SBTE</div>
            <div style={{ display: "flex", fontSize: 42, fontWeight: 700, marginTop: 8 }}>
              {worst ? `${worst.hora} · ${worst.pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : "—"}
            </div>
            <div style={{ display: "flex", fontSize: 18, color: "#cbd5e1", marginTop: 6 }}>
              {voos.length.toLocaleString("pt-BR")} movimentos analisados
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              padding: "22px 24px",
              borderRadius: 18,
              border: "1px solid rgba(147,197,253,0.28)",
              backgroundColor: "rgba(15,23,42,0.58)",
            }}
          >
            <div style={{ display: "flex", fontSize: 18, color: "#93c5fd" }}>PICO SOLAR (INPE)</div>
            <div style={{ display: "flex", fontSize: 42, fontWeight: 700, marginTop: 8 }}>
              {peakSolar.toLocaleString("pt-BR")} Wh/m²
            </div>
            <div style={{ display: "flex", fontSize: 18, color: "#cbd5e1", marginTop: 6 }}>
              média {solar.whDia.toLocaleString("pt-BR")} Wh/m²·dia
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
