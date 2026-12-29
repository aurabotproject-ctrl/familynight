/* A finger-drawing pad, used for profile pictures and for the police sketches.
   A drawing is a list of strokes { c: colour, w: size, p: [x1, y1, x2, y2, …] } on a 1000 × 1000 sheet.
   Colour -1 is the rubber: it paints the background colour. */
window.Sketch = (function () {
  const INK = ['#111111', '#ffffff', '#e5243b', '#f57c00', '#ffd400', '#1a9e55', '#1d6fe0', '#7b2cbf', '#f0509a', '#8d5524', '#f2c9a0', '#9e9e9e'];
  const SIZE = [9, 22, 55], MAX_STROKES = 300, MAX_POINTS = 800;
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const colour = (c, bg) => c < 0 ? bg : INK[c];

  /* Only ever draw strokes that are exactly the shape we expect: they arrive from other phones. */
  const clean = s => s && Number.isInteger(s.c) && s.c >= -1 && s.c < INK.length && Number.isInteger(s.w) && s.w >= 0 && s.w < SIZE.length
    && Array.isArray(s.p) && s.p.length >= 2 && s.p.length <= MAX_POINTS && s.p.length % 2 === 0 && s.p.every(n => Number.isInteger(n) && n >= 0 && n <= 1000)
    ? { c: s.c, w: s.w, p: s.p.slice() } : null;
  const cleanAll = list => Array.isArray(list) ? list.slice(0, MAX_STROKES).map(clean).filter(Boolean) : [];

  const path = p => `M${p[0]} ${p[1]}L${p.length > 2 ? p.slice(2).join(' ') : p[0] + ' ' + p[1]}`;
  const svg = (strokes, bg = '#ffffff', cls = '') => `<svg class="sk-art ${cls}" viewBox="0 0 1000 1000" role="img" aria-label="Drawing" style="background:${bg}">${cleanAll(strokes)
    .map(s => `<path d="${path(s.p)}" fill="none" stroke="${colour(s.c, bg)}" stroke-width="${SIZE[s.w]}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;

  function paint(x, strokes, bg, px) {
    const k = px / 1000;
    x.fillStyle = bg; x.fillRect(0, 0, px, px);
    x.lineCap = x.lineJoin = 'round';
    for (const s of strokes) {
      x.strokeStyle = colour(s.c, bg); x.lineWidth = SIZE[s.w] * k;
      x.beginPath(); x.moveTo(s.p[0] * k, s.p[1] * k);
      if (s.p.length === 2) x.lineTo(s.p[0] * k + .01, s.p[1] * k);
      for (let i = 2; i < s.p.length; i += 2) x.lineTo(s.p[i] * k, s.p[i + 1] * k);
      x.stroke();
    }
  }

  /* Builds the pad inside `el`. onStroke(index, stroke) runs while a finger is drawing and when it lifts;
     onCut(length) after undo or clear. */
  function pad(el, { strokes = [], bg = '#ffffff', backgrounds, round, onStroke, onCut, onBg } = {}) {
    const state = { strokes: cleanAll(strokes), bg, locked: false };
    let c = 0, w = 1, rub = false, live = null, finger = null, sent = 0;
    el.classList.add('sk');
    el.innerHTML = `<canvas class="sk-canvas ${round ? 'round' : ''}" width="600" height="600" aria-label="Drawing area"></canvas>
      <div class="sk-row sk-inks">${INK.map((h, i) => `<button type="button" data-ink="${i}" style="background:${h}" aria-label="Colour ${i + 1}"></button>`).join('')}</div>
      <div class="sk-row">${SIZE.map((s, i) => `<button type="button" class="sk-tool" data-size="${i}" aria-label="Brush size ${i + 1}"><i style="width:${8 + i * 8}px"></i></button>`).join('')}
        <button type="button" class="sk-tool" data-rub aria-label="Rubber">🧽</button><button type="button" class="sk-tool" data-undo aria-label="Undo">↩️</button><button type="button" class="sk-tool" data-clear aria-label="Clear">🗑️</button></div>
      ${backgrounds ? `<div class="sk-row sk-bgs"><span>${L('Face colour', '얼굴색')}</span>${backgrounds.map(h => `<button type="button" data-bg="${h}" style="background:${h}" aria-label="Face colour"></button>`).join('')}</div>` : ''}`;
    const canvas = el.querySelector('canvas'), x = canvas.getContext('2d');
    const redraw = () => paint(x, state.strokes, state.bg, canvas.width);
    const marks = () => {
      el.querySelectorAll('[data-ink]').forEach(b => b.setAttribute('aria-pressed', !rub && +b.dataset.ink === c));
      el.querySelectorAll('[data-size]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.size === w));
      el.querySelector('[data-rub]').setAttribute('aria-pressed', rub);
      el.querySelectorAll('[data-bg]').forEach(b => b.setAttribute('aria-pressed', b.dataset.bg === state.bg));
    };
    const tell = () => onStroke?.(state.strokes.length - 1, live);
    const at = e => {
      const r = canvas.getBoundingClientRect(), n = (v) => Math.round(Math.max(0, Math.min(1000, v * 1000)));
      return [n((e.clientX - r.left - canvas.clientLeft) / canvas.clientWidth), n((e.clientY - r.top - canvas.clientTop) / canvas.clientHeight)];
    };
    const end = () => { if (!live) return; tell(); live = null; finger = null; };
    canvas.addEventListener('pointerdown', e => {
      if (state.locked || live || state.strokes.length >= MAX_STROKES) return;
      e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { }
      finger = e.pointerId; live = { c: rub ? -1 : c, w, p: at(e) };
      state.strokes.push(live); redraw(); sent = 0;
    });
    canvas.addEventListener('pointermove', e => {
      if (!live || e.pointerId !== finger) return;
      const [a, b] = at(e), p = live.p;
      if (Math.hypot(a - p[p.length - 2], b - p[p.length - 1]) < 6) return;
      p.push(a, b); redraw();
      if (p.length >= MAX_POINTS) return end();
      if (Date.now() - sent > 150) { sent = Date.now(); tell(); }
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(ev, e => e.pointerId === finger && end());
    for (const ev of ['contextmenu', 'touchmove', 'gesturestart']) canvas.addEventListener(ev, e => e.preventDefault(), { passive: false });
    el.onclick = e => {
      const b = e.target.closest('button');
      if (!b || !el.contains(b) || state.locked) return;
      const d = b.dataset;
      if (d.ink !== undefined) { c = +d.ink; rub = false; }
      else if (d.size !== undefined) w = +d.size;
      else if (d.rub !== undefined) rub = !rub;
      else if (d.bg) { state.bg = d.bg; redraw(); onBg?.(d.bg); }
      else if (d.undo !== undefined) { state.strokes.pop(); redraw(); onCut?.(state.strokes.length); }
      else if (d.clear !== undefined) {
        if (!state.strokes.length || !confirm(document.documentElement.lang === 'ko' ? '그림을 모두 지울까요?' : 'Clear your whole drawing?')) return;
        state.strokes.length = 0; redraw(); onCut?.(0);
      }
      marks();
    };
    redraw(); marks();
    return {
      state, end, redraw,
      lock(on) { if (on) end(); state.locked = on; el.classList.toggle('locked', on); },
      data(px = 240) { const out = document.createElement('canvas'); out.width = out.height = px; paint(out.getContext('2d'), state.strokes, state.bg, px); return out.toDataURL('image/jpeg', .85); }
    };
  }
  return { pad, svg, clean, cleanAll, path, INK, SIZE };
})();
