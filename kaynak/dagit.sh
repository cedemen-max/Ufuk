#!/bin/bash
# Yayınla: derle, işle, GitHub'a gönder; gh kuruluysa GitHub Pages yayını bitene dek bekle.
# Kullanım: bash kaynak/dagit.sh "değişikliğin kısa açıklaması"
set -e
K=$(cd "$(dirname "$0")" && pwd); DEPO=$(cd "$K/.." && pwd)
bash "$K/yap.sh"
cd "$DEPO"; git add -A; git commit -qm "${1:-Güncelleme}"; git push -q
if command -v gh >/dev/null 2>&1; then
  H=$(git rev-parse HEAD)
  for i in $(seq 1 60); do s=$(gh run list -L 1 --json status,conclusion,headSha -q '.[0]|.headSha+" "+.status+" "+.conclusion' 2>/dev/null || true)
    [ "$s" = "$H completed success" ] && { echo canli; exit 0; }; sleep 5; done; echo "Pages durumu: $s"
else echo "gönderildi (yayın 1-2 dakika sürer)"; fi
