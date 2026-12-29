#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
同步五科复习网页到 review-hub/courses/（严格隔离原始资料）。
仅使用 Python 3 标准库。
"""

from __future__ import annotations

import datetime as dt
import json
import os
import re
import shutil
import sys
from pathlib import Path

HUB = Path(__file__).resolve().parent
ROOT = HUB.parent
COURSES = HUB / "courses"

FLOAT_START = "<!-- REVIEW_HUB_FLOAT_START -->"
FLOAT_END = "<!-- REVIEW_HUB_FLOAT_END -->"

FLOAT_SNIPPET = f"""{FLOAT_START}
<style id="review-hub-float-style">
  #review-hub-float {{
    position: fixed;
    left: 12px;
    bottom: 76px;
    z-index: 99990;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 3px 4px 3px 10px;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.82);
    color: #f8fafc;
    border: 1px solid rgba(255, 255, 255, 0.18);
    box-shadow: 0 6px 18px rgba(15, 23, 42, 0.22);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    font-family: system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    font-size: 12px;
    line-height: 1.2;
    user-select: none;
    transition: opacity 0.18s ease, transform 0.18s ease;
  }}
  #review-hub-float:hover {{
    background: rgba(15, 23, 42, 0.94);
    transform: translateY(-1px);
  }}
  #review-hub-float a {{
    color: #f8fafc !important;
    text-decoration: none !important;
    font-weight: 600;
    white-space: nowrap;
    padding: 4px 4px 4px 0;
  }}
  #review-hub-float button {{
    appearance: none;
    border: 0;
    background: transparent;
    color: rgba(248, 250, 252, 0.72);
    font-size: 14px;
    line-height: 1;
    width: 22px;
    height: 22px;
    border-radius: 999px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
  }}
  #review-hub-float button:hover {{
    background: rgba(255, 255, 255, 0.16);
    color: #fff;
  }}
  @media print {{
    #review-hub-float {{ display: none !important; }}
  }}
</style>
<div id="review-hub-float" role="navigation" aria-label="返回复习总站">
  <a href="../../index.html">🏠 总站</a>
  <button type="button" id="review-hub-float-close" title="本次浏览隐藏悬浮按钮" aria-label="隐藏悬浮按钮">×</button>
</div>
<script>
  (function () {{
    var el = document.getElementById('review-hub-float');
    var btn = document.getElementById('review-hub-float-close');
    if (!el) return;
    try {{
      if (sessionStorage.getItem('hide_hub_float') === '1') {{
        el.style.display = 'none';
      }}
    }} catch (e) {{}}
    if (btn) {{
      btn.addEventListener('click', function () {{
        el.style.display = 'none';
        try {{ sessionStorage.setItem('hide_hub_float', '1'); }} catch (e) {{}}
      }});
    }}
  }})();
</script>
{FLOAT_END}"""

ALLOWED_EXTS = {
    ".html", ".htm", ".css", ".js", ".mjs", ".json",
    ".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico",
    ".woff", ".woff2", ".ttf",
}
FORBIDDEN_EXTS = {".pdf", ".pptx", ".ppt", ".docx", ".doc", ".zip", ".rar"}


def inject_float(html_text: str) -> str:
    """幂等注入返回总站悬浮按钮到 </body> 前。"""
    pattern = re.compile(
        re.escape(FLOAT_START) + r".*?" + re.escape(FLOAT_END),
        re.DOTALL,
    )
    if pattern.search(html_text):
        return pattern.sub(FLOAT_SNIPPET, html_text, count=1)

    m = None
    for match in re.finditer(r"</body\s*>", html_text, flags=re.IGNORECASE):
        m = match
    if m:
        idx = m.start()
        return html_text[:idx] + "\n" + FLOAT_SNIPPET + "\n" + html_text[idx:]
    return html_text + "\n" + FLOAT_SNIPPET + "\n"


def write_html_with_float(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    text = src.read_text(encoding="utf-8")
    dst.write_text(inject_float(text), encoding="utf-8")


def copy_file(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)


def reset_dir(path: Path) -> None:
    if path.exists():
        shutil.rmtree(path)
    path.mkdir(parents=True, exist_ok=True)


def require_file(path: Path, label: str) -> Path:
    if not path.is_file():
        raise FileNotFoundError(f"缺少源文件 [{label}]: {path}")
    return path


def sync_tongxin() -> dict:
    src = require_file(
        ROOT / "通信原理/04_在线练习与刷题网页/刷题网页/index.html",
        "通信原理刷题网页",
    )
    out_dir = COURSES / "tongxin"
    reset_dir(out_dir)
    write_html_with_float(src, out_dir / "index.html")
    print(f"[OK] tongxin -> {out_dir / 'index.html'}")
    return {"ready": True, "entry": "./courses/tongxin/index.html"}


def sync_jiwang() -> dict:
    src_study = require_file(ROOT / "计网/计网图解复习室.html", "计网图解复习室")
    src_quiz = require_file(ROOT / "计网/计网刷题.html", "计网刷题")
    out_dir = COURSES / "jiwang"
    reset_dir(out_dir)
    write_html_with_float(src_study, out_dir / "study.html")
    write_html_with_float(src_quiz, out_dir / "quiz.html")
    redirect_html = """<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>正在进入计网图解复习室…</title>
  <meta http-equiv="refresh" content="0; url=./study.html">
  <script>location.replace('./study.html');</script>
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;padding:24px;color:#334155">
  <p>正在跳转到 <a href="./study.html">计网图解复习室</a>…</p>
</body>
</html>
"""
    (out_dir / "index.html").write_text(redirect_html, encoding="utf-8")
    print(f"[OK] jiwang  -> {out_dir / 'study.html'}, {out_dir / 'quiz.html'}")
    return {
        "ready": True,
        "entry": "./courses/jiwang/study.html",
        "quizEntry": "./courses/jiwang/quiz.html",
    }


def sync_xigai() -> dict:
    src = require_file(ROOT / "习概/习概刷题.html", "习概刷题")
    out_dir = COURSES / "xigai"
    reset_dir(out_dir)
    write_html_with_float(src, out_dir / "index.html")
    print(f"[OK] xigai   -> {out_dir / 'index.html'}")
    return {"ready": True, "entry": "./courses/xigai/index.html"}


def sync_maogai() -> dict:
    base = ROOT / "毛概"
    index_src = require_file(base / "index.html", "毛概 index.html")
    styles_src = require_file(base / "assets/styles.css", "毛概 styles.css")
    app_src = require_file(base / "assets/app.js", "毛概 app.js")
    data_src = require_file(base / "data/questions.js", "毛概 questions.js")

    out_dir = COURSES / "maogai"
    reset_dir(out_dir)
    write_html_with_float(index_src, out_dir / "index.html")
    copy_file(styles_src, out_dir / "assets/styles.css")
    copy_file(app_src, out_dir / "assets/app.js")
    copy_file(data_src, out_dir / "data/questions.js")
    print(f"[OK] maogai  -> {out_dir / 'index.html'} (+ assets/, data/questions.js)")
    return {"ready": True, "entry": "./courses/maogai/index.html"}


def find_gaopin_entry(gaopin_root: Path) -> Path | None:
    if not gaopin_root.is_dir():
        return None
    candidates: list[tuple[int, int, str, Path]] = []
    for dirpath, dirnames, filenames in os.walk(gaopin_root):
        dir_p = Path(dirpath)
        rel = dir_p.relative_to(gaopin_root)
        depth = len(rel.parts)
        dirnames[:] = [
            d for d in dirnames
            if not d.startswith(".")
            and d != "node_modules"
            and not d.endswith("_files")
        ]
        if depth >= 4:
            dirnames[:] = []
        for fn in filenames:
            if not fn.lower().endswith(".html"):
                continue
            full = dir_p / fn
            lower = fn.lower()
            score = 0
            if rel.parts == () and lower == "index.html":
                score = 100
            elif any(k in lower for k in ("刷题", "复习", "quiz", "index")):
                score = 80
            else:
                score = 20
            candidates.append((-score, depth, str(rel / fn), full))
    if not candidates:
        return None
    candidates.sort()
    return candidates[0][3]


def detect_storage_keys(entry_dir: Path, entry_html: Path) -> list[str]:
    keys: list[str] = []
    seen: set[str] = set()
    scan_files: list[Path] = [entry_html]
    for sub in ("assets", "js"):
        d = entry_dir / sub
        if d.is_dir():
            scan_files.extend(p for p in d.rglob("*.js") if p.is_file())
    scan_files.extend(p for p in entry_dir.glob("*.js") if p.is_file())

    pat = re.compile(r"""(?:STORAGE_KEY|const\s+KEY|let\s+KEY|var\s+KEY)\s*=\s*['"]([^'"]+)['"]""")
    for f in scan_files:
        try:
            text = f.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        for m in pat.finditer(text):
            k = m.group(1).strip()
            if k and k not in seen:
                seen.add(k)
                keys.append(k)
    return keys


def copy_gaopin_bundle(entry: Path, out_dir: Path) -> None:
    entry_dir = entry.parent
    # 判断是否存在同级静态资源目录或 js/css
    has_assets = any((entry_dir / sub).is_dir() for sub in ("assets", "data", "js", "css"))
    has_siblings = any(
        p.is_file() and p.suffix.lower() in {".js", ".css"}
        for p in entry_dir.iterdir()
    )

    if has_assets or has_siblings:
        for sub in ("assets", "data", "js", "css", "img", "images"):
            sub_dir = entry_dir / sub
            if sub_dir.is_dir():
                for src in sub_dir.rglob("*"):
                    if not src.is_file():
                        continue
                    ext = src.suffix.lower()
                    if ext in FORBIDDEN_EXTS or ext not in ALLOWED_EXTS:
                        continue
                    rel = src.relative_to(entry_dir)
                    if ext in {".html", ".htm"}:
                        write_html_with_float(src, out_dir / rel)
                    else:
                        copy_file(src, out_dir / rel)
        for src in entry_dir.iterdir():
            if not src.is_file():
                continue
            ext = src.suffix.lower()
            if src == entry:
                write_html_with_float(src, out_dir / "index.html")
            elif ext in {".js", ".css", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".ico", ".json"}:
                if ext not in FORBIDDEN_EXTS:
                    copy_file(src, out_dir / src.name)
    else:
        write_html_with_float(entry, out_dir / "index.html")


def write_gaopin_placeholder(out_dir: Path) -> None:
    html = """<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>高频电子线路 · 制作中</title>
  <link rel="icon" type="image/svg+xml" href="../../icon.svg">
  <style>
    :root {
      color-scheme: light dark;
      --bg: #f6f8fa;
      --card: #ffffff;
      --text: #0f172a;
      --muted: #64748b;
      --line: #e2e8f0;
      --accent: #0284c7;
      --accent-soft: #e0f2fe;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0f172a;
        --card: #1e293b;
        --text: #f1f5f9;
        --muted: #94a3b8;
        --line: #334155;
        --accent: #38bdf8;
        --accent-soft: rgba(56, 189, 248, 0.16);
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: var(--bg);
      color: var(--text);
      font-family: system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    .card {
      width: 100%;
      max-width: 520px;
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 20px;
      padding: 32px 28px;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 14px;
    }
    h1 {
      margin: 0 0 10px;
      font-size: 24px;
      letter-spacing: -0.02em;
    }
    p {
      margin: 0 0 14px;
      color: var(--muted);
      line-height: 1.7;
      font-size: 14.5px;
    }
    pre {
      margin: 14px 0 22px;
      padding: 12px 14px;
      border-radius: 12px;
      background: var(--bg);
      border: 1px solid var(--line);
      overflow-x: auto;
      font-size: 13px;
      color: var(--text);
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 10px 18px;
      border-radius: 12px;
      background: var(--accent);
      color: #fff;
      text-decoration: none;
      font-weight: 600;
      font-size: 14px;
    }
    .btn:hover { opacity: 0.92; }
  </style>
</head>
<body>
  <main class="card">
    <span class="badge">制作中 · 待同步</span>
    <h1>高频电子线路</h1>
    <p>这门课的复习网页还在制作中，总站已经提前预留好入口。</p>
    <p>等 <code>高频/</code> 目录下的网页做好后，只需在 <code>review-hub/</code> 目录运行下面这行命令，总站就会自动探测、点亮卡片并推送上线：</p>
    <pre><code>cd review-hub &amp;&amp; ./deploy.sh</code></pre>
    <a class="btn" href="../../index.html">← 返回复习总站</a>
  </main>
</body>
</html>
"""
    (out_dir / "index.html").write_text(html, encoding="utf-8")


def sync_gaopin() -> dict:
    gaopin_root = ROOT / "高频"
    out_dir = COURSES / "gaopin"
    reset_dir(out_dir)

    entry = find_gaopin_entry(gaopin_root)
    if entry is None:
        write_gaopin_placeholder(out_dir)
        print(f"[--] gaopin  -> 未检测到 HTML，已生成占位页 ({out_dir / 'index.html'})")
        return {
            "ready": False,
            "entry": "./courses/gaopin/index.html",
            "detectedKeys": [],
        }

    copy_gaopin_bundle(entry, out_dir)
    detected_keys = detect_storage_keys(entry.parent, entry)
    print(f"[OK] gaopin  -> {entry.relative_to(ROOT)} => {out_dir / 'index.html'} (keys: {detected_keys})")
    return {
        "ready": True,
        "entry": "./courses/gaopin/index.html",
        "detectedKeys": detected_keys,
    }


def write_status_js(status: dict) -> None:
    payload = json.dumps(status, ensure_ascii=False, indent=2)
    content = f"// 由 sync.py 自动生成，请勿手动编辑\nwindow.REVIEW_HUB_STATUS = {payload};\n"
    (COURSES / "status.js").write_text(content, encoding="utf-8")
    print(f"[OK] status  -> {COURSES / 'status.js'}")


def main() -> int:
    COURSES.mkdir(parents=True, exist_ok=True)
    try:
        courses_status = {
            "tongxin": sync_tongxin(),
            "gaopin": sync_gaopin(),
            "jiwang": sync_jiwang(),
            "xigai": sync_xigai(),
            "maogai": sync_maogai(),
        }
    except FileNotFoundError as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    now = dt.datetime.now().strftime("%Y-%m-%d %H:%M")
    status = {
        "syncedAt": now,
        "courses": courses_status,
    }
    write_status_js(status)

    # 安全检查：确保没有原始文档被混入
    bad_files = [
        p for p in HUB.rglob("*")
        if p.is_file() and ".git" not in p.parts and p.suffix.lower() in FORBIDDEN_EXTS
    ]
    if bad_files:
        print("[ERROR] 检测到禁止同步的原始文档:", file=sys.stderr)
        for p in bad_files:
            print(f"  - {p}", file=sys.stderr)
        return 2

    total_bytes = sum(
        p.stat().st_size for p in COURSES.rglob("*") if p.is_file()
    )
    print(f"\n同步完成！courses/ 总体积: {total_bytes / 1024 / 1024:.2f} MB（时间: {now}）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
