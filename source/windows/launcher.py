# -*- coding: utf-8 -*-
"""背单词小助手离线学习桌面启动器：解包内置网页并在默认浏览器中打开。"""
import os
import sys
import webbrowser
from pathlib import Path


def app_html() -> Path:
    if getattr(sys, "frozen", False):
        return Path(getattr(sys, "_MEIPASS")) / "index.html"
    p = Path(__file__).resolve().parent / "index.html"
    return p if p.exists() else Path(__file__).resolve().parent.parent / "index.html"


def main() -> None:
    src = app_html()
    # 沿用旧解包目录名，保证老用户的 localStorage 学习记录不丢失。
    base = Path(os.environ.get("LOCALAPPDATA") or str(Path.home())) / "KaoyanVocabApp"
    base.mkdir(parents=True, exist_ok=True)
    target = base / "index.html"
    try:
        if not target.exists() or target.read_bytes() != src.read_bytes():
            target.write_bytes(src.read_bytes())
    except OSError:
        target = src
    webbrowser.open(target.as_uri())


if __name__ == "__main__":
    main()
