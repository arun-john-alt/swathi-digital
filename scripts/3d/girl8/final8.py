"""The ten screen sizes, three browsers at a time, on the real chip; then a no-JavaScript / calm look comes with each."""
import os
import subprocess
import sys

W = os.path.dirname(os.path.abspath(__file__)); L = "C:/Users/aj/Downloads/swathi-digital/scripts/3d/s3_look.py"; base = sys.argv[1]; ps = []
for i, g in enumerate(("phone,short,tiny", "bar,mid,narrow,laptop", "land,land2,tab")):
    o = f"{W}/look{i}"; os.makedirs(o, exist_ok=True); ps.append((g, subprocess.Popen([sys.executable, L, base, o, g], env={**os.environ, "GPU": "1"}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)))
for g, p in ps: print(g, "->", p.communicate()[0].strip())
