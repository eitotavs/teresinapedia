import { ImageResponse } from "next/og";
import resumo from "../../public/data/inflacao/resumo.json";
import teresina from "../../public/data/inflacao/teresina.json";

export const alt = "Termômetro da Inflação — IPCA, Cesta Básica DIEESE e SINAPI-PI";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fmtBRL = (v: number) =>
  `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtPct = (v: number) =>
  `${v >= 0 ? "+" : ""}${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

export default function OpenGraphImage() {
  const ref = resumo.meta.ultimaReferencia;
  const br = resumo.serieRegioes.BR;
  const ipcaMes = br.m[br.m.length - 1] ?? 0;
  const ipca12m = br.a12[br.a12.length - 1] ?? 0;

  const topGrupo = [...resumo.grupos]
    .map((g) => ({ nome: g.nome, m: g.m[g.m.length - 1] ?? -999 }))
    .sort((a, b) => b.m - a.m)[0];

  const cestaSeries = teresina.dieeseCesta.series;
  const cestaLast = cestaSeries[cestaSeries.length - 1];
  const cestaPrev = cestaSeries[cestaSeries.length - 2];
  const cestaVar = cestaPrev ? (cestaLast.valor / cestaPrev.valor - 1) * 100 : null;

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
            REDE TERESINAPÉDIA · ESPECIAL #07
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
            IBGE · BCB · DIEESE · SINAPI-PI
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 68, fontWeight: 700, lineHeight: 1.08 }}>
            Termômetro da Inflação
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#dbeafe", marginTop: 18 }}>
            IPCA oficial ({ref}) e indicadores de custo de vida em Teresina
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
            <div style={{ display: "flex", fontSize: 18, color: "#93c5fd" }}>CESTA BÁSICA (THE)</div>
            <div style={{ display: "flex", fontSize: 42, fontWeight: 700, marginTop: 8 }}>
              {fmtBRL(cestaLast.valor)}
            </div>
            <div style={{ display: "flex", fontSize: 18, color: "#cbd5e1", marginTop: 6 }}>
              {cestaVar != null ? `${fmtPct(cestaVar)} no mês` : cestaLast.mes} · {cestaLast.pctSalarioMin.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% do SM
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
            <div style={{ display: "flex", fontSize: 18, color: "#93c5fd" }}>IPCA BRASIL (12M)</div>
            <div style={{ display: "flex", fontSize: 42, fontWeight: 700, marginTop: 8 }}>
              {fmtPct(ipca12m)}
            </div>
            <div style={{ display: "flex", fontSize: 18, color: "#cbd5e1", marginTop: 6 }}>
              {fmtPct(ipcaMes)} no mês ({ref})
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
            <div style={{ display: "flex", fontSize: 18, color: "#93c5fd" }}>MAIOR ALTA NO MÊS</div>
            <div style={{ display: "flex", fontSize: 42, fontWeight: 700, marginTop: 8 }}>
              {fmtPct(topGrupo.m)}
            </div>
            <div style={{ display: "flex", fontSize: 18, color: "#cbd5e1", marginTop: 6 }}>
              {topGrupo.nome}
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
