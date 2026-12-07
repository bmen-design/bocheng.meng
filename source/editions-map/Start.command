#!/bin/zsh
cd -- "${0:A:h}" || exit 1
python3 - <<'PY'
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import urlopen
from pathlib import Path
import webbrowser

port = 4176
url = f'http://127.0.0.1:{port}/'
try:
    server = ThreadingHTTPServer(('127.0.0.1', port), SimpleHTTPRequestHandler)
except OSError:
    try:
        with urlopen(url + 'index.html', timeout=2) as response:
            existing = response.read() == Path('index.html').read_bytes()
    except OSError:
        existing = False
    if existing:
        webbrowser.open(url)
        raise SystemExit
    server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
    url = f'http://127.0.0.1:{server.server_port}/'

print(url, flush=True)
webbrowser.open(url)
with server:
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
PY
