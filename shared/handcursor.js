/* Control con la mano (visión por computadora).
   - Cursor que sigue la punta del dedo índice.
   - Clic: mantener el cursor ~1 s sobre un botón (anillo de progreso) o pellizcar pulgar + índice.
   - Gestos (piedra / papel / tijera) y dirección del dedo para las estaciones que los usan.
   Se activa solo en cada página (usa la cámara y el modelo locales). Tecla H = encender / apagar.
   Si la cámara falla, no pasa nada: el mouse y el teclado siguen funcionando. */
(function () {
  'use strict';
  var script = document.currentScript;
  var BASE = script ? new URL('../vendor/mediapipe/', script.src).href : '../vendor/mediapipe/';
  var KEY = 'ici_hand_v1';
  var DWELL = 1000;            // ms para hacer clic apuntando
  var MAX_FPS = 25;
  var EXTERNAL = !!window.HAND_EXTERNAL;   // true: la página (Fruit Ninja) ya maneja la cámara y solo usa el cursor
  var SEL = 'button, a[href], [role="button"], .loop';
  var CONN = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];

  var enabled = true;
  try { enabled = localStorage.getItem(KEY) !== '0'; } catch (e) {}

  /* ---------- geometría de la mano (funciones puras) ---------- */
  var ASPECT = 4 / 3;      // ancho/alto del video: las coordenadas vienen normalizadas, hay que devolverles su proporción real
  function P(p) { return { x: p.x * ASPECT, y: p.y, z: p.z * ASPECT }; }
  function Dp(a, b) { return Math.hypot((a.x - b.x) * ASPECT, a.y - b.y); }
  function angle(a, b, c) {   // ángulo en grados en la articulación b
    var ux = a.x - b.x, uy = a.y - b.y, uz = a.z - b.z, vx = c.x - b.x, vy = c.y - b.y, vz = c.z - b.z;
    var m = (Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz)) || 1;
    return Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy + uz * vz) / m))) * 180 / Math.PI;
  }
  // Un dedo está estirado si se ve casi recto en la articulación PIP.
  // Medido con landmarks reales: estirado 158–179°, doblado 24–63° -> umbral 120°.
  function fingers(lm) {
    var ext = function (m, p, t) { return angle(P(lm[m]), P(lm[p]), P(lm[t])) > 120; };
    return { index: ext(5, 6, 8), middle: ext(9, 10, 12), ring: ext(13, 14, 16), pinky: ext(17, 18, 20) };
  }
  function gesture(lm) {
    var f = fingers(lm);
    var n = (f.index ? 1 : 0) + (f.middle ? 1 : 0) + (f.ring ? 1 : 0) + (f.pinky ? 1 : 0);
    if (n === 0) return 'rock';
    if (n === 4 || (n === 3 && f.index && f.middle)) return 'paper';
    if (n === 2 && f.index && f.middle) return 'scissors';
    return null;
  }
  // 'u' 'd' 'l' 'r' si la mano apunta con el índice (los demás dedos cerrados); null si no
  function pointDir(lm) {
    var f = fingers(lm);
    if (!f.index || f.middle || f.ring || f.pinky) return null;
    var dx = -(lm[8].x - lm[5].x) * ASPECT, dy = lm[8].y - lm[5].y;      // x espejado: tu derecha = derecha en pantalla
    if (Math.hypot(dx, dy) < 0.09) return null;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');
  }
  // pellizco = pulgar e índice juntos con algún otro dedo abierto (en un puño el pulgar también toca el índice: eso no es clic)
  function pinchOf(lm) {
    if (Dp(lm[4], lm[8]) / (Dp(lm[0], lm[9]) || 1) >= 0.25) return false;
    var f = fingers(lm);
    return f.middle || f.ring || f.pinky;
  }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function mapLm(lm) {   // usa la zona central de la imagen para alcanzar toda la pantalla
    return { x: clamp01(((1 - lm[8].x) - 0.12) / 0.76) * window.innerWidth, y: clamp01((lm[8].y - 0.10) / 0.70) * window.innerHeight };
  }

  /* ---------- interfaz: cursor, clic por permanencia ---------- */
  var cursor, pill, prev, pctx, video;
  var pointerOn = true, hasPos = false, sx = 0, sy = 0, hover = null, since = 0, lockEl = null;
  var hist = [], pinchN = 0, wasPinch = false;

  function build() {
    var st = document.createElement('style');
    st.textContent =
      '#hc-cursor{position:fixed;left:0;top:0;width:52px;height:52px;margin:-26px 0 0 -26px;pointer-events:none;z-index:2147483000;display:none}' +
      '#hc-cursor .ring{position:absolute;inset:0;border-radius:50%;background:conic-gradient(#fbbf24 calc(var(--p,0)*360deg),rgba(255,255,255,.35) 0);' +
      '-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 7px),#000 calc(100% - 6px));mask:radial-gradient(farthest-side,transparent calc(100% - 7px),#000 calc(100% - 6px))}' +
      '#hc-cursor .dot{position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px #0a0f1f;transition:transform .15s}' +
      '#hc-cursor.click .dot{background:#34d399;transform:scale(1.8)}' +
      '.hc-hover{outline:3px solid #fbbf24 !important;outline-offset:3px}' +
      '#hc-pill{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:2147482999;background:rgba(10,15,31,.92);border:1.5px solid #2a3763;color:#dbe4ff;' +
      'font:700 14px -apple-system,Segoe UI,system-ui,sans-serif;padding:7px 14px;border-radius:999px;cursor:pointer;user-select:none;white-space:nowrap}' +
      '#hc-pill.on{border-color:#34d399}#hc-pill.err{border-color:#fb7185}' +
      '#hc-prev{position:fixed;right:14px;bottom:14px;width:156px;height:117px;border-radius:12px;border:1.5px solid #2a3763;z-index:2147482998;pointer-events:none;opacity:.92;background:#050810;display:none}';
    document.head.appendChild(st);
    cursor = document.createElement('div'); cursor.id = 'hc-cursor';
    cursor.innerHTML = '<div class="ring"></div><div class="dot"></div>';
    document.body.appendChild(cursor);
    if (EXTERNAL) return;
    pill = document.createElement('div'); pill.id = 'hc-pill'; pill.title = 'Clic o tecla H';
    pill.addEventListener('click', toggle);
    document.body.appendChild(pill);
    prev = document.createElement('canvas'); prev.id = 'hc-prev'; prev.width = 156; prev.height = 117;
    pctx = prev.getContext('2d');
    document.body.appendChild(prev);
    video = document.createElement('video'); video.setAttribute('playsinline', ''); video.muted = true;
    video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
    document.body.appendChild(video);
  }
  function setPill(kind) {
    if (!pill) return;
    var t = { load: '🖐 Cargando cámara…', on: '🖐 Control con la mano: ACTIVO · H para apagar', off: '🖐 Control con la mano: apagado · H para activar', err: '🖐 Sin cámara · usa mouse o teclado' }[kind];
    pill.textContent = t; pill.className = kind === 'on' ? 'on' : kind === 'err' ? 'err' : '';
  }
  function progress(p) { cursor.firstChild.style.setProperty('--p', p.toFixed(3)); }
  function setHover(el) {
    if (hover && hover.classList) hover.classList.remove('hc-hover');
    hover = el;
    if (el) el.classList.add('hc-hover');
  }
  function hideCursor() { if (cursor) cursor.style.display = 'none'; hasPos = false; setHover(null); lockEl = null; progress(0); hist = []; wasPinch = false; pinchN = 0; }
  function targetAt(x, y) {
    var el = document.elementFromPoint(x, y);
    if (!el || !el.closest) return null;
    var t = el.closest(SEL);
    if (!t || t.disabled || t.closest('[hidden]')) return null;
    return t;
  }
  function fire(el, now) {
    lockEl = el; since = now; progress(0);
    cursor.classList.add('click'); setTimeout(function () { cursor.classList.remove('click'); }, 250);
    try { if (window.ICI) window.ICI.beep(720, 0.06, 'triangle', 0.05); } catch (e) {}
    el.click();
  }
  // pt: {x, y} en pixeles de pantalla o null si no hay mano
  function feed(pt, now, pinch) {
    if (!pt || !pointerOn || !cursor) { if (cursor) hideCursor(); return; }
    if (!hasPos) { sx = pt.x; sy = pt.y; hasPos = true; }
    else {
      var d = Math.hypot(pt.x - sx, pt.y - sy);
      var a = d < 8 ? 0.12 : d < 40 ? 0.3 : 0.55;     // quieto = estable; rápido = responde
      sx += (pt.x - sx) * a; sy += (pt.y - sy) * a;
    }
    cursor.style.display = 'block';
    cursor.style.transform = 'translate(' + sx + 'px,' + sy + 'px)';
    hist.push({ x: sx, y: sy, t: now });
    while (hist.length && now - hist[0].t > 220) hist.shift();

    var t = targetAt(sx, sy);
    if (t !== hover) { setHover(t); since = now; if (t !== lockEl) lockEl = null; }
    if (hover && hover !== lockEl) {
      var p = (now - since) / DWELL;
      progress(Math.min(1, p));
      if (p >= 1) fire(hover, now);
    } else progress(0);

    // pellizco: clic inmediato donde estaba el cursor justo antes de juntar los dedos
    pinchN = pinch ? pinchN + 1 : 0;
    var isPinch = pinchN >= 2;
    if (isPinch && !wasPinch && hist.length) {
      var h = hist[0], pt2 = targetAt(h.x, h.y);
      if (pt2 && pt2 !== lockEl) fire(pt2, now);
    }
    wasPinch = isPinch;
  }

  /* ---------- cámara + modelo ---------- */
  var landmarker = null, stream = null, running = false, active = false, lastDet = 0, lastVT = -1, errors = 0, token = 0;
  var listeners = [], activeCbs = [];

  function startCamera() {
    var my = ++token;
    setPill('load');
    (async function () {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Sin acceso a cámara');
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 }, facingMode: 'user' }, audio: false });
        if (my !== token) { stopStream(); return; }
        video.srcObject = stream; await video.play();
        var mp = await import(BASE + 'vision_bundle.mjs');
        var fileset = await mp.FilesetResolver.forVisionTasks(BASE + 'wasm');
        var opts = function (delegate) {
          return { baseOptions: { modelAssetPath: BASE + 'hand_landmarker.task', delegate: delegate }, runningMode: 'VIDEO', numHands: 1,
            minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5 };
        };
        var lmk;
        try { lmk = await mp.HandLandmarker.createFromOptions(fileset, opts('GPU')); }
        catch (e) { lmk = await mp.HandLandmarker.createFromOptions(fileset, opts('CPU')); }
        if (my !== token) { try { lmk.close(); } catch (e) {} stopStream(); return; }
        landmarker = lmk; running = true; active = true; errors = 0;
        prev.style.display = 'block';
        setPill('on');
        activeCbs.splice(0).forEach(function (cb) { try { cb(); } catch (e) {} });
        requestAnimationFrame(loop);
      } catch (err) {
        console.warn('Control con la mano no disponible:', err);
        stopStream(); setPill('err');
      }
    })();
  }
  function stopStream() { if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } }
  function stopCamera() {
    token++; running = false; active = false;
    if (landmarker) { try { landmarker.close(); } catch (e) {} landmarker = null; }
    stopStream();
    if (prev) prev.style.display = 'none';
    hideCursor();
  }
  function toggle() {
    enabled = !enabled;
    try { localStorage.setItem(KEY, enabled ? '1' : '0'); } catch (e) {}
    if (enabled) startCamera(); else { stopCamera(); setPill('off'); }
  }

  function loop(now) {
    if (!running) return;
    requestAnimationFrame(loop);
    if (document.hidden || !landmarker || video.readyState < 2 || video.currentTime === lastVT || now - lastDet < 1000 / MAX_FPS) return;
    lastVT = video.currentTime; lastDet = now;
    if (video.videoWidth && video.videoHeight) ASPECT = video.videoWidth / video.videoHeight;
    var lm = null;
    try { var r = landmarker.detectForVideo(video, now); lm = (r.landmarks && r.landmarks[0]) || null; }
    catch (e) { if (++errors > 8) { stopCamera(); setPill('err'); } return; }
    feed(lm ? mapLm(lm) : null, now, lm ? pinchOf(lm) : false);
    for (var i = 0; i < listeners.length; i++) { try { listeners[i](lm, now); } catch (e) {} }
    drawPrev(lm);
  }
  function drawPrev(lm) {
    var w = prev.width, h = prev.height;
    pctx.save(); pctx.translate(w, 0); pctx.scale(-1, 1); pctx.drawImage(video, 0, 0, w, h); pctx.restore();
    pctx.fillStyle = 'rgba(5,8,20,.35)'; pctx.fillRect(0, 0, w, h);
    if (!lm) return;
    pctx.strokeStyle = 'rgba(34,211,238,.95)'; pctx.lineWidth = 2; pctx.beginPath();
    for (var i = 0; i < CONN.length; i++) { var a = lm[CONN[i][0]], b = lm[CONN[i][1]]; pctx.moveTo((1 - a.x) * w, a.y * h); pctx.lineTo((1 - b.x) * w, b.y * h); }
    pctx.stroke();
    pctx.fillStyle = '#fbbf24'; pctx.beginPath(); pctx.arc((1 - lm[8].x) * w, lm[8].y * h, 5, 0, 7); pctx.fill();
  }

  /* ---------- API para las estaciones ---------- */
  window.HandUI = {
    feed: feed, fingers: fingers, gesture: gesture, pointDir: pointDir, pinchOf: pinchOf,
    setAspect: function (a) { if (a > 0) ASPECT = a; },
    pointer: function (on) { pointerOn = !!on; if (!on) hideCursor(); },     // false: sin cursor ni clics (la página usa gestos)
    on: function (cb) { listeners.push(cb); },                                // cb(landmarks|null, now) en cada detección
    whenActive: function (cb) { if (active) cb(); else activeCbs.push(cb); },
    active: function () { return active; }
  };

  document.addEventListener('keydown', function (e) {
    var t = e.target && e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA' || EXTERNAL) return;
    if ((e.key === 'h' || e.key === 'H') && !e.metaKey && !e.ctrlKey) toggle();
  });

  build();
  if (!EXTERNAL) { if (enabled) startCamera(); else setPill('off'); }
})();
