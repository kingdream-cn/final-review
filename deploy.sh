#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python3 sync.py
git add -A
if git diff --cached --quiet; then
  echo "没有检测到网页变化，无需推送。"
  exit 0
fi
MSG="${1:-chore: sync course review pages ($(date '+%Y-%m-%d %H:%M'))}"
git commit -m "$MSG"
git push origin main
echo "已推送更新！GitHub Pages 将在约 30~60 秒内刷新：https://kingdream-cn.github.io/final-review/"
