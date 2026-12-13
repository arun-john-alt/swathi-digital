"""Reads HF_TOKEN from the project's .env (never printed). Returns request headers for Hugging Face demos."""
from pathlib import Path

ENV = Path(r"C:\Users\aj\Downloads\Clients extractor\.env")


def headers():
    if ENV.exists():
        for line in ENV.read_text(encoding="utf-8", errors="ignore").splitlines():
            k, _, v = line.partition("=")
            if k.strip().upper() in ("HF_TOKEN", "HUGGING_FACE", "HUGGINGFACE_TOKEN") and v.strip().strip('"').strip("'"):
                return {"Authorization": "Bearer " + v.strip().strip('"').strip("'")}
    return {}

