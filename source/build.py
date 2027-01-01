# -*- coding: utf-8 -*-
"""Build the single-file offline app from modular sources in src/.

Usage:
  python build.py            # rebuild ../index.html
  python build.py --check    # verify ../index.html is up to date
Modules are concatenated in dependency order into one inline <script>, so the
runtime remains a fully offline single HTML file for Web/EXE/APK.
"""
from pathlib import Path
import sys

SYNC_DIR = Path(__file__).resolve().parent
SRC = SYNC_DIR / "src"
OUT = SYNC_DIR / "index.html"
MODULES = ["data.js", "core.js", "speech.js", "ui.js", "ai.js", "decks.js", "exam.js", "ledger.js", "app.js"]

def build() -> str:
    html = (SRC / "index.template.html").read_text(encoding="utf-8")
    css = (SRC / "styles.css").read_text(encoding="utf-8")
    js = "\n\n".join((SRC / "js" / name).read_text(encoding="utf-8") for name in MODULES)
    if "/*__STYLES__*/" not in html or "/*__APP__*/" not in html:
        raise SystemExit("template placeholders missing")
    html = html.replace("/*__STYLES__*/", css, 1).replace("/*__APP__*/", js, 1)
    return html

def main() -> int:
    built = build()
    if "--check" in sys.argv:
        old = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
        if old != built:
            print("index.html is OUT OF DATE; run: python build.py")
            return 1
        print("index.html is up to date")
        return 0
    OUT.write_text(built, encoding="utf-8")
    print("built", OUT, len(built), "chars")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
