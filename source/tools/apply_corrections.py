# -*- coding: utf-8 -*-
"""Apply word corrections to source/index.html (const DATA).

corrections.json 示例：
[
  {"k": "battery", "set": {"m2": "n. 电池；一组，一套（a battery of 一组…）"}},
  {"k": "wound",   "set": {"ex": "...", "exm": "...", "exs": "来源"}}
]
用法：
  python tools/apply_corrections.py corrections.json          # 预览
  python tools/apply_corrections.py corrections.json --apply  # 写入（自动备份 index.html.bak）
"""
import json, re, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HTML = ROOT / "index.html"
DATA_RE = re.compile(r"(const DATA = )(\[.*?\])(;)", re.S)
ALLOWED = {"m", "m2", "p", "ex", "exm", "exs", "alt", "root", "mn"}


def main():
    if len(sys.argv) < 2:
        print("usage: python apply_corrections.py corrections.json [--apply]")
        sys.exit(1)
    corr = json.load(open(sys.argv[1], encoding="utf-8"))
    if isinstance(corr, dict):
        corr = corr.get("corrections", [])
    html = HTML.read_text(encoding="utf-8")
    m = DATA_RE.search(html)
    assert m, "const DATA not found in source/index.html"
    data = json.loads(m.group(2))
    idx = {d["k"].lower(): d for d in data if d.get("t") == "w"}
    changed = 0
    log = []
    for c in corr:
        k = str(c.get("k", "")).strip()
        d = idx.get(k.lower())
        if not d:
            log.append(f"skip {k}: not found")
            continue
        for f, v in (c.get("set") or {}).items():
            if f in ALLOWED and d.get(f) != v:
                log.append(f"{k}.{f}: {d.get(f)!r} -> {v!r}")
                d[f] = v
                changed += 1
    for line in log:
        print(line)
    print("changed fields:", changed)
    if "--apply" in sys.argv and changed:
        shutil.copy2(HTML, HTML.with_suffix(".html.bak"))
        out = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        HTML.write_text(html[:m.start(2)] + out + html[m.end(2):], encoding="utf-8")
        print("written", HTML)


if __name__ == "__main__":
    main()
