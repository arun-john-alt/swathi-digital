"""Send one picture to the free TRELLIS demo on Hugging Face and save the 3D model (GLB) and preview video it
returns. Talks to the demo's own Gradio API. Usage: image.png out_prefix [seed]"""
import json
import sys
import uuid
from pathlib import Path

import requests

BASE = "https://trellis-community-trellis.hf.space/gradio_api"
img, out = Path(sys.argv[1]), sys.argv[2]
seed = int(sys.argv[3]) if len(sys.argv) > 3 else 7
S = requests.Session()
sys.path.insert(0, str(Path(__file__).parent))
from hftoken import headers
S.headers.update(headers())
print('signed in with a token:', bool(headers()))
sess = uuid.uuid4().hex[:12]


DEPS = {d.get("api_name"): d["id"] for d in S.get(BASE.replace("/gradio_api", "") + "/config", timeout=60).json()["dependencies"]}


def call(api, data, timeout=900):
    """The way the demo's own page calls it: join the queue under one session, then read that session's events."""
    r = S.post(f"{BASE}/queue/join", json={"data": data, "fn_index": DEPS[api], "session_hash": sess, "trigger_id": None, "event_data": None}, timeout=60)
    r.raise_for_status()
    with S.get(f"{BASE}/queue/data", params={"session_hash": sess}, stream=True, timeout=timeout) as st:
        for line in st.iter_lines(decode_unicode=True):
            if not line or not line.startswith("data:"):
                continue
            m = json.loads(line[5:])
            if m.get("msg") == "estimation" and m.get("rank") is not None:
                print(f"  {api}: place {m['rank']} in the queue", flush=True)
            if m.get("msg") not in ("heartbeat", "estimation", "process_starts", "progress"):
                print("   ", json.dumps(m)[:600], flush=True)
            if m.get("msg") == "process_completed":
                if not m.get("success", True):
                    raise RuntimeError(f"{api}: {json.dumps(m.get('output'))[:500]}")
                return m["output"]["data"]
    raise RuntimeError(f"{api}: stream ended without a result")


up = S.post(f"{BASE}/upload", files={"files": (img.name, img.read_bytes(), "image/png")}, timeout=120)
up.raise_for_status()
path = up.json()[0]
fd = {"path": path, "orig_name": img.name, "mime_type": "image/png", "meta": {"_type": "gradio.FileData"}}
print("uploaded")
call("start_session", [])
pre = call("preprocess_image", [fd])[0]
print("preprocessed")
res = call("generate_and_extract_glb", [pre, [], False, seed, 7.5, 12, 3.0, 12, "stochastic", 0.95, 1024])
video, glb = res[1], res[2]


def save(item, name):
    p = item.get("video", item) if isinstance(item, dict) else item
    p = p.get("path") if isinstance(p, dict) else p
    r = S.get(f"{BASE}/file={p}", timeout=300)
    r.raise_for_status()
    Path(name).write_bytes(r.content)
    print(name, len(r.content) // 1024, "KB")


save(glb, out + ".glb")
save(video, out + ".mp4")



