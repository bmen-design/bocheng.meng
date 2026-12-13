#!/usr/bin/env python3
"""Build the static portfolio from its authoring files for GitHub Pages."""
import argparse
from pathlib import Path
import subprocess
import sys
from threading import Thread

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "source"
sys.path.insert(0, str(SOURCE / "site-preview"))
from preview import PortfolioServer, SiteRequest, catalogue, artwork


class BuildRequest(SiteRequest):
    def log_request(self, code="-", size="-"):
        if isinstance(code, int) and code >= 400:
            super().log_request(code, size)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT / "dist")
    parser.add_argument("--base-path", default="/", help="Pages mount; generated links are relative")
    args = parser.parse_args()
    if not args.base_path.startswith("/"):
        parser.error("The base path must start with a slash.")
    with PortfolioServer(("127.0.0.1", 0), BuildRequest) as server:
        server.projects = catalogue()
        server.artwork = {name: source for slug in server.projects for name, source in artwork(slug).items()}
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        base = f"http://127.0.0.1:{server.server_port}"
        try:
            subprocess.run([sys.executable, "-B", SOURCE / "site-preview/check_cases.py", "--preflight", "--base", base], check=True)
            subprocess.run([sys.executable, "-B", ROOT / "scripts/export.py", "--out", args.out], check=True)
        finally:
            server.shutdown()
            worker.join()


if __name__ == "__main__":
    main()
