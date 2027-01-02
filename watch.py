#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
监听五科复习网页源码变化，防抖后自动调用 ./deploy.sh 同步并推送到 GitHub Pages。
仅使用 Python 3 标准库，按 Ctrl+C 停止。
"""

from __future__ import annotations

import datetime as dt
import subprocess
import time
from pathlib import Path

HUB = Path(__file__).resolve().parent
ROOT = HUB.parent
DEPLOY_SCRIPT = HUB / "deploy.sh"

POLL_SECONDS = 3.0
DEBOUNCE_SECONDS = 4.0

ALLOWED_EXTS = {
    ".html", ".htm", ".css", ".js", ".mjs", ".json",
    ".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico",
    ".woff", ".woff2", ".ttf",
}

WATCH_TARGETS = [
    ROOT / "通信原理/04_在线练习与刷题网页/刷题网页",
    ROOT / "高频/07_复习网页",
    ROOT / "计网/计网图解复习室.html",
    ROOT / "计网/计网刷题.html",
    ROOT / "计网/路由拓扑综合大题交互精讲.html",
    ROOT / "习概/习概刷题.html",
    ROOT / "毛概/index.html",
    ROOT / "毛概/assets",
    ROOT / "毛概/data",
]


def log(msg: str) -> None:
    ts = dt.datetime.now().strftime("%H:%M:%S")
    print(f"[{ts}] {msg}", flush=True)


def take_snapshot() -> dict[str, tuple[int, int]]:
    snap: dict[str, tuple[int, int]] = {}
    for target in WATCH_TARGETS:
        if not target.exists():
            continue
        if target.is_file():
            if target.suffix.lower() in ALLOWED_EXTS:
                st = target.stat()
                snap[str(target)] = (st.st_mtime_ns, st.st_size)
        elif target.is_dir():
            for p in target.rglob("*"):
                if not p.is_file():
                    continue
                if "__pycache__" in p.parts:
                    continue
                if p.suffix.lower() not in ALLOWED_EXTS:
                    continue
                try:
                    st = p.stat()
                except OSError:
                    continue
                snap[str(p)] = (st.st_mtime_ns, st.st_size)
    return snap


def diff_paths(old: dict[str, tuple[int, int]], new: dict[str, tuple[int, int]]) -> list[str]:
    changed = []
    for k in sorted(set(old) | set(new)):
        if old.get(k) != new.get(k):
            try:
                changed.append(str(Path(k).relative_to(ROOT)))
            except ValueError:
                changed.append(k)
    return changed


def run_deploy(changed: list[str]) -> None:
    preview = "、".join(changed[:3])
    if len(changed) > 3:
        preview += f" 等 {len(changed)} 个文件"
    log(f"检测到变更（{preview}），开始同步并推送到 GitHub Pages…")
    res = subprocess.run([str(DEPLOY_SCRIPT)], cwd=str(HUB))
    if res.returncode == 0:
        log("自动同步部署完成。")
    else:
        log(f"同步部署失败（退出码 {res.returncode}），将在下次文件变动后重试。")


def main() -> int:
    last_snap = take_snapshot()
    log(f"开始监听五科网页变化（已追踪 {len(last_snap)} 个前端文件，轮询 {POLL_SECONDS:.0f}s / 防抖 {DEBOUNCE_SECONDS:.0f}s，按 Ctrl+C 退出）")

    pending_since: float | None = None
    baseline_snap = last_snap

    try:
        while True:
            time.sleep(POLL_SECONDS)
            cur_snap = take_snapshot()
            now = time.monotonic()

            if cur_snap != last_snap:
                last_snap = cur_snap
                pending_since = now
                log("发现文件写入中，等待防抖稳定…")
                continue

            if pending_since is not None and (now - pending_since) >= DEBOUNCE_SECONDS:
                changed = diff_paths(baseline_snap, cur_snap)
                baseline_snap = cur_snap
                pending_since = None
                if changed:
                    run_deploy(changed)
    except KeyboardInterrupt:
        log("已停止监听。")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
