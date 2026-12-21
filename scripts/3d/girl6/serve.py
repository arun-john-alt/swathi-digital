"""The built site for the checks. The plain http.server refuses connections when two browsers load at once."""
import functools
import http.server


class S(http.server.ThreadingHTTPServer):
    request_queue_size = 256


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


S(("127.0.0.1", 4392), functools.partial(Q, directory="C:/Users/aj/Downloads/swathi-digital/out")).serve_forever()
