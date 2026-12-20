"""Local preview server with caching disabled, so edits show up on every reload.

    python3 tools/devserver.py 8766                  # this Mac only
    python3 tools/devserver.py 8770 --lan            # also reachable from the iPad on the same Wi-Fi
    python3 tools/devserver.py 8771 --lan --https    # https, so the microphone (跟读) works on the iPad

The microphone needs https. --https uses a self-signed certificate made once in .cache/devcert/ (git-ignored), so
Safari warns first: 显示详细信息 → 访问此网站. In this mode sw.js is not served, so no service worker caches the
preview.
"""
import http.server
import pathlib
import socket
import ssl
import subprocess
import sys


PRIVATE = ('.', 'tools', '__pycache__')   # .env (API key), .venv, .cache, .git
HTTPS = '--https' in sys.argv
ROOT = pathlib.Path(__file__).resolve().parent.parent


class NoCache(http.server.SimpleHTTPRequestHandler):
    def send_head(self):
        path = self.path.split('?')[0]
        parts = path.split('/')
        if any(p.startswith(PRIVATE) for p in parts if p) or (HTTPS and path == '/sw.js'):
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def lan_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(('10.255.255.255', 1))   # no packet is sent; this only picks the Wi-Fi address
            return s.getsockname()[0]
    except OSError:
        return '127.0.0.1'


def certificate():
    folder = ROOT / '.cache' / 'devcert'
    cert, key = folder / 'cert.pem', folder / 'key.pem'
    if not cert.exists():
        folder.mkdir(parents=True, exist_ok=True)
        subprocess.run(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '825',
                        '-keyout', str(key), '-out', str(cert), '-subj', '/CN=momo-preview',
                        '-addext', f'subjectAltName=DNS:localhost,IP:127.0.0.1,IP:{lan_ip()}'],
                       check=True, capture_output=True)
    return cert, key


port = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 8765
host = '0.0.0.0' if '--lan' in sys.argv else '127.0.0.1'
server = http.server.ThreadingHTTPServer((host, port), NoCache)
if HTTPS:
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.load_cert_chain(*certificate())
    server.socket = context.wrap_socket(server.socket, server_side=True)
    print(f'https://{lan_ip() if host == "0.0.0.0" else "localhost"}:{port}', flush=True)
server.serve_forever()
