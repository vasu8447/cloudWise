"""Environment & deployment settings for CloudWise API."""

from __future__ import annotations

import os
import subprocess
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
PRICING_FILE_PATH = Path(
    os.getenv("PRICING_FILE_PATH", str(DATA_DIR / "abes_cloud_pricing.json"))
)

APP_NAME = os.getenv("APP_NAME", "CloudWise API")
APP_VERSION = "2.0.0"
APP_ENV = os.getenv("APP_ENV", "development")

# Mandatory hackathon /health fields (configure via environment variables!)
ROLL_NO = os.getenv("ROLL_NO", "YOUR_ROLL_NO")
PROBLEM_NUMBER = int(os.getenv("PROBLEM_NUMBER", "2"))


def _detect_git_commit() -> str:
    for env_key in ("GIT_COMMIT", "RENDER_GIT_COMMIT", "VERCEL_GIT_COMMIT_SHA", "GITHUB_SHA"):
        val = os.getenv(env_key)
        if val:
            return val.strip()[:7]
    try:
        out = subprocess.check_output(
            ["git", "rev-parse", "--short", "HEAD"],
            stderr=subprocess.DEVNULL,
            text=True,
            timeout=2,
        )
        return out.strip() or "local"
    except Exception:
        return "local"


GIT_COMMIT = _detect_git_commit()

# Stateless cloud database URL (Neon / Supabase Postgres in production; SQLite fallback locally)
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
SQLITE_FALLBACK_PATH = Path(
    os.getenv("SQLITE_FALLBACK_PATH", str(DATA_DIR / "scenarios_local.db"))
)

# Optional card-free AI helper (Hugging Face Inference API token — never required)
HF_API_TOKEN = os.getenv("HF_API_TOKEN", "").strip()
HF_MODEL_ID = os.getenv("HF_MODEL_ID", "HuggingFaceH4/zephyr-7b-beta").strip()

_raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000",
)
CORS_ORIGINS = [origin.strip() for origin in _raw_origins.split(",") if origin.strip()]
