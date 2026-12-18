import { geoMercator, geoPath } from "d3-geo";
import type { FeatureCollection } from "geojson";
import { ArrowUp } from "lucide-react";
import type { TeresinaGeoDataset } from "@/lib/types";
import styles from "./AtlasCoverMap.module.css";

export function AtlasCoverMap({ geo }: { geo: TeresinaGeoDataset }) {
  const bairros = geo.bairros as unknown as FeatureCollection;
  const projection = geoMercator().fitExtent([[46, 12], [436, 308]], bairros);
  const path = geoPath(projection).digits(1);

  return (
    <figure className="overflow-hidden">
      <div className="portal-map relative isolate">
        <svg
          className="relative block h-full w-full"
          viewBox="0 0 480 320"
          role="group"
          aria-label="Mapa da malha oficial de bairros de Teresina"
        >
          {bairros.features.map((bairro) => {
            const id = String(bairro.properties?.id ?? "");
            const nome = String(bairro.properties?.nome ?? "Bairro");
            return (
              <a key={id} href={`/bairros?ficha=${encodeURIComponent(id)}`} className={styles.bairro} aria-label={`Abrir ficha do bairro ${nome}`}>
                <title>{nome}</title>
                <path d={path(bairro) ?? undefined} />
                <text x="240" y="301" textAnchor="middle" className={styles.label}>{nome}</text>
              </a>
            );
          })}
        </svg>
        <div className="absolute right-4 top-4 flex items-center gap-1.5 font-mono-hud text-xs text-[var(--ink-secondary)]">
          <ArrowUp className="size-4 text-[var(--accent-ink)]" aria-hidden="true" />
          N
        </div>
      </div>
      <figcaption className="border-y border-[var(--border)] px-4 py-2.5 font-mono-hud text-[11px] text-[var(--ink-muted)] sm:px-5">
        Malha de bairros · IBGE Censo 2022
      </figcaption>
    </figure>
  );
}
