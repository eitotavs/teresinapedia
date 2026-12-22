"use client";
import { useId, useState, type ComponentType, type ReactNode } from "react";
import {
  Apple,
  Armchair,
  Baby,
  Bean,
  Bed,
  Beef,
  Beer,
  Bike,
  BookOpen,
  Bus,
  Candy,
  Car,
  Carrot,
  CircleHelp,
  Citrus,
  Coffee,
  Croissant,
  CupSoda,
  Download,
  Droplets,
  Drumstick,
  Dumbbell,
  Egg,
  Fish,
  Flame,
  Footprints,
  Fuel,
  Gem,
  Glasses,
  GraduationCap,
  Hammer,
  HeartPulse,
  Home,
  Hospital,
  IceCreamCone,
  ImageDown,
  KeyRound,
  Laptop,
  LeafyGreen,
  Luggage,
  Milk,
  Music,
  PawPrint,
  Pencil,
  Phone,
  Pill,
  Plane,
  Receipt,
  Refrigerator,
  Scissors,
  Shirt,
  ShoppingBasket,
  Smile,
  Smartphone,
  Sofa,
  Soup,
  Sparkles,
  SprayCan,
  Stethoscope,
  Ticket,
  TrainFront,
  Tv,
  Utensils,
  UtensilsCrossed,
  WashingMachine,
  Watch,
  Wheat,
  Wifi,
  Wine,
  Wrench,
  Zap,
} from "lucide-react";
import { download, image, type Row } from "@/lib/export";
import { Modal } from "./shared";
import {
  METRICA_LABELS,
  formatMonthShort,
  formatNumberBR,
  formatPct,
  formatPeso,
  formatReais,
  getLatestValid,
  isFiniteNumber,
  normalizeSearch,
  type CsvRow,
  type GrupoResumo,
  type MetricaKey,
  type SubitemSerie,
} from "@/lib/inflacao";

type IconComp = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
type CatTone =
  | "food"
  | "housing"
  | "homegoods"
  | "apparel"
  | "transport"
  | "health"
  | "personal"
  | "education"
  | "comms"
  | "default";

const SECTOR_DEFAULTS: Record<string, { icon: IconComp; tone: CatTone }> = {
  "1": { icon: Utensils, tone: "food" },
  "7170": { icon: Utensils, tone: "food" },
  "alimentacao e bebidas": { icon: Utensils, tone: "food" },
  "2": { icon: Home, tone: "housing" },
  "7445": { icon: Home, tone: "housing" },
  habitacao: { icon: Home, tone: "housing" },
  "3": { icon: Armchair, tone: "homegoods" },
  "7486": { icon: Armchair, tone: "homegoods" },
  "artigos de residencia": { icon: Armchair, tone: "homegoods" },
  "4": { icon: Shirt, tone: "apparel" },
  "7558": { icon: Shirt, tone: "apparel" },
  vestuario: { icon: Shirt, tone: "apparel" },
  "5": { icon: Car, tone: "transport" },
  "7625": { icon: Car, tone: "transport" },
  transportes: { icon: Car, tone: "transport" },
  "6": { icon: HeartPulse, tone: "health" },
  "7660": { icon: HeartPulse, tone: "health" },
  "saude e cuidados pessoais": { icon: HeartPulse, tone: "health" },
  "7": { icon: Smile, tone: "personal" },
  "7712": { icon: Smile, tone: "personal" },
  "despesas pessoais": { icon: Smile, tone: "personal" },
  "8": { icon: GraduationCap, tone: "education" },
  "7766": { icon: GraduationCap, tone: "education" },
  educacao: { icon: GraduationCap, tone: "education" },
  "9": { icon: Wifi, tone: "comms" },
  "7786": { icon: Wifi, tone: "comms" },
  comunicacao: { icon: Wifi, tone: "comms" },
};

const KEYWORD_ICONS: [RegExp, IconComp, CatTone?][] = [
  [/energia eletrica|eletricidade|lampada/, Zap, "housing"],
  [/agua e esgoto|taxa de agua/, Droplets, "housing"],
  [/gas de botijao|gas encanado|carvao|glp|combustiveis \(domesticos\)/, Flame, "housing"],
  [/aluguel|condominio|mudanca/, KeyRound, "housing"],
  [/tinta|cimento|tijolo|reparo|mao de obra|pedreiro/, Hammer, "housing"],
  [/sabao|detergente|agua sanitaria|amaciante|desinfetante|limpeza/, SprayCan, "housing"],
  [/tomate|cebola|batata|cenoura|inhame|mandioca|abobrinha|pepino|pimentao|beterraba|chuchu|legume|tuberculo|raiz/, Carrot, "food"],
  [/alface|couve|hortalica|verdura|cheiro|coentro|repolho|brocolis|espinafre/, LeafyGreen, "food"],
  [/laranja|limao|tangerina|maracuja|lima/, Citrus, "food"],
  [/banana|maca|mamao|manga|melancia|uva|abacaxi|morango|abacate|pera|melao|fruta|coco/, Apple, "food"],
  [/feijao|lentilha|grao|leguminosa|oleaginosa|amendoim/, Bean, "food"],
  [/arroz|farinha|macarrao|massa|fuba|trigo|aveia|flocao|milho|cereal|fecula/, Wheat, "food"],
  [/pao|biscoito|bolo|panificado|salgado|torrada|rosca/, Croissant, "food"],
  [/sorvete|picole/, IceCreamCone, "food"],
  [/acucar|chocolate|doce|bala|achocolatado|mel|geleia|leite condensado/, Candy, "food"],
  [/frango|galinha|ave|peru|chester/, Drumstick, "food"],
  [/ovo/, Egg, "food"],
  [/peixe|pescado|camarao|sardinha|atum|bacalhau|tilapia|salmao|merluza/, Fish, "food"],
  [/carne|alcatra|patinho|acem|costela|picanha|contrafile|file|musculo|lagarto|cupim|bovin|suin|porco|linguica|salsicha|presunto|mortadela|bacon|charque/, Beef, "food"],
  [/leite|queijo|iogurte|manteiga|requeijao|creme de leite|laticinio/, Milk, "food"],
  [/cafe|cha|mate|infus/, Coffee, "food"],
  [/cerveja|chopp/, Beer, "food"],
  [/vinho|espumante/, Wine, "food"],
  [/refrigerante|suco|agua mineral|energetico|bebida/, CupSoda, "food"],
  [/refeicao|lanche|restaurante|fora do domicilio|cafe da manha|almoco|jantar/, UtensilsCrossed, "food"],
  [/oleo|azeite|gordura|margarina|sal|condimento|tempero|molho|enlatado|conserva|maionese|caldo/, Soup, "food"],
  [/geladeira|refrigerador|freezer|fogao|micro-ondas|ar-condicionado|ventilador|eletrodomestico/, Refrigerator, "homegoods"],
  [/maquina de lavar|lavadora|tanquinho/, WashingMachine, "homegoods"],
  [/televisor|\btv\b|som|audio/, Tv, "homegoods"],
  [/computador|notebook|informatica|impressora|tablet/, Laptop, "homegoods"],
  [/sofa|mesa|cadeira|armario|estante|mobiliario|movel/, Sofa, "homegoods"],
  [/colchao|cama|lencol|travesseiro|toalha|banho/, Bed, "homegoods"],
  [/conserto|manutencao|oficina|mecanico|peca|pneu|oleo lubrificante/, Wrench, "homegoods"],
  [/sapato|tenis|sandalia|chinelo|bota|calcado|bolsa|mochila/, Footprints, "apparel"],
  [/relogio/, Watch, "apparel"],
  [/joia|bijuteria|alianca|anel|brinco/, Gem, "apparel"],
  [/infantil|bebe|fralda/, Baby, "apparel"],
  [/roupa|camisa|calca|vestido|blusa|short|bermuda|cueca|calcinha|meia|tecido|vestuario|armarinho/, Shirt, "apparel"],
  [/passagem aerea|aviao|voo/, Plane, "transport"],
  [/onibus|transporte publico|integracao/, Bus, "transport"],
  [/metro|trem/, TrainFront, "transport"],
  [/bicicleta/, Bike, "transport"],
  [/gasolina|etanol|diesel|gnv|combustiveis \(veiculos\)/, Fuel, "transport"],
  [/automovel|carro|moto|veiculo|taxi|aplicativo|estacionamento|pedagio|licenciamento|emplacamento|seguro/, Car, "transport"],
  [/remedio|medicamento|farmaceutico|antibiotico|analgesico|vitamina|anti-inflamatorio|antigripal/, Pill, "health"],
  [/oculos|lente|otico/, Glasses, "health"],
  [/medico|dentista|consulta|fisioterapia|psicologo|fonoaudiologo/, Stethoscope, "health"],
  [/hospital|exame|laboratorio|internacao|cirurgia/, Hospital, "health"],
  [/plano de saude|saude/, HeartPulse, "health"],
  [/perfume|shampoo|xampu|sabonete|creme dental|desodorante|higiene|cosmetico|maquiagem|protetor solar|absorvente/, Sparkles, "health"],
  [/cabeleireiro|barbeiro|manicure|depilacao|servicos pessoais|costureira|lavanderia|empregado domestico/, Scissors, "personal"],
  [/animal|racao|veterinario|pet/, PawPrint, "personal"],
  [/hotel|motel|excursao|viagem|pacote turistico/, Luggage, "personal"],
  [/academia|esporte|futebol/, Dumbbell, "personal"],
  [/streaming|musica|show/, Music, "personal"],
  [/cinema|teatro|clube|ingresso|jogo|loteria|recreacao|brinquedo/, Ticket, "personal"],
  [/curso|ensino|escola|faculdade|pos-graduacao|creche|pre-escola|educacao/, GraduationCap, "education"],
  [/livro|jornal|revista|leitura/, BookOpen, "education"],
  [/caderno|caneta|lapis|papelaria/, Pencil, "education"],
  [/internet|banda larga|combo|comunicacao/, Wifi, "comms"],
  [/celular|smartphone|aparelho telefonico|plano de telefonia/, Smartphone, "comms"],
  [/telefone fixo|correio/, Phone, "comms"],
  [/tarifa|banco|cartorio|despachante|imposto|taxa/, Receipt, "personal"],
];

function resolveItemIcon(
  name: string,
  groupHint?: string | null,
): { Icon: IconComp; tone: CatTone } {
  const norm = normalizeSearch(name);
  const hintNorm = groupHint ? normalizeSearch(groupHint) : "";
  const sectorFallback =
    (groupHint && SECTOR_DEFAULTS[groupHint]) ||
    (hintNorm && SECTOR_DEFAULTS[hintNorm]) ||
    SECTOR_DEFAULTS[norm] || { icon: ShoppingBasket, tone: "default" as CatTone };

  if (SECTOR_DEFAULTS[norm]) {
    return {
      Icon: SECTOR_DEFAULTS[norm].icon,
      tone: SECTOR_DEFAULTS[norm].tone,
    };
  }

  for (const [pattern, Icon, tone] of KEYWORD_ICONS) {
    if (pattern.test(norm)) {
      return {
        Icon,
        tone: sectorFallback.tone !== "default" ? sectorFallback.tone : (tone ?? "default"),
      };
    }
  }

  return { Icon: sectorFallback.icon, tone: sectorFallback.tone };
}

export function InflacaoItemIcon({
  name,
  groupHint,
  size = "md",
}: {
  name: string;
  groupHint?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const { Icon, tone } = resolveItemIcon(name, groupHint);
  return (
    <span
      className={`infl-item-icon is-${size} tone-${tone}`}
      aria-hidden="true"
    >
      <Icon aria-hidden={true} />
    </span>
  );
}

export const INFLACAO_DOCS = {
  resumo:
    "O IPCA (IBGE) mede a variação mensal de preços para famílias com rendimento de 1 a 40 salários mínimos em 16 áreas urbanas do país. Teresina não integra a amostra do IPCA nem do INPC. Por isso exibimos o índice nacional (Brasil) lado a lado com as três capitais do Nordeste mais próximas no levantamento oficial: Fortaleza, São Luís e Recife. A divulgação é estritamente mensal.",
  bcb:
    "Séries mensais oficiais obtidas no Sistema Gerenciador de Séries Temporais (SGS) do Banco Central do Brasil: IPCA (433), INPC (188), IGP-M (189) e IPCA de preços administrados (4449). O painel utiliza a última competência comum disponível e calcula o acumulado de 12 meses encadeando as 12 taxas mensais publicadas.",
  serie:
    "Evolução mensal, acumulada no ano ou em 12 meses a partir das tabelas SIDRA 7060 (base POF 2017–2018, de 2020 em diante) e SIDRA 1419 (base POF 2008–2009, 2012–2019). Na visão de série longa, comparamos IPCA, INPC e IGP-M mês a mês. Lacunas (null) interrompem o traço sem interpolar valores fictícios.",
  explorer:
    "Árvore oficial de itens do IPCA Brasil (Índice Geral → 9 Grupos, exibidos como Setores → Subgrupos → Itens → Subitens). Os percentuais desta seção refletem o Brasil (não Teresina). O peso mensal (%) parte da POF 2017–2018 (SIDRA 7060, 2020+) e é recalculado todo mês pelo IBGE conforme a variação relativa dos preços. A série detalhada exibida no Explorer cobre de 2020 em diante.",
  dieese:
    "Pesquisa Nacional da Cesta Básica de Alimentos (DIEESE) em Teresina: valor mensal da cesta, comprometimento sobre o salário mínimo líquido e horas de trabalho necessárias. Só é exibida quando os dados oficiais estiverem sincronizados.",
  sinapi:
    "Custo médio estadual da construção civil no Piauí (R$/m²) apurado pelo SINAPI (IBGE/Caixa), nas modalidades com e sem desoneração da folha de pagamento, acompanhado da variação mensal.",
  cepro:
    "Índice de Preços ao Consumidor (IPC) apurado pela Fundação CEPRO-PI em Teresina. Quando a publicação oficial não possui extração automatizada disponível, exibimos o motivo exato sem estimativas.",
  anp:
    "Levantamento de preços de combustíveis da ANP em Teresina. Diferente do IPCA (mensal), a pesquisa da ANP tem periodicidade semanal — o detalhamento completo por posto e bairro fica disponível no módulo Gasolina.",
} as const;

export type InflacaoDocKey = keyof typeof INFLACAO_DOCS;

function toExportRows(rows: CsvRow[]): Row[] {
  return rows.map((row) => {
    const clean: Row = {};
    for (const [k, v] of Object.entries(row)) {
      clean[k] = v === undefined ? null : v;
    }
    return clean;
  });
}

export function InflacaoPanel({
  title,
  subtitle,
  source,
  docKey,
  rows = [],
  headerRight,
  children,
}: {
  title: string;
  subtitle?: string;
  source: string;
  docKey: InflacaoDocKey;
  rows?: CsvRow[];
  headerRight?: ReactNode;
  children: ReactNode;
}) {
  const [explain, setExplain] = useState(false);
  const [status, setStatus] = useState("");
  const [sheetEl, setSheetEl] = useState<HTMLDivElement | null>(null);

  const exportRows = toExportRows(rows);
  const filename =
    "teresina-inflacao-" +
    docKey +
    "-" +
    title
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  return (
    <section className="infl-panel">
      <div ref={setSheetEl} className="sheet">
        <div className="infl-panel-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p className="infl-panel-sub">{subtitle}</p>}
          </div>
          {headerRight && (
            <div className="infl-panel-right" data-skip>
              {headerRight}
            </div>
          )}
        </div>
        {children}
        <div className="credit">Teresinapédia · {source}</div>
      </div>
      <div className="tools">
        <button type="button" onClick={() => setExplain(true)}>
          <CircleHelp />
          Como essa métrica é feita?
        </button>
        <div className="flex gap-4">
          <button
            type="button"
            className="tools-primary"
            onClick={async () => {
              if (!sheetEl) return;
              setStatus("Gerando…");
              try {
                await image(sheetEl, filename);
                setStatus("");
              } catch {
                setStatus("Erro ao gerar PNG");
                setTimeout(() => setStatus(""), 2500);
              }
            }}
          >
            {status || (
              <>
                <ImageDown />
                Baixar imagem
              </>
            )}
          </button>
          {exportRows.length > 0 && (
            <button
              type="button"
              onClick={() => download(exportRows, filename)}
            >
              <Download />
              CSV
            </button>
          )}
        </div>
      </div>
      {explain && (
        <Modal title={title} close={() => setExplain(false)}>
          <p>{INFLACAO_DOCS[docKey]}</p>
          <small>{source}</small>
        </Modal>
      )}
    </section>
  );
}

function pickTickIndices(count: number, maxTicks = 7): Set<number> {
  const chosen = new Set<number>();
  if (count <= 0) return chosen;
  if (count === 1) {
    chosen.add(0);
    return chosen;
  }
  const last = count - 1;
  chosen.add(0);
  chosen.add(last);
  if (count <= maxTicks) {
    for (let i = 1; i < last; i += 1) chosen.add(i);
    return chosen;
  }
  const step = Math.ceil(last / Math.max(1, maxTicks - 1));
  for (let i = step; i < last; i += step) {
    if (last - i >= Math.floor(step * 0.55)) {
      chosen.add(i);
    }
  }
  return chosen;
}

export type LineSeries = {
  id: string;
  label: string;
  color: string;
  dashed?: boolean;
  values: (number | null)[];
};

export function InflacaoTimeSeriesChart({
  meses,
  series,
  ariaLabel,
  signed = true,
  decimals = 2,
  unit = "%",
  emptyMessage = "Sem observações disponíveis neste recorte.",
}: {
  meses: string[];
  series: LineSeries[];
  ariaLabel: string;
  signed?: boolean;
  decimals?: number;
  unit?: "%" | "R$";
  emptyMessage?: string;
}) {
  const shadeId = useId();
  const [hovered, setHovered] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);

  const validValues: number[] = [];
  for (const s of series) {
    for (const v of s.values) {
      if (isFiniteNumber(v)) validValues.push(v);
    }
  }

  if (!meses.length || !validValues.length) {
    return <p className="infl-muted-note">{emptyMessage}</p>;
  }

  const rawMin = Math.min(...validValues);
  const rawMax = Math.max(...validValues);
  const pad = Math.max(
    unit === "R$" ? 15 : 0.25,
    (rawMax - rawMin) * 0.14,
  );
  const min = rawMin < 0 ? rawMin - pad : Math.min(0, rawMin - pad);
  const max = rawMax + pad;
  const effectiveMin = unit === "R$" ? Math.max(0, rawMin - pad) : min;
  const span = Math.max(0.05, max - effectiveMin);

  const count = meses.length;
  const densityClass = count > 48 ? " dense" : count > 18 ? " compact" : "";
  const x = (i: number) => (count <= 1 ? 50 : (i * 100) / (count - 1));
  const y = (v: number) => ((max - v) * 100) / span;

  const ticks = pickTickIndices(count, count > 36 ? 6 : 7);
  const hitStep = count > 120 ? Math.ceil(count / 90) : 1;
  const showZeroLine = unit === "%" && effectiveMin < 0 && max > 0;
  const zeroTop = y(0);

  // Último índice com pelo menos um valor válido
  let defaultIdx = count - 1;
  for (let i = count - 1; i >= 0; i -= 1) {
    if (series.some((s) => isFiniteNumber(s.values[i]))) {
      defaultIdx = i;
      break;
    }
  }

  const activeIdx =
    hovered !== null && hovered < count
      ? hovered
      : pinned !== null && pinned < count
        ? pinned
        : defaultIdx;

  const formatVal = (v: number | null) =>
    unit === "R$"
      ? formatReais(v)
      : formatPct(v, { signed, decimals });

  const primary = series[0];

  return (
    <div className="infl-chart-block">
      <div className="chart-legend">
        {series.map((s) => (
          <span className="chart-legend-item" key={s.id}>
            <span
              className={`infl-swatch${s.dashed ? " is-dashed" : ""}`}
              style={
                s.dashed
                  ? { borderTopColor: s.color }
                  : { backgroundColor: s.color }
              }
              aria-hidden="true"
            />
            {s.label}
          </span>
        ))}
      </div>

      <div className="chart-readout" data-skip aria-live="polite">
        <strong>{formatMonthShort(meses[activeIdx])}</strong>
        {series.map((s) => {
          const v = s.values[activeIdx] ?? null;
          return (
            <span key={s.id} className="infl-readout-pair">
              <i
                className="infl-readout-dot"
                style={{ backgroundColor: s.color }}
                aria-hidden="true"
              />
              {s.label}: <strong>{formatVal(v)}</strong>
            </span>
          );
        })}
      </div>

      <div
        className={`plot plot-area-wrap infl-line-wrap${densityClass}`}
        role="img"
        aria-label={ariaLabel}
      >
        {[0, 1, 2, 3, 4].map((tick) => {
          const val = max - (tick * span) / 4;
          return (
            <div
              className="gridline"
              key={tick}
              style={{ top: `${tick * 25}%` }}
            >
              <span>
                {unit === "R$"
                  ? formatNumberBR(val, 0)
                  : `${formatNumberBR(val, 1)}%`}
              </span>
            </div>
          );
        })}

        {showZeroLine && (
          <div
            className="infl-zero-line"
            style={{ top: `${zeroTop}%` }}
            aria-hidden="true"
          >
            <span>0%</span>
          </div>
        )}

        <div
          className="plot-crosshair"
          style={{ left: `${x(activeIdx)}%` }}
          aria-hidden="true"
        />

        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={shadeId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={primary?.color ?? "#3b82f6"}
                stopOpacity="0.22"
              />
              <stop
                offset="100%"
                stopColor={primary?.color ?? "#3b82f6"}
                stopOpacity="0.01"
              />
            </linearGradient>
          </defs>

          {primary &&
            primary.values.map((v, i) => {
              const prior = primary.values[i - 1];
              if (!isFiniteNumber(v) || !isFiniteNumber(prior)) return null;
              const baseY = showZeroLine ? zeroTop : 100;
              const d = `M${x(i - 1)} ${y(prior)} L${x(i)} ${y(v)} L${x(i)} ${baseY} L${x(i - 1)} ${baseY} Z`;
              return <path key={`area-${i}`} d={d} fill={`url(#${shadeId})`} />;
            })}

          {series.map((s) =>
            s.values.map((v, i) => {
              const prior = s.values[i - 1];
              if (!isFiniteNumber(v) || !isFiniteNumber(prior)) return null;
              const d = `M${x(i - 1)} ${y(prior)} L${x(i)} ${y(v)}`;
              return (
                <path
                  key={`${s.id}-${i}`}
                  d={d}
                  stroke={s.color}
                  strokeDasharray={s.dashed ? "5 4" : undefined}
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={s.dashed ? "2" : "2.4"}
                  fill="none"
                />
              );
            }),
          )}
        </svg>

        {meses.map((mes, i) => {
          const showLabel = ticks.has(i);
          if (
            hitStep > 1 &&
            i !== 0 &&
            i !== count - 1 &&
            !showLabel &&
            i % hitStep !== 0 &&
            i !== activeIdx
          ) {
            return null;
          }
          const pVal = primary?.values[i] ?? null;
          const compVal = series[1]?.values[i] ?? null;
          const summaryMsg = `${formatMonthShort(mes)} · ${series
            .map((s) => `${s.label} ${formatVal(s.values[i] ?? null)}`)
            .join(" · ")}`;
          return (
            <button
              key={mes}
              type="button"
              className={`plot-point-btn${i === 0 ? " is-first" : i === count - 1 ? " is-last" : ""}`}
              aria-label={summaryMsg}
              aria-pressed={i === activeIdx}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(i)}
              onBlur={() => setHovered(null)}
              onClick={() => setPinned((prev) => (prev === i ? null : i))}
              style={{ left: `${x(i)}%` }}
            >
              {isFiniteNumber(compVal) && series[1] && (
                <b
                  className="plot-dot-comp"
                  style={{
                    top: `${y(compVal)}%`,
                    backgroundColor: series[1].color,
                  }}
                  aria-hidden="true"
                />
              )}
              {isFiniteNumber(pVal) && (
                <i
                  className="plot-dot"
                  style={{
                    top: `${y(pVal)}%`,
                    borderColor: primary?.color ?? "var(--chart-primary)",
                  }}
                />
              )}
              {showLabel && (
                <span className="plot-xlabel">{formatMonthShort(mes)}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SectorGrid({
  grupos,
  metrica,
  activeCodigo,
  onSelect,
}: {
  grupos: GrupoResumo[];
  metrica: MetricaKey;
  activeCodigo: string;
  onSelect: (codigo: string) => void;
}) {
  if (!grupos.length) return null;
  const maxPeso = Math.max(
    1,
    ...grupos.map((g) => (isFiniteNumber(g.pesoAtual) ? g.pesoAtual : 0)),
  );

  return (
    <div className="infl-sector-grid" role="group" aria-label="9 setores do IPCA">
      {grupos.map((g) => {
        const latest = getLatestValid(g[metrica]);
        const val = latest?.value ?? null;
        const active = activeCodigo === g.codigo;
        const toneClass =
          val === null
            ? ""
            : val > 0.005
              ? " is-up"
              : val < -0.005
                ? " is-down"
                : "";
        return (
          <button
            key={g.codigo}
            type="button"
            className="infl-sector-btn"
            aria-pressed={active}
            onClick={() => onSelect(g.codigo)}
          >
            <div className="infl-sector-top">
              <span className="infl-sector-title">
                <InflacaoItemIcon name={g.nome} groupHint={g.codigo} size="sm" />
                <span className="infl-sector-name">{g.nome}</span>
              </span>
              <strong className={`infl-var${toneClass}`}>
                {formatPct(val)}
              </strong>
            </div>
            <div className="infl-sector-meta">
              <span>Peso {formatPeso(g.pesoAtual)}</span>
              <span className="infl-weight-track" aria-hidden="true">
                <span
                  className="infl-weight-fill"
                  style={{
                    width: `${isFiniteNumber(g.pesoAtual) ? Math.max(4, (g.pesoAtual / maxPeso) * 100) : 0}%`,
                  }}
                />
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function SubitemHistoryChart({
  ano,
  base,
  meses,
  serie,
  metrica,
  itemName,
}: {
  ano: number;
  base: string;
  meses: string[];
  serie: SubitemSerie;
  metrica: MetricaKey;
  itemName: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const values = serie[metrica] ?? [];
  const validValues = values.filter(isFiniteNumber);

  if (!meses.length || !validValues.length) {
    return (
      <p className="infl-muted-note">
        Sem registros numéricos para <strong>{itemName}</strong> em {ano} (
        {base}).
      </p>
    );
  }

  if (metrica !== "m") {
    const latestPeso = getLatestValid(serie.p);
    return (
      <div>
        <InflacaoTimeSeriesChart
          meses={meses}
          series={[
            {
              id: `${itemName}-${metrica}`,
              label: `${itemName} · ${METRICA_LABELS[metrica]}`,
              color: "#3b82f6",
              values,
            },
          ]}
          ariaLabel={`Histórico de ${itemName} (${METRICA_LABELS[metrica]}) em ${ano}`}
        />
        <div className="infl-subitem-foot">
          <span>Base: {base}</span>
          <span>
            Peso mais recente em {ano}:{" "}
            <strong>{formatPeso(latestPeso?.value ?? null)}</strong>
          </span>
        </div>
      </div>
    );
  }

  const maxAbs = Math.max(
    0.5,
    ...validValues.map((v) => Math.abs(v)),
  );
  const scaleMax = Math.ceil(maxAbs * 2) / 2;

  let defaultIdx = meses.length - 1;
  for (let i = meses.length - 1; i >= 0; i -= 1) {
    if (isFiniteNumber(values[i])) {
      defaultIdx = i;
      break;
    }
  }
  const activeIdx = hovered !== null ? hovered : defaultIdx;
  const activeVal = values[activeIdx] ?? null;
  const activeAno = serie.ano[activeIdx] ?? null;
  const active12m = serie.a12[activeIdx] ?? null;
  const activePeso = serie.p[activeIdx] ?? null;

  return (
    <div>
      <div className="chart-readout" data-skip aria-live="polite">
        <strong>{formatMonthShort(meses[activeIdx])}</strong>
        <span>
          Mês: <strong>{formatPct(activeVal)}</strong>
        </span>
        <span>
          No ano: <strong>{formatPct(activeAno)}</strong>
        </span>
        <span>
          12m: <strong>{formatPct(active12m)}</strong>
        </span>
        <span>
          Peso: <strong>{formatPeso(activePeso)}</strong>
        </span>
      </div>

      <div
        className="infl-div-chart"
        role="img"
        aria-label={`Variação mensal de ${itemName} em ${ano}`}
      >
        <div className="infl-div-axis">
          <span>+{formatNumberBR(scaleMax, 1)}%</span>
          <span>0%</span>
          <span>−{formatNumberBR(scaleMax, 1)}%</span>
        </div>
        <div
          className="infl-div-bars"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, meses.length)}, minmax(0, 1fr))`,
          }}
        >
          <div className="infl-div-zero" aria-hidden="true" />
          {meses.map((mes, idx) => {
            const v = values[idx] ?? null;
            const heightPct = isFiniteNumber(v)
              ? Math.min(48, Math.max(3, (Math.abs(v) / scaleMax) * 48))
              : 0;
            const dir = !isFiniteNumber(v)
              ? "missing"
              : v > 0.005
                ? "up"
                : v < -0.005
                  ? "down"
                  : "flat";
            return (
              <button
                key={mes}
                type="button"
                className="infl-div-col"
                aria-pressed={idx === activeIdx}
                aria-label={`${formatMonthShort(mes)}: ${formatPct(v)} no mês, peso ${formatPeso(serie.p[idx] ?? null)}`}
                onMouseEnter={() => setHovered(idx)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(idx)}
                onBlur={() => setHovered(null)}
                onClick={() => setHovered(idx)}
              >
                <span className="infl-div-slot" aria-hidden="true">
                  {dir === "up" && (
                    <span
                      className="infl-div-bar is-up"
                      style={{ bottom: "50%", height: `${heightPct}%` }}
                    />
                  )}
                  {dir === "down" && (
                    <span
                      className="infl-div-bar is-down"
                      style={{ top: "50%", height: `${heightPct}%` }}
                    />
                  )}
                  {dir === "flat" && (
                    <span className="infl-div-bar is-flat" />
                  )}
                  {dir === "missing" && (
                    <span className="infl-div-missing" title="Sem dado" />
                  )}
                </span>
                <span className="infl-div-label">
                  {formatMonthShort(mes).slice(0, 3)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="infl-subitem-foot">
        <span>Base: {base}</span>
        <span>Alta em vermelho · Queda em verde · Traço vazio = null</span>
      </div>
    </div>
  );
}

export function LocalSeriesChart({
  points,
  seriesLabel,
  color = "#3b82f6",
  ariaLabel,
  formatMeta,
}: {
  points: { mes: string; valor: number | null; extra?: string }[];
  seriesLabel: string;
  color?: string;
  ariaLabel: string;
  formatMeta?: (idx: number) => string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const meses = points.map((p) => p.mes);
  const values = points.map((p) => p.valor);
  const valid = values.filter(isFiniteNumber);

  if (!points.length || !valid.length) {
    return <p className="infl-muted-note">Sem pontos numéricos nesta série.</p>;
  }

  let defaultIdx = points.length - 1;
  for (let i = points.length - 1; i >= 0; i -= 1) {
    if (isFiniteNumber(values[i])) {
      defaultIdx = i;
      break;
    }
  }
  const activeIdx = hovered !== null ? hovered : defaultIdx;

  const rawMin = Math.min(...valid);
  const rawMax = Math.max(...valid);
  const pad = Math.max(10, (rawMax - rawMin) * 0.14);
  const min = Math.max(0, rawMin - pad);
  const max = rawMax + pad;
  const span = Math.max(1, max - min);
  const count = points.length;
  const ticks = pickTickIndices(count, 5);
  const x = (i: number) => (count <= 1 ? 50 : (i * 100) / (count - 1));
  const y = (v: number) => ((max - v) * 100) / span;

  return (
    <div className="infl-local-chart">
      <div className="chart-readout" data-skip aria-live="polite">
        <strong>{formatMonthShort(meses[activeIdx])}</strong>
        <span>
          {seriesLabel}: <strong>{formatReais(values[activeIdx])}</strong>
        </span>
        {formatMeta && formatMeta(activeIdx) && (
          <span>{formatMeta(activeIdx)}</span>
        )}
      </div>
      <div
        className={`plot plot-area-wrap infl-local-wrap${count > 24 ? " compact" : ""}`}
        role="img"
        aria-label={ariaLabel}
      >
        {[0, 2, 4].map((tick) => {
          const val = max - (tick * span) / 4;
          return (
            <div
              className="gridline"
              key={tick}
              style={{ top: `${tick * 25}%` }}
            >
              <span>R$ {formatNumberBR(val, 0)}</span>
            </div>
          );
        })}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {values.map((v, i) => {
            const prior = values[i - 1];
            if (!isFiniteNumber(v) || !isFiniteNumber(prior)) return null;
            return (
              <path
                key={i}
                d={`M${x(i - 1)} ${y(prior)} L${x(i)} ${y(v)}`}
                stroke={color}
                vectorEffect="non-scaling-stroke"
                strokeWidth="2.2"
                fill="none"
              />
            );
          })}
        </svg>
        {points.map((p, i) => (
          <button
            key={p.mes}
            type="button"
            className={`plot-point-btn${i === 0 ? " is-first" : i === count - 1 ? " is-last" : ""}`}
            aria-label={`${formatMonthShort(p.mes)}: ${formatReais(p.valor)}`}
            aria-pressed={i === activeIdx}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(i)}
            onBlur={() => setHovered(null)}
            onClick={() => setHovered(i)}
            style={{ left: `${x(i)}%` }}
          >
            {isFiniteNumber(p.valor) && (
              <i
                className="plot-dot"
                style={{ top: `${y(p.valor)}%`, borderColor: color }}
              />
            )}
            {ticks.has(i) && (
              <span className="plot-xlabel">{formatMonthShort(p.mes)}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
