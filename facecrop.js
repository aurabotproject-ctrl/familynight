/* Fitting a face photo: one finger drags, two fingers resize. Used by the photo screen and by "Resize my face". */
window.Face = (function () {
  const SIZE = 240, MIN = .6, MAX = 5, KEY = 'face-photo';
  const { store } = UI;
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  /* The photo plus where it sits in the circle. */
  function crop(canvas, changed) {
    const x = canvas.getContext('2d');
    const s = { img: null, src: '', z: 1, x: 0, y: 0 };
    function draw() {
      if (!s.img) return;
      s.z = Math.max(MIN, Math.min(MAX, s.z));
      const k = Math.max(SIZE / s.img.width, SIZE / s.img.height) * s.z, w = s.img.width * k, h = s.img.height * k;
      const mx = Math.abs(w - SIZE) / 2, my = Math.abs(h - SIZE) / 2;
      s.x = Math.max(-mx, Math.min(mx, s.x)); s.y = Math.max(-my, Math.min(my, s.y));
      x.fillStyle = '#fde4c2'; x.fillRect(0, 0, SIZE, SIZE);
      x.drawImage(s.img, (SIZE - w) / 2 + s.x, (SIZE - h) / 2 + s.y, w, h);
      changed?.();
    }
    const data = () => canvas.toDataURL('image/jpeg', .8);
    async function set(src, pos = {}) {
      s.img = await load(src); s.src = src;
      Object.assign(s, { z: 1, x: 0, y: 0 }, pos); draw();
    }
    /* Keep a smaller copy of the whole photo, so it can be re-fitted later without retaking it. */
    async function fromFile(file) {
      const url = URL.createObjectURL(file), img = await load(url);
      const c = document.createElement('canvas'), k = Math.min(1, 720 / Math.max(img.width, img.height));
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      await set(c.toDataURL('image/jpeg', .85));
    }
    function restore(face) {
      const kept = store.get(KEY);
      if (kept && kept.face === face) return set(kept.src, { z: kept.z, x: kept.x, y: kept.y });
      return set(face);
    }
    const save = () => { const face = data(); store.set(KEY, { face, src: s.src, z: s.z, x: s.x, y: s.y }); return face; };
    return { s, draw, data, fromFile, restore, save };
  }

  /* shownWidth: how wide the face circle looks on screen, so the photo follows the finger exactly. */
  function gestures(el, c, shownWidth, moved) {
    const fingers = new Map();
    const middle = () => { const [a, b = a] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
    const redraw = () => { c.draw(); moved?.(); };
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { } fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
    el.addEventListener('pointermove', e => {
      if (!fingers.has(e.pointerId)) return;
      const was = middle();
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const now = middle(), k = SIZE / (shownWidth() || SIZE);
      if (was.d > 0 && now.d > 0) c.s.z *= now.d / was.d;
      c.s.x += (now.x - was.x) * k; c.s.y += (now.y - was.y) * k;
      redraw();
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, e => fingers.delete(e.pointerId));
    el.addEventListener('wheel', e => { e.preventDefault(); c.s.z *= e.deltaY < 0 ? 1.08 : 1 / 1.08; redraw(); }, { passive: false });
    // Stops iPhones zooming the whole page instead of the photo.
    for (const ev of ['gesturestart', 'gesturechange', 'touchmove']) el.addEventListener(ev, e => e.preventDefault(), { passive: false });
  }

  /* The photo screen: circle preview, zoom slider and camera button. */
  function picker(canvas, slider, file, face) {
    const c = crop(canvas, () => slider.value = c.s.z);
    Object.assign(slider, { min: MIN, max: MAX, step: .01, value: 1 });
    if (face) c.restore(face).catch(() => { });
    file.onchange = e => e.target.files[0] && c.fromFile(e.target.files[0]).catch(() => { });
    slider.oninput = () => { c.s.z = +slider.value; c.draw(); };
    gestures(canvas, c, () => canvas.clientWidth);
    return { ready: () => !!c.s.img, save: c.save };
  }

  /* Full screen: the player's own character, big, with the face adjustable right on it. */
  let box = null;
  function close() { box?.remove(); box = null; }
  async function editor(character, face, done) {
    close();
    if (!character) return;
    const me = box = document.createElement('div');
    box.id = 'facefix';
    box.innerHTML = `<h2>${L('Resize your face', '얼굴 크기 조절')}</h2><p>${L('Drag with one finger. Pinch with two fingers.', '한 손가락으로 옮기고, 두 손가락으로 크기를 바꾸세요.')}</p>
      <div class="ff-stage"></div><input type="range" aria-label="Zoom">
      <div class="ff-buttons"><label class="btn ghost">📸 ${L('New photo', '다시 찍기')}<input type="file" accept="image/*" capture="user" hidden></label><button class="btn" data-ff="ok">✔ ${L('Save', '저장')}</button></div>
      <button class="link" data-ff="no">${L('Cancel', '취소')}</button>`;
    const stage = box.querySelector('.ff-stage'), copy = character.cloneNode(true), slider = box.querySelector('[type=range]');
    stage.appendChild(copy);
    const img = copy.querySelector('img.face, img.sf-face');
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE;
    const c = crop(canvas, () => { slider.value = c.s.z; if (img) img.src = c.data(); });
    Object.assign(slider, { min: MIN, max: MAX, step: .01 });
    slider.oninput = () => { c.s.z = +slider.value; c.draw(); };
    box.querySelector('[type=file]').onchange = e => e.target.files[0] && c.fromFile(e.target.files[0]).catch(() => { });
    box.querySelector('[data-ff=no]').onclick = close;
    box.querySelector('[data-ff=ok]').onclick = () => { if (!c.s.img) return; const f = c.save(); close(); done(f); };
    gestures(stage, c, () => img?.getBoundingClientRect().width);
    document.body.appendChild(me);
    await c.restore(face).catch(() => { });
  }
  return { picker, editor, close, button: `<button class="btn ghost" data-face>✋ ${L('Resize my face', '얼굴 크기 조절')}</button>` };
})();
