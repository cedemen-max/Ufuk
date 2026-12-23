#!/bin/bash
# Yayınla: derle, işle, doğrudan main dalına gönder (site main'den yayınlanır); gh varsa GitHub Pages yayınını bekle.
# Claude Code bulut oturumu kendi dalında başlar; bu betik değişikliği yine main'e yollar, kullanıcıya PR birleştirme işi kalmaz.
# Kullanım: bash kaynak/dagit.sh "değişikliğin kısa açıklaması"
set -e
K=$(cd "$(dirname "$0")" && pwd); DEPO=$(cd "$K/.." && pwd)
bash "$K/yap.sh"
cd "$DEPO"; git add -A; git commit -qm "${1:-Güncelleme}" || echo "işlenecek değişiklik yok"
DAL=$(git rev-parse --abbrev-ref HEAD)
if [ "$DAL" != main ]; then git fetch -q origin main && git rebase -q origin/main; fi
git push -q origin HEAD:main
if [ "$DAL" != main ]; then git push -q --force-with-lease origin HEAD:"$DAL" || true; fi
if command -v gh >/dev/null 2>&1; then
  H=$(git rev-parse HEAD); R=${GH_REPO:-cedemen-max/Ufuk}
  for i in $(seq 1 60); do s=$(gh run list -R "$R" -L 1 --json status,conclusion,headSha -q '.[0]|.headSha+" "+.status+" "+.conclusion' 2>/dev/null || true)
    [ "$s" = "$H completed success" ] && { echo canli; exit 0; }
    [ -z "$s" ] && { echo "gönderildi (Pages durumu okunamadı; site 1-2 dakikada güncellenir)"; exit 0; }; sleep 5; done; echo "Pages durumu: $s"
else echo "gönderildi (site 1-2 dakikada güncellenir)"; fi
