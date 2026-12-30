"""Private HTTP door of the studio: POST a photo, get JSON back. One photo at a time.

The model lives in a child process, so its memory (about 1 GB) is given back after each photo.
"""
import subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

un = threading.Lock()

class Porte(BaseHTTPRequestHandler):
    timeout = 30

    def rendre(self, code, corps):
        self.send_response(code); self.send_header('content-type', 'application/json'); self.send_header('content-length', str(len(corps))); self.end_headers(); self.wfile.write(corps)

    def do_GET(self): self.rendre(200, b'{"ok":true}')

    def do_POST(self):
        n = int(self.headers.get('content-length') or 0)
        if not 0 < n <= 6_000_000: return self.rendre(413, b'{}')
        photo = self.rfile.read(n); t = time.time()
        with un:
            try: r = subprocess.run([sys.executable, '/app/detourer.py'], input=photo, capture_output=True, timeout=150)
            except subprocess.TimeoutExpired: print('trop long', flush=True); return self.rendre(504, b'{}')
        print(f'{n} octets, {time.time() - t:.1f} s, code {r.returncode}', r.stderr.decode(errors='replace')[-600:].strip(), flush=True)
        self.rendre(200 if r.returncode == 0 else 500, r.stdout if r.returncode == 0 else b'{}')

    def log_message(self, *a): pass

ThreadingHTTPServer(('0.0.0.0', 8000), Porte).serve_forever()
