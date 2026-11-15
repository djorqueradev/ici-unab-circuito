# Circuito ICI · Día de las Ciencias

6 estaciones interactivas. Funciona **sin internet** (todo está en esta carpeta).

## Cómo iniciarlo
1. Doble clic en **`iniciar.command`** (se abre una ventana negra: déjala abierta).
   - Si macOS dice que no se puede abrir: clic derecho sobre el archivo → **Abrir** → Abrir.
2. Se abre Chrome en `http://localhost:8000`.
3. En la estación 1, cuando Chrome pregunte por la **cámara**, pulsa **Permitir**.
4. Pantalla completa: tecla **F** (o Ctrl+Cmd+F).

## Estaciones
| # | Área | Archivo |
|---|------|---------|
| 1 | Visión por Computadora (Fruit Ninja con manos, 22 s) | `games/vision.html` |
| 2 | Machine Learning (IA que aprende en piedra, papel o tijera) | `games/ia.html` |
| 3 | Ciberseguridad (¿real o falso? + hackea tu clave) | `games/ciber.html` |
| 4 | Algoritmos (laberinto vs BFS / A*) | `games/algoritmos.html` |
| 5 | Datos (responde y compárate en una base de datos anónima) | `games/datos.html` |
| 6 | Programación (programa a un robot con bloques y bucles) | `games/programacion.html` |

Atajos en la pantalla de inicio: teclas **1 a 6** abren cada estación.

## Control solo con la cámara (sin mouse ni teclado)
Todo el circuito se puede usar con la mano. Al abrir cada página, Chrome usa la cámara (permiso una sola vez).
- **Cursor:** sigue la punta de tu **dedo índice**. Mira el cuadrito de cámara abajo a la derecha para ubicar tu mano.
- **Clic:** mantén el cursor ~1 segundo sobre un botón (el anillo amarillo se llena) **o** pellizca con pulgar e índice (con los otros dedos abiertos).
- **Estación 1 (Fruit Ninja):** menús con el dedo; durante el juego el dedo corta frutas.
- **Estación 2 (IA):** se juega mostrando ✊ ✋ o ✌️ a la cámara y manteniéndolo ~1 segundo. Para la siguiente ronda, cambia de gesto.
- **Estación 4 (laberinto):** apunta con el índice (dedos restantes cerrados) hacia donde quieres ir.
- **Estaciones 3, 5 y 6:** todo con el cursor. Excepción: la pestaña «Hackea tu clave» necesita teclado para escribir (usa los botones «Prueba con:»). Al guardar un puntaje sin teclado, usa «Guardar» (queda como «Anónimo») o «Saltar».
- Tecla **H** (o tocar el aviso de abajo) enciende y apaga el control con la mano. Si la cámara falla, mouse y teclado siguen funcionando.

## Antes del evento (5 minutos)
- Prueba la estación 1 con la cámara y buena luz. Si la cámara falla, el juego **cae solo a modo mouse**.
- macOS: **Ajustes del Sistema → Privacidad y seguridad → Cámara → Chrome activado** (si no, la cámara no abre).
- Deja la **cámara del notebook libre** (cierra Zoom, Meet, Photo Booth).
- En la pantalla de inicio, pulsa **«reiniciar pasaporte y rankings»** para borrar tus pruebas.
- Cada estación tiene turnos de ~1 minuto: con 2 notebooks puedes repartir las estaciones.

## Si algo falla
- **Pantalla en blanco / no abre:** cierra la ventana negra y vuelve a hacer doble clic en `iniciar.command`.
- **No detecta la mano:** más luz de frente, fondo simple, a ~1 metro. Si no mejora, botón «Jugar con mouse».
- **Quedó mal un puntaje:** el mismo botón de reinicio en la pantalla de inicio.

## Personalizar
- Textos «🎓 En la carrera» de cada estación: están dentro de cada archivo `.html` (busca `En la carrera`). Ya usan nombres de ramos de la malla oficial de Ingeniería Civil Informática UNAB (PDF en unab.cl/carreras/mallas). Si la malla cambia, edítalos ahí.
- Mensajes del quiz de ciberseguridad: lista `CARDS` en `games/ciber.html`.
