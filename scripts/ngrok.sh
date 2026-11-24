#!/usr/bin/env bash
# Publica las 4 apps con ngrok bajo el dominio gratuito de tu cuenta.
# Uso: scripts/ngrok.sh        Detener: scripts/ngrok.sh parar
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ "${1:-}" == "parar" ]]; then
  pkill -f "ngrok http 8090" || true
  docker compose -f docker-compose.ngrok.yml down
  exit 0
fi

# 1. Abrir el túnel primero para saber el dominio asignado a la cuenta.
pkill -f "ngrok http 8090" || true
ngrok http 8090 --log=stdout > /tmp/redmedica-ngrok.log 2>&1 &
URL_PUBLICA=""
for _ in $(seq 1 20); do
  URL_PUBLICA=$(curl -s http://127.0.0.1:4040/api/tunnels | python3 -c "import json,sys;t=json.load(sys.stdin)['tunnels'];print(next((x['public_url'] for x in t if x['public_url'].startswith('https')),''))" 2>/dev/null || true)
  [[ -n "$URL_PUBLICA" ]] && break
  sleep 1
done
[[ -z "$URL_PUBLICA" ]] && { echo "ngrok no abrió el túnel. Mirá /tmp/redmedica-ngrok.log"; exit 1; }
export URL_PUBLICA

# 2. Compilar las apps con esa URL (los enlaces entre apps se fijan al compilar).
docker compose -f docker-compose.ngrok.yml up -d --build

cat <<FIN

Listo. Compartí estos enlaces:
  Directorio  $URL_PUBLICA/
  Portal      $URL_PUBLICA/portal/
  Plataforma  $URL_PUBLICA/staff/
  Verificar   $URL_PUBLICA/verificar/
  API (docs)  $URL_PUBLICA/api-docs/

Para "olvidé mi contraseña": en Supabase → Authentication → URL Configuration,
agregá $URL_PUBLICA/** a Redirect URLs (una sola vez: el dominio no cambia).
Para cerrar: scripts/ngrok.sh parar
FIN
