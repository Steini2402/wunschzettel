#!/usr/bin/with-contenv bashio
set -e

mkdir -p /data
export DATA_DIR=/data
export PORT=3000

bashio::log.info "Starte Wunschzettel auf Port 3000..."
cd /app
exec npm start
