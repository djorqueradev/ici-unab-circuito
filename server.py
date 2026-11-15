#!/usr/bin/env python3
"""Servidor local mínimo (sin internet) para el circuito de estaciones.
Hace falta porque el navegador no deja cargar la IA de manos ni usar la cámara desde file://."""
import http.server
import os
import socketserver
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
os.chdir(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'      # conexiones persistentes: menos espera al cargar páginas
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.wasm': 'application/wasm',
        '.mjs': 'text/javascript',
        '.js': 'text/javascript',
        '.task': 'application/octet-stream',
    }

    def end_headers(self):
        # el modelo de IA y el wasm (17 MB) se guardan en caché; el resto se revalida (304) para ver cambios al editar
        if self.path.startswith('/vendor/'):
            self.send_header('Cache-Control', 'public, max-age=604800')
        else:
            self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


with Server(('127.0.0.1', PORT), Handler) as httpd:
    print(f'Circuito listo en http://localhost:{PORT}  (Ctrl+C para detener)')
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
