#!/bin/bash
# Doble clic para iniciar el circuito (no necesita internet).
cd "$(dirname "$0")" || exit 1
PORT=8000
URL="http://localhost:$PORT"

# si quedó un servidor anterior corriendo, lo cerramos
lsof -ti tcp:$PORT 2>/dev/null | xargs kill 2>/dev/null
sleep 0.5

# abre Chrome (o el navegador por defecto) cuando el servidor ya esté listo
(sleep 1.5; open -a "Google Chrome" "$URL" 2>/dev/null || open "$URL") &

echo "=============================================="
echo "  Circuito Ingeniería Civil Informática"
echo "  Abierto en: $URL"
echo "  Deja esta ventana abierta mientras dure el stand."
echo "  Para terminar: cierra esta ventana o Ctrl+C"
echo "=============================================="
python3 server.py $PORT
