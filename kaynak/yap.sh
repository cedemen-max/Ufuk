#!/bin/bash
# Derle: site (deponun kökündeki index.html) ve Claude sayfası (kaynak/cikti/web/index.html)
set -e
K=$(cd "$(dirname "$0")" && pwd); DEPO=$(cd "$K/.." && pwd)
mkdir -p "$K/cikti/web"
SITE=1 python3 "$K/build.py" "$DEPO/index.html"
python3 "$K/build.py" "$K/cikti/web/index.html" "$K/veri/earth2k.jpg" web
