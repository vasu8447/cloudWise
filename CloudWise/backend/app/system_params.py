"""Single-file config accessor for CloudWise system parameters and ABES Cloud rate card.

All values are read from backend/app/data/abes_cloud_pricing.json so there is
exactly ONE file to inspect or modify during development or viva evaluation.
"""

from __future__ import annotations

import copy
import json
from datetime import date
from threading import Lock

from app.config import PRICING_FILE_PATH

_lock = Lock()
_default_snapshot: dict | None = None
_active_config: dict | None = None


def _read_disk() -> dict:
    with open(PRICING_FILE_PATH, "r", encoding="utf-8") as fp:
        return json.load(fp)


def _write_disk(data: dict) -> None:
    PRICING_FILE_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(PRICING_FILE_PATH, "w", encoding="utf-8") as fp:
        json.dump(data, fp, indent=2, ensure_ascii=False)
        fp.write("\n")


def init_config() -> dict:
    global _default_snapshot, _active_config
    with _lock:
        loaded = _read_disk()
        _default_snapshot = copy.deepcopy(loaded)
        _active_config = loaded
        return copy.deepcopy(_active_config)


def get_config() -> dict:
    global _active_config
    if _active_config is None:
        return init_config()
    return copy.deepcopy(_active_config)


def is_config_loaded() -> bool:
    return _active_config is not None


def update_config(new_data: dict) -> dict:
    global _active_config
    with _lock:
        merged = copy.deepcopy(new_data)
        merged["last_updated"] = date.today().isoformat()
        _write_disk(merged)
        _active_config = merged
        return copy.deepcopy(_active_config)


def reset_config() -> dict:
    global _active_config
    with _lock:
        if _default_snapshot is None:
            loaded = _read_disk()
            _active_config = loaded
            return copy.deepcopy(loaded)
        restored = copy.deepcopy(_default_snapshot)
        _write_disk(restored)
        _active_config = restored
        return copy.deepcopy(restored)


def get_system_params() -> dict:
    """Return the mandatory Page 1 system parameters."""
    return get_config()["system_parameters"]


def get_rate_card() -> dict:
    """Return the exact ABES Cloud fictional rate card (INR)."""
    return get_config()["rate_card"]
