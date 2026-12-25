#!/bin/bash
# Kokpit modellerini sıkıştırıp siteye (deponun u/ klasörü) ve Claude sayfası klasörüne (kaynak/cikti/web/u) koyar.
# Önce: python3.11 sanal ortamında bpy ile  python k3d_yap.py dargovde,egitim  (çıktı kaynak/modeller/kokpit)
set -e
BURA=$(cd "$(dirname "$0")" && pwd); K=$(cd "$BURA/../.." && pwd); DEPO=$(cd "$K/.." && pwd)
GT="$K/node_modules/.bin/gltf-transform"
mkdir -p "$DEPO/u/araclar/kokpit" "$K/cikti/web/u"
for f in "$K"/modeller/kokpit/k_*.glb; do b=$(basename "$f")
  "$GT" quantize "$f" "/tmp/q_$b" >/dev/null 2>&1
  cp "/tmp/q_$b" "$DEPO/u/$b"
  python3 "$K/araclar/sirala.py" "$DEPO/u/$b"
  python3 "$BURA/glb2json.py" "/tmp/q_$b" "$K/cikti/web/u/${b%.glb}.json"
done
cp "$BURA"/k3d_cekirdek.py "$BURA"/k3d_aileler.py "$BURA"/k3d_doku.py "$BURA"/k3d_yap.py "$DEPO/u/araclar/kokpit/"
ls -la "$DEPO"/u/k_*.glb | awk '{s+=$5} END {print NR" kokpit, "s/1e6" MB"}'
