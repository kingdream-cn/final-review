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
    gap: 5px;
    padding: 3px 5px 3px 10px;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.84);
    color: #f8fafc;
    border: 1px solid rgba(255, 255, 255, 0.18);
    box-shadow: 0 6px 18px rgba(15, 23, 42, 0.24);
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
    padding: 4px 2px 4px 0;
  }}
  #review-hub-float .hub-sep {{
    width: 1px;
    height: 14px;
    background: rgba(255, 255, 255, 0.22);
    flex-shrink: 0;
  }}
  #review-hub-space-toggle {{
    appearance: none;
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: rgba(255, 255, 255, 0.08);
    color: rgba(248, 250, 252, 0.62);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.2;
    padding: 3px 8px;
    border-radius: 999px;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
  }}
  #review-hub-space-toggle:hover {{
    filter: brightness(1.1);
  }}
  #review-hub-space-toggle[aria-pressed="true"] {{
    background: rgba(16, 185, 129, 0.24);
    border-color: rgba(110, 231, 183, 0.45);
    color: #6ee7b7;
  }}
  #review-hub-space-toggle.is-pulse {{
    transform: scale(1.06);
    box-shadow: 0 0 0 3px rgba(110, 231, 183, 0.35);
    background: rgba(16, 185, 129, 0.4);
    color: #ecfdf5;
  }}
  #review-hub-float-close {{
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
  #review-hub-float-close:hover {{
    background: rgba(255, 255, 255, 0.16);
    color: #fff;
  }}
  @media (hover: none) and (pointer: coarse), (max-width: 640px) {{
    #review-hub-float .hub-sep,
    #review-hub-space-toggle {{ display: none !important; }}
  }}
  @media print {{
    #review-hub-float {{ display: none !important; }}
  }}
</style>
<div id="review-hub-float" role="navigation" aria-label="返回复习总站与快捷键控制">
  <a href="../../index.html">🏠 总站</a>
  <span class="hub-sep" aria-hidden="true"></span>
  <button type="button" id="review-hub-space-toggle" aria-pressed="true" title="电脑端按空格：选完先提交答案，出结果解析后再按空格跳下一题（点击开关，五科通用）">␣ 空格提交/下题: 开</button>
  <button type="button" id="review-hub-float-close" title="本次浏览隐藏悬浮按钮" aria-label="隐藏悬浮按钮">×</button>
</div>
<script>
  (function () {{
    var KEY = 'review_hub_space_next_v1';
    var NEXT_IDS = ['#qz-next', '#btnNext', '#nextBtn', '#btn-next-q', '#pNextBtn', '#eNextBtn', '#esNextBtn'];
    var SUBMIT_IDS = ['#btnSubmit', '#pSubmitMultiBtn'];
    var NEXT_TEXT_RE = /^下一题(?:\\s*[→›>])?$/;
    var SUBMIT_TEXT_RE = /^(?:提交答案|确认提交答案|查看参考要点|查看参考答案|显示参考答案|揭晓正确答案)(?:[\\s（(].*)?$/;
    var FEEDBACK_SELECTORS = [
      '#qz-fb.ok', '#qz-fb.bad', '#qz-fb #subj-ok',
      '#feedback.ok', '#feedback.bad', '#feedback.subj',
      '.banner.ok', '.banner.bad',
      '.q-feedback.ok', '.q-feedback.bad', '.q-feedback.info',
      '.feedback-box.feedback-ok', '.feedback-box.feedback-err'
    ];
    var NON_TEXT_INPUT_TYPES = {{ button: 1, submit: 1, reset: 1, checkbox: 1, radio: 1 }};

    var el = document.getElementById('review-hub-float');
    var toggleBtn = document.getElementById('review-hub-space-toggle');
    var closeBtn = document.getElementById('review-hub-float-close');
    if (!el) return;

    function readEnabled() {{
      try {{
        return localStorage.getItem(KEY) !== '0';
      }} catch (e) {{
        return true;
      }}
    }}

    function writeEnabled(val) {{
      try {{
        localStorage.setItem(KEY, val ? '1' : '0');
      }} catch (e) {{}}
    }}

    var enabled = readEnabled();
    var pulseTimer = null;

    function renderToggle() {{
      if (!toggleBtn) return;
      toggleBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      toggleBtn.textContent = enabled ? '␣ 空格提交/下题: 开' : '␣ 空格提交/下题: 关';
    }}

    function pulseToggle() {{
      if (!toggleBtn) return;
      toggleBtn.classList.add('is-pulse');
      clearTimeout(pulseTimer);
      pulseTimer = setTimeout(function () {{
        toggleBtn.classList.remove('is-pulse');
      }}, 180);
    }}

    function isEditable(node) {{
      if (!node || node === document.body || node === document.documentElement) return false;
      if (node.isContentEditable) return true;
      var tag = (node.tagName || '').toUpperCase();
      if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (tag === 'INPUT') {{
        var type = (node.getAttribute('type') || 'text').toLowerCase();
        return !NON_TEXT_INPUT_TYPES[type];
      }}
      return false;
    }}

    function isVisibleNode(node) {{
      if (!node) return false;
      if (el.contains(node)) return false;
      if (node.closest && node.closest('[hidden], .hidden')) return false;
      var st = window.getComputedStyle ? window.getComputedStyle(node) : null;
      if (st && (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0')) return false;
      var rect = node.getBoundingClientRect();
      if (!(rect.width > 0 && rect.height > 0)) return false;
      return ((node.textContent || '').trim().length > 0);
    }}

    function isClickableBtn(node) {{
      if (!node || node.disabled || node.getAttribute('aria-disabled') === 'true') return false;
      if (el.contains(node)) return false;
      if (node.closest && node.closest('[hidden], .hidden')) return false;
      var st = window.getComputedStyle ? window.getComputedStyle(node) : null;
      if (st && (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0')) return false;
      var rect = node.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }}

    function hasVisibleFeedback() {{
      for (var i = 0; i < FEEDBACK_SELECTORS.length; i++) {{
        var nodes = document.querySelectorAll(FEEDBACK_SELECTORS[i]);
        for (var j = 0; j < nodes.length; j++) {{
          if (isVisibleNode(nodes[j])) return true;
        }}
      }}
      return false;
    }}

    function findSubmitButton() {{
      for (var i = 0; i < SUBMIT_IDS.length; i++) {{
        var byId = document.querySelector(SUBMIT_IDS[i]);
        if (isClickableBtn(byId)) return byId;
      }}
      var candidates = document.querySelectorAll('button, a.btn, [role="button"]');
      for (var j = 0; j < candidates.length; j++) {{
        var c = candidates[j];
        if (el.contains(c)) continue;
        var txt = (c.textContent || '').trim();
        if (SUBMIT_TEXT_RE.test(txt) && isClickableBtn(c)) return c;
      }}
      return null;
    }}

    function findNextButton() {{
      for (var i = 0; i < NEXT_IDS.length; i++) {{
        var byId = document.querySelector(NEXT_IDS[i]);
        if (isClickableBtn(byId)) return byId;
      }}
      var candidates = document.querySelectorAll('button, a.btn, [role="button"]');
      for (var j = 0; j < candidates.length; j++) {{
        var c = candidates[j];
        if (el.contains(c)) continue;
        var txt = (c.textContent || '').trim();
        if (NEXT_TEXT_RE.test(txt) && isClickableBtn(c)) return c;
      }}
      return null;
    }}

    try {{
      if (sessionStorage.getItem('hide_hub_float') === '1') {{
        el.style.display = 'none';
      }}
    }} catch (e) {{}}

    renderToggle();

    if (toggleBtn) {{
      toggleBtn.addEventListener('click', function () {{
        enabled = !enabled;
        writeEnabled(enabled);
        renderToggle();
        toggleBtn.blur();
      }});
    }}

    if (closeBtn) {{
      closeBtn.addEventListener('click', function () {{
        el.style.display = 'none';
        try {{ sessionStorage.setItem('hide_hub_float', '1'); }} catch (e) {{}}
      }});
    }}

    window.addEventListener('storage', function (ev) {{
      if (ev.key === KEY) {{
        enabled = readEnabled();
        renderToggle();
      }}
    }});

    window.addEventListener('keydown', function (e) {{
      if (!enabled) return;
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.isComposing) return;
      if (isEditable(e.target) || isEditable(document.activeElement)) return;
      if (document.querySelector('dialog[open]')) return;

      var targetBtn = null;
      if (!hasVisibleFeedback()) {{
        targetBtn = findSubmitButton();
      }}
      if (!targetBtn) {{
        targetBtn = findNextButton();
      }}
      if (!targetBtn) return;

      e.preventDefault();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();

      var active = document.activeElement;
      if (active && active !== document.body && typeof active.blur === 'function') {{
        var activeTag = (active.tagName || '').toUpperCase();
        var activeType = activeTag === 'INPUT' ? (active.getAttribute('type') || 'text').toLowerCase() : '';
        if (activeTag === 'BUTTON' || activeTag === 'A' || (activeTag === 'INPUT' && NON_TEXT_INPUT_TYPES[activeType])) {{
          active.blur();
        }}
      }}

      targetBtn.click();
      pulseToggle();
    }}, true);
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


def copy_web_bundle(entry: Path, out_dir: Path) -> None:
    """将入口 HTML 及其同级静态资源（assets/data/js/css/img/images 及同目录前端文件）复制到目标目录。"""
    entry_dir = entry.parent
    has_assets = any((entry_dir / sub).is_dir() for sub in ("assets", "data", "js", "css", "img", "images"))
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
            elif ext in ALLOWED_EXTS and ext not in FORBIDDEN_EXTS:
                if ext in {".html", ".htm"}:
                    write_html_with_float(src, out_dir / src.name)
                else:
                    copy_file(src, out_dir / src.name)
    else:
        write_html_with_float(entry, out_dir / "index.html")


def sync_tongxin() -> dict:
    src = require_file(
        ROOT / "通信原理/04_在线练习与刷题网页/刷题网页/index.html",
        "通信原理刷题网页",
    )
    out_dir = COURSES / "tongxin"
    reset_dir(out_dir)
    copy_web_bundle(src, out_dir)
    print(f"[OK] tongxin -> {out_dir / 'index.html'}")
    return {"ready": True, "entry": "./courses/tongxin/index.html"}


def sync_jiwang() -> dict:
    src_study = require_file(ROOT / "计网/计网图解复习室.html", "计网图解复习室")
    src_quiz = require_file(ROOT / "计网/计网刷题.html", "计网刷题")
    src_routing = ROOT / "计网/路由拓扑综合大题交互精讲.html"
    out_dir = COURSES / "jiwang"
    reset_dir(out_dir)
    write_html_with_float(src_study, out_dir / "study.html")
    write_html_with_float(src_quiz, out_dir / "quiz.html")
    result = {
        "ready": True,
        "entry": "./courses/jiwang/study.html",
        "quizEntry": "./courses/jiwang/quiz.html",
    }
    msg_files = [str(out_dir / "study.html"), str(out_dir / "quiz.html")]
    if src_routing.is_file():
        write_html_with_float(src_routing, out_dir / "routing.html")
        result["routingEntry"] = "./courses/jiwang/routing.html"
        msg_files.append(str(out_dir / "routing.html"))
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
    print(f"[OK] jiwang  -> {', '.join(msg_files)}")
    return result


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
    out_dir = COURSES / "maogai"
    reset_dir(out_dir)
    copy_web_bundle(index_src, out_dir)
    print(f"[OK] maogai  -> {out_dir / 'index.html'} (bundle)")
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


def write_gaopin_placeholder(out_dir: Path) -> None:
    html = """<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>高频电子线路 · 制作中</title>
  <link rel="icon" type="image/svg+xml" href="../../icon.svg">
  <style>
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
      background: #f6f8fa; color: #0f172a;
      font-family: system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    .card {
      max-width: 520px; width: 100%; background: #fff; border: 1px solid #e2e8f0;
      border-radius: 20px; padding: 32px 28px; box-shadow: 0 12px 32px rgba(15,23,42,.08);
    }
    h1 { margin: 0 0 10px; font-size: 24px; }
    p { margin: 0 0 14px; color: #64748b; line-height: 1.7; font-size: 14.5px; }
    a { display: inline-block; padding: 10px 18px; border-radius: 12px; background: #0284c7; color: #fff; text-decoration: none; font-weight: 600; font-size: 14px; }
  </style>
</head>
<body>
  <main class="card">
    <h1>高频电子线路（待同步）</h1>
    <p>未检测到网页入口，完成后在 <code>review-hub/</code> 目录运行 <code>./deploy.sh</code> 即可自动接入。</p>
    <a href="../../index.html">← 返回复习总站</a>
  </main>
</body>
</html>
"""
    (out_dir / "index.html").write_text(html, encoding="utf-8")


def sync_gaopin() -> dict:
    gaopin_root = ROOT / "高频"
    out_dir = COURSES / "gaopin"
    reset_dir(out_dir)

    preferred = gaopin_root / "07_复习网页/index.html"
    entry = preferred if preferred.is_file() else find_gaopin_entry(gaopin_root)
    if entry is None:
        write_gaopin_placeholder(out_dir)
        print(f"[--] gaopin  -> 未检测到 HTML，已生成占位页 ({out_dir / 'index.html'})")
        return {
            "ready": False,
            "entry": "./courses/gaopin/index.html",
            "detectedKeys": [],
        }

    copy_web_bundle(entry, out_dir)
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
