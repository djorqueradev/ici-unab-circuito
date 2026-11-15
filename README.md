# Circuito Ingeniería Civil Informática · UNAB

Educational game about civil engineering in informatics, designed to promote the UNAB degree program.

Circuito de 6 estaciones interactivas para el Día de las Ciencias. Funciona **sin internet** y se puede controlar solo con la cámara (visión por computadora).

| # | Área | Estación |
|---|------|----------|
| 1 | Visión por computadora | Fruit Ninja con las manos |
| 2 | Machine learning | Piedra, papel o tijera contra una IA que aprende |
| 3 | Ciberseguridad | ¿Real o falso? + hackea tu clave |
| 4 | Algoritmos | Laberinto: tú vs BFS / A* |
| 5 | Datos | Tú eres un dato (base de datos anónima de visitantes) |
| 6 | Programación | Programa a un robot con bloques y bucles |

## Cómo usarlo
Doble clic en `iniciar.command` (macOS, necesita Python 3) o, en cualquier sistema:

```bash
python3 server.py
```

y abrir `http://localhost:8000` en Chrome. Instrucciones completas, control con la mano y preparación del evento en [LEEME.md](LEEME.md).

## Tecnología
HTML, CSS y JavaScript sin dependencias de build. La detección de manos usa [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe) (Apache-2.0), incluido en `vendor/mediapipe/` para funcionar sin conexión.

## Aviso
El logo de la Universidad Andrés Bello · Facultad de Ingeniería (`assets/unab-ingenieria.png`) pertenece a la UNAB y se usa solo para fines de difusión de la carrera.
