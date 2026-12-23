#!/bin/sh
# Eseguito da Cloudflare Pages prima della pubblicazione (Build command: sh build.sh)
# e dalla CI (npm run build). Scrive in sw.js un'impronta dei file dell'app: la cache
# cambia da sola solo quando cambia davvero qualcosa, senza alzare a mano la versione.
# Modifica 2026-12: esclude anche le cartelle della pipeline (node_modules, dist,
# android, .github, .lighthouseci) che prima non esistevano e ora farebbero rumore
# nell'impronta e rallenterebbero la CI.
set -e
# Versione dell'app: dal package.json (bump.yml la scrive) dentro index.html, PRIMA dell'impronta,
# cosi' ogni release cambia la cache e la versione mostrata nelle Info.
V=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' package.json | head -1)
[ -n "$V" ] && sed -i "s/__APP_VERSION__/$V/" index.html
# Fase 3 della scissione del monolite: le voci js/** della precache del
# service worker le rigenera scripts/gen-core.mjs dalla cartella reale, cosi'
# un modulo ES nuovo entra nella precache senza liste da aggiornare a mano.
# (L'impronta non cambia: sw.js e' escluso dal calcolo qui sotto.)
node scripts/gen-core.mjs
H=$(find . -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' -o -name '*.webmanifest' -o -name '*.png' -o -name '*.svg' -o -name '*.woff2' -o -name '*.aff' -o -name '*.dic' \) \
  ! -name 'sw.js' ! -path './docs/*' ! -path './logo-alternativi/*' ! -path './.git/*' \
  ! -path './node_modules/*' ! -path './dist/*' ! -path './android/*' ! -path './.github/*' ! -path './.lighthouseci/*' \
  | LC_ALL=C sort | xargs cat | sha256sum | cut -c1-8)
sed -i "s/__BUILD__/$H/" sw.js
echo "Colophon build: $H"
