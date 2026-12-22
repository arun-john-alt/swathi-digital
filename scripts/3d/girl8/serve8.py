"""The built site for the checks, zipped on the way out as GitHub Pages does, so download times are true."""
import functools
import gzip
import http.server
import os

ROOT = "C:/Users/aj/Downloads/swathi-digital/out"; KEPT = {}


class S(http.server.ThreadingHTTPServer):
    request_queue_size = 256


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

    def do_GET(self):
        p = self.translate_path(self.path)
        if os.path.isdir(p): p = os.path.join(p, "index.html")
        if not os.path.isfile(p) or not p.endswith((".glb", ".js", ".css", ".html", ".svg", ".txt", ".json")): return super().do_GET()
        k = (p, os.path.getmtime(p))
        if k not in KEPT: KEPT[k] = gzip.compress(open(p, "rb").read(), 6)
        self.send_response(200); self.send_header("Content-Type", self.guess_type(p)); self.send_header("Content-Encoding", "gzip"); self.send_header("Content-Length", str(len(KEPT[k]))); self.end_headers(); self.wfile.write(KEPT[k])


Q.extensions_map = {**Q.extensions_map, ".js": "text/javascript", ".glb": "model/gltf-binary"}
S(("127.0.0.1", 4392), functools.partial(Q, directory=ROOT)).serve_forever()
