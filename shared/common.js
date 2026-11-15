/* Utilidades compartidas: pasaporte (sellos), rankings y sonido.
   Todo funciona aunque localStorage no esté disponible (cae a memoria). */
window.ICI = (function () {
  const mem = {};
  const get = (k, d) => {
    try { const v = localStorage.getItem(k); if (v !== null) return JSON.parse(v); } catch (e) {}
    return (k in mem) ? mem[k] : d;
  };
  const set = (k, v) => {
    mem[k] = v;
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  };

  const STAMPS = 'ici_stamps_v1';
  const SCORES = 'ici_scores_v1';

  function stamp(id) { const s = get(STAMPS, {}); s[id] = true; set(STAMPS, s); }
  function stamps() { return get(STAMPS, {}); }
  function resetStamps() { set(STAMPS, {}); }
  function resetAll() { set(STAMPS, {}); set(SCORES, {}); set(VISITORS, []); }

  // mini base de datos de visitantes (estación «Datos»): anónima y guardada solo en este computador
  const VISITORS = 'ici_visitors_v1';
  const db = {
    all() { return get(VISITORS, []); },
    insert(row) { const l = get(VISITORS, []).slice(); const r = Object.assign({ id: l.length + 1 }, row); l.push(r); set(VISITORS, l); return r; },
    clear() { set(VISITORS, []); }
  };

  function scores(game) { return (get(SCORES, {})[game]) || []; }
  function qualifies(game, score, lower) {
    const l = scores(game);
    if (l.length < 5) return true;
    const worst = l[l.length - 1].score;
    return lower ? score < worst : score > worst;
  }
  // devuelve la posición (0-4) en el ranking o -1 si no entró
  function addScore(game, entry, lower) {
    const all = get(SCORES, {});
    const l = (all[game] || []).slice();
    const e = Object.assign({}, entry);
    l.push(e);
    l.sort((a, b) => lower ? a.score - b.score : b.score - a.score);
    const idx = l.indexOf(e);
    all[game] = l.slice(0, 5);
    set(SCORES, all);
    return idx < 5 ? idx : -1;
  }
  function renderBoard(el, game, opts) {
    opts = opts || {};
    el.innerHTML = '';
    el.classList.add('board');
    const h = document.createElement('h3');
    h.textContent = opts.title || '🏆 Mejores puntajes';
    el.appendChild(h);
    const l = scores(game);
    if (!l.length) {
      const p = document.createElement('div');
      p.className = 'empty';
      p.textContent = 'Aún no hay puntajes. ¡Sé el primero!';
      el.appendChild(p);
      return;
    }
    const ol = document.createElement('ol');
    l.forEach((r, i) => {
      const li = document.createElement('li');
      if (i === opts.highlight) li.className = 'me';
      const n = document.createElement('span'); n.className = 'n'; n.textContent = r.name || 'Anónimo';
      const s = document.createElement('span'); s.className = 's'; s.textContent = r.label != null ? r.label : r.score;
      li.appendChild(n); li.appendChild(s);
      ol.appendChild(li);
    });
    el.appendChild(ol);
  }
  // pide un nombre; cb(nombre) o cb(null) si se omite
  function nameEntry(el, cb) {
    el.innerHTML = '';
    el.className = 'nameentry';
    const lab = document.createElement('label'); lab.textContent = '¡Entraste al ranking! Escribe tu nombre:';
    const inp = document.createElement('input'); inp.maxLength = 14; inp.placeholder = 'Tu nombre'; inp.autocomplete = 'off';
    const ok = document.createElement('button'); ok.className = 'btn small'; ok.textContent = 'Guardar';
    const no = document.createElement('button'); no.className = 'btn small ghost'; no.textContent = 'Saltar';
    let done = false;
    const finish = (v) => { if (done) return; done = true; el.innerHTML = ''; el.className = ''; cb(v); };
    ok.onclick = () => finish(inp.value.trim() || 'Anónimo');
    no.onclick = () => finish(null);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok.click(); });
    el.appendChild(lab); el.appendChild(inp); el.appendChild(ok); el.appendChild(no);
    setTimeout(() => inp.focus(), 50);
  }

  let ac;
  function beep(freq, dur, type, vol) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq || 440;
      g.gain.setValueAtTime(vol || 0.04, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.08));
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + (dur || 0.08));
    } catch (e) {}
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // tecla F = pantalla completa (útil en el stand)
  document.addEventListener('keydown', (e) => {
    const t = e.target && e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA') return;
    if ((e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey) {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen();
      } catch (err) {}
    }
  });

  return { stamp, stamps, resetStamps, resetAll, scores, qualifies, addScore, renderBoard, nameEntry, beep, esc, db };
})();
