#!/usr/bin/env bash
# Erzeugt geo.js neu aus den Eurostat-GISCO-NUTS-3-Daten (über das Nuts2json-Projekt).
# Voraussetzungen: curl, python3, node/npx (mapshaper wird automatisch geladen).
# Normalerweise nicht nötig – geo.js liegt bereits fertig bei.
set -euo pipefail
REPO="$(cd "$(dirname "$0")" && pwd)"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
cd "$TMP"
curl -sSL -o nuts3.json "https://raw.githubusercontent.com/eurostat/Nuts2json/master/pub/v2/2024/4326/03M/nutsrg_3.json"
python3 -c "
import json;d=json.load(open('nuts3.json'))
d['features']=[f for f in d['features'] if f['properties']['id'].startswith('DE')]
json.dump(d,open('de3.json','w'),ensure_ascii=False)"
python3 "$REPO/build_prep.py"
P='+proj=lcc +lat_1=48.67 +lat_2=53.67 +lat_0=51 +lon_0=10.5 +datum=WGS84'
npx -y mapshaper de3_attr.json -proj "$P" -o format=geojson kreise_p.json
npx -y mapshaper kreise_p.json -dissolve land -innerlines -o format=geojson land_lines.json
npx -y mapshaper kreise_p.json -dissolve n2 -innerlines -o format=geojson rb_lines.json
npx -y mapshaper kreise_p.json -dissolve -o format=geojson outline.json
npx -y mapshaper kreise_p.json -points inner -o format=geojson inner.json
python3 "$REPO/build_gen.py"
cp geo.js "$REPO/geo.js"
echo "geo.js aktualisiert."
