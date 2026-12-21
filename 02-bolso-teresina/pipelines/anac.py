"""VRA: cada movimento entra pelo horário previsto no aeroporto local."""
import csv
from collections import Counter
from datetime import datetime
from urllib.parse import quote

VRA = "https://sistemas.anac.gov.br/dadosabertos/Voos%20e%20opera%C3%A7%C3%B5es%20a%C3%A9reas/Voo%20Regular%20Ativo%20(VRA)/"
MONTHS = "Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro".split()
START = "2025-11"
END = "2026-10"


def files():
    # O VRA fica no mês de partida. Incluir a véspera da primeira competência.
    for i in range(13):
        year, index = divmod(2025 * 12 + 9 + i, 12)
        month = index + 1
        folder = quote(f"{month:02} - {MONTHS[index]}")
        yield f"{year}-{month:02}", f"{VRA}{year}/{folder}/VRA_{year}{month}.csv"


def movement(row, event):
    scheduled = row[event + " Prevista"]
    if scheduled in ("", "null"):
        return None
    expected = datetime.fromisoformat(scheduled)
    actual = row[event + " Real"]
    status = row["Situação Voo"]
    minutes = None
    if status == "REALIZADO" and actual not in ("", "null"):
        minutes = (datetime.fromisoformat(actual) - expected).total_seconds() / 60
    return dict(sentido=event, empresa=row["ICAO Empresa Aérea"],
                origem=row["ICAO Aeródromo Origem"], destino=row["ICAO Aeródromo Destino"],
                voo=row["Número Voo"], prevista=scheduled, situacao=status, minutos=minutes)


def flights(file):
    data, revisions = [], {}
    missing, counts = Counter(), Counter()
    seen = set()
    for month, url in files():
        with file(url).open(encoding="utf-8-sig") as f:
            revisions[month] = next(f).strip()
            for row in csv.DictReader(f, delimiter=";"):
                if row["Código Tipo Linha"] != "N":
                    continue
                for column, event in (("Origem", "Partida"), ("Destino", "Chegada")):
                    if row["ICAO Aeródromo " + column] != "SBTE":
                        continue
                    item = movement(row, event)
                    if item is None:
                        if month >= START:
                            missing[event] += 1
                        continue
                    period = item["prevista"][:7]
                    if not START <= period <= END:
                        continue
                    key = tuple(item[k] for k in ("sentido", "empresa", "voo", "origem", "destino", "prevista"))
                    if key in seen:
                        raise ValueError(f"Movimento duplicado {key}")
                    seen.add(key)
                    counts[period, event] += 1
                    data.append(item)
    by_month = {m: {e: counts[m, e] for e in ("Partida", "Chegada")}
                for m, _ in files() if m >= START}
    if not all(n for row in by_month.values() for n in row.values()):
        raise ValueError("VRA incompleto")
    info = dict(origem=VRA, periodo=[START, END], revisao=revisions,
                cobertura=dict(previstos=len(data), porMes=by_month, semPrevisaoNosDozeArquivos=dict(missing)),
                metodo="ANAC VRA. Linha N com origem ou destino SBTE, por mês e hora previstos em Teresina (Brasília). Inclui chegadas que partiram no mês anterior. Pontuais até 15 min, atraso longo acima de 30 min. Risco histórico = (atrasos longos + cancelamentos) / (movimentos medidos + cancelamentos).",
                limites="Sem previsão, o registro não entra. Sem hora real, um realizado não entra no risco. Grupos pequenos têm grande variação. Não é uma previsão individual.")
    return sorted(data, key=lambda r: r["prevista"]), info
