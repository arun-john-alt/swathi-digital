"""A tiny client for free Gradio demos on Hugging Face (the way their own pages call them): one session, join the
queue, read the events. No extra packages."""
import json
import uuid
from pathlib import Path

import requests


class Space:
    def __init__(self, host):
        self.root = f"https://{host}"
        self.s = requests.Session()
        from hftoken import headers
        self.s.headers.update(headers())
        self.sess = uuid.uuid4().hex[:12]
        cfg = self.s.get(self.root + "/config", timeout=90).json()
        self.api = self.root + cfg.get("api_prefix", "")
        self.comp = {c["id"]: c for c in cfg["components"]}
        self.deps = {d.get("api_name"): d for d in cfg["dependencies"]}

    def describe(self, name):
        d = self.deps[name]
        return [(self.comp[i]["type"], self.comp[i]["props"].get("label"), self.comp[i]["props"].get("value")) for i in d["inputs"]]

    def upload(self, path, mime="image/png"):
        p = Path(path)
        r = self.s.post(self.api + "/upload", files={"files": (p.name, p.read_bytes(), mime)}, timeout=180)
        r.raise_for_status()
        return {"path": r.json()[0], "orig_name": p.name, "mime_type": mime, "meta": {"_type": "gradio.FileData"}}

    def call(self, name, data, timeout=900):
        r = self.s.post(self.api + "/queue/join", json={"data": data, "fn_index": self.deps[name]["id"], "session_hash": self.sess, "trigger_id": None, "event_data": None}, timeout=90)
        r.raise_for_status()
        with self.s.get(self.api + "/queue/data", params={"session_hash": self.sess}, stream=True, timeout=timeout) as st:
            for line in st.iter_lines(decode_unicode=True):
                if not line or not line.startswith("data:"):
                    continue
                m = json.loads(line[5:])
                if m.get("msg") == "process_completed":
                    if not m.get("success", True):
                        raise RuntimeError(f"{name}: {m.get('title')} {json.dumps(m.get('output'))[:400]}")
                    return m["output"]["data"]
        raise RuntimeError(f"{name}: stream ended without a result")

    def save(self, item, out):
        while isinstance(item, dict) and "path" not in item:
            item = next(v for v in item.values() if isinstance(v, (dict, str)) and v)
        p = item["path"] if isinstance(item, dict) else item
        r = self.s.get(f"{self.api}/file={p}", timeout=300)
        r.raise_for_status()
        Path(out).write_bytes(r.content)
        return len(r.content) // 1024

