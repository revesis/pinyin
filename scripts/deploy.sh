#!/usr/bin/env bash
# One-command redeploy to the opc host: pull latest main, rebuild the image,
# restart the container, health-check. Serves the committed dist/index.html,
# so remember to `npm run build` and push before deploying UI changes.
#
# Usage:   ./scripts/deploy.sh
# Config:  PINYIN_HOST (default opc@opc)  PINYIN_PORT (8780)
#          PINYIN_NAME (pinyin)           PINYIN_DIR (~/pinyin)
set -euo pipefail

HOST="${PINYIN_HOST:-opc@opc}"
PORT="${PINYIN_PORT:-8780}"
NAME="${PINYIN_NAME:-pinyin}"
DIR="${PINYIN_DIR:-~/pinyin}"

echo ">> deploying to ${HOST} (container ${NAME} on 127.0.0.1:${PORT})"

ssh "$HOST" bash -s <<EOF
set -euo pipefail
cd ${DIR}
git fetch -q origin && git reset -q --hard origin/main
echo ">> at \$(git log --oneline -1)"
docker build -t pinyin:latest .
docker rm -f ${NAME} >/dev/null 2>&1 || true
docker run -d --name ${NAME} --restart unless-stopped -p 127.0.0.1:${PORT}:80 pinyin:latest
docker image prune -f >/dev/null 2>&1 || true
sleep 1
if curl -fsS http://127.0.0.1:${PORT}/healthz >/dev/null; then
  echo ">> health: ok"
else
  echo ">> health check FAILED" >&2
  docker logs --tail 20 ${NAME} >&2 || true
  exit 1
fi
EOF

echo ">> done. Live at https://pinyin.revesis.org"
