"""Utilitários compartilhados para os pipelines de dados reais da Teresinapédia."""
from __future__ import annotations

import json
import os
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "public" / "data"
CACHE_DIR = ROOT_DIR / "pipelines" / ".cache"
MANIFEST_PATH = DATA_DIR / "manifest.json"

TERESINA_IBGE = "2211001"
TERESINA_LAT = -5.0892
TERESINA_LON = -42.8019

DATA_DIR.mkdir(parents=True, exist_ok=True)
CACHE_DIR.mkdir(parents=True, exist_ok=True)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def fetch_url(
    url: str,
    timeout: int = 30,
    retries: int = 3,
    headers: dict[str, str] | None = None,
) -> bytes:
    """Baixa conteúdo de uma URL oficial com retry e User-Agent explícito."""
    req_headers = {
        "User-Agent": "Teresinapedia/0.1 (Projeto Civico de Dados Publicos de Teresina-PI)",
        "Accept": "application/json, text/csv, */*",
    }
    if headers:
        req_headers.update(headers)

    ctx = ssl.create_default_context()
    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        try:
            req = urllib.request.Request(url, headers=req_headers)
            with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
                return resp.read()
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_err = exc
            if attempt < retries:
                time.sleep(1.2 * attempt)
    raise RuntimeError(f"Falha ao baixar {url}: {last_err}")


def fetch_json(url: str, timeout: int = 30, retries: int = 3) -> Any:
    raw = fetch_url(url, timeout=timeout, retries=retries)
    return json.loads(raw.decode("utf-8"))


def save_json(path: Path, payload: Any, compact: bool = False) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        if compact:
            json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
        else:
            json.dump(payload, f, ensure_ascii=False, indent=2)


def load_manifest() -> dict[str, Any]:
    if MANIFEST_PATH.exists():
        try:
            return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {
        "project": "Teresinapédia (THE em Dados)",
        "municipality": "Teresina - PI",
        "ibge_code": TERESINA_IBGE,
        "updated_at": utc_now_iso(),
        "datasets": {},
    }


def update_manifest(dataset_key: str, entry: dict[str, Any]) -> dict[str, Any]:
    manifest = load_manifest()
    manifest["updated_at"] = utc_now_iso()
    manifest.setdefault("datasets", {})[dataset_key] = {
        **entry,
        "updated_at": utc_now_iso(),
    }
    save_json(MANIFEST_PATH, manifest)
    return manifest
