/* Profile pictures: players draw their own face. Used by the join screen and by "Redraw my face".
   The drawing is remembered on the phone, so it follows the player from game to game. */
window.Face = (function () {
  const KEY = 'face-drawing';
  const BACKGROUNDS = ['#fde4c2', '#f2c9a0', '#d9a06b', '#a86b3c', '#6b4226', '#ffffff', '#bfe3ff', '#d5f5c4'];
  const { store } = UI;
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const need = () => document.documentElement.lang === 'ko' ? '먼저 얼굴을 그려 주세요!' : 'Draw your face first!';

  function sketch(el, changed) {
    const kept = store.get(KEY) || {};
    const bg = BACKGROUNDS.includes(kept.bg) ? kept.bg : BACKGROUNDS[0];
    let pad;
    const keep = () => { store.set(KEY, { bg: pad.state.bg, strokes: pad.state.strokes }); changed?.(pad); };
    pad = Sketch.pad(el, { strokes: kept.strokes, bg, backgrounds: BACKGROUNDS, round: true, onStroke: keep, onCut: keep, onBg: keep });
    return { pad, ready: () => pad.state.strokes.length > 0, save: () => { pad.end(); keep(); return pad.data(); } };
  }

  /* The join screen. */
  const picker = el => sketch(el);

  /* Full screen: the player's own character, with a pad to redraw the face on it. */
  let box = null;
  function close() { box?.remove(); box = null; }
  function editor(character, face, done) {
    close();
    if (!character) return;
    box = document.createElement('div');
    box.id = 'facefix';
    box.innerHTML = `<h2>${L('Redraw your face', '얼굴 다시 그리기')}</h2><div class="ff-stage"></div><div class="ff-pad"></div>
      <div class="ff-buttons"><button class="btn ghost" data-ff="no">${L('Cancel', '취소')}</button><button class="btn" data-ff="ok">✔ ${L('Save', '저장')}</button></div>`;
    const stage = box.querySelector('.ff-stage'), copy = character.cloneNode(true);
    stage.appendChild(copy);
    const img = copy.querySelector('img.face, img.sf-face');
    const before = store.get(KEY);
    const s = sketch(box.querySelector('.ff-pad'), pad => { if (img) img.src = pad.data(); });
    box.querySelector('[data-ff=no]').onclick = () => { before ? store.set(KEY, before) : store.del(KEY); close(); };
    box.querySelector('[data-ff=ok]').onclick = () => { if (!s.ready()) return alert(need()); const f = s.save(); close(); done(f); };
    document.body.appendChild(box);
  }

  const pad = `<p class="note">${L('Draw your face! Fill the whole circle.', '내 얼굴을 그려요! 동그라미를 가득 채워 주세요.')}</p><div id="cam"></div>`;
  return { pad, need, picker, editor, close, button: `<button class="btn ghost" data-face>✏️ ${L('Redraw my face', '얼굴 다시 그리기')}</button>` };
})();
