"""Send one picture to the free Hunyuan3D-2.1 demo on Hugging Face and save the 3D models it returns (the bare
shape, and the shape with its picture on). Talks to the demo's own Gradio API.
Usage: hf_scripts_dir image.png out_prefix [seed] [octree]"""
import json
import sys
import uuid
from pathlib import Path

import requests

sys.path.insert(0, sys.argv[1])
from hftoken import headers

HOST = "https://tencent-hunyuan3d-2-1.hf.space"
img, out = Path(sys.argv[2]), sys.argv[3]
seed = int(sys.argv[4]) if len(sys.argv) > 4 else 1234
octree = int(sys.argv[5]) if len(sys.argv) > 5 else 256
S = requests.Session()
S.headers.update(headers())
sess = uuid.uuid4().hex[:12]
cfg = S.get(HOST + "/config", timeout=60).json()
DEPS = {d.get("api_name"): d["id"] for d in cfg["dependencies"]}
pre = cfg.get("api_prefix", "") or ""


def call(api, data, timeout=1500):
    r = S.post(f"{HOST}{pre}/queue/join", json={"data": data, "fn_index": DEPS[api], "session_hash": sess, "trigger_id": None, "event_data": None}, timeout=60)
    r.raise_for_status()
    with S.get(f"{HOST}{pre}/queue/data", params={"session_hash": sess}, stream=True, timeout=timeout) as st:
        for line in st.iter_lines(decode_unicode=True):
            if not line or not line.startswith("data:"):
                continue
            m = json.loads(line[5:])
            if m.get("msg") == "estimation" and m.get("rank") is not None:
                print(f"  {api}: place {m['rank']} in the queue", flush=True)
            if m.get("msg") not in ("heartbeat", "estimation", "process_starts", "progress", "process_generating"):
                print("   ", json.dumps(m)[:500], flush=True)
            if m.get("msg") == "process_completed":
                if not m.get("success", True):
                    raise RuntimeError(f"{api}: {json.dumps(m.get('output'))[:500]}")
                return m["output"]["data"]
    raise RuntimeError(f"{api}: stream ended without a result")


up = S.post(f"{HOST}{pre}/upload", files={"files": (img.name, img.read_bytes(), "image/png")}, timeout=120)
up.raise_for_status()
path = up.json()[0]
pic = {"path": path, "meta": {"_type": "gradio.FileData"}, "orig_name": img.name, "mime_type": "image/png"}
res = call("generation_all", [None, pic, None, None, None, None, 30, 5.0, seed, octree, True, 8000, False])
for i, name in ((0, "shape"), (1, "textured")):
    f = res[i]
    f = f.get("value", f) if isinstance(f, dict) else f
    if not f:
        print(name, "nothing returned")
        continue
    url = f.get("url") or f"{HOST}{pre}/file={f['path']}"
    ext = Path(f.get("orig_name") or f["path"]).suffix or ".glb"
    b = S.get(url, timeout=300).content
    Path(f"{out}-{name}{ext}").write_bytes(b)
    print("saved", f"{out}-{name}{ext}", len(b) // 1024, "KB")
print("stats", json.dumps(res[3])[:400] if len(res) > 3 else "")
