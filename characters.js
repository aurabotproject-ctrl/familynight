/* Every character in the app, to choose from. Stored as one number: sheet * 8 + cell.
   Add new sheets ONLY at the end, so saved choices stay the same. */
window.Characters = (function () {
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  /* Hand-placed faces, [x, y, width] in % of one character, for art whose hole can't be found by itself. */
  const placed = (list, behind) => Object.fromEntries(list.map(([x, y, w], i) => [i, { x, y, w, behind }]));
  const FAKE = [[53.5, 39.2, 48.6], [51.3, 39.1, 48.4], [52.0, 39.2, 47.6], [49.6, 39.6, 49.1], [50.7, 38.4, 48.1], [52.5, 39.2, 48.6], [52.0, 38.4, 48.1], [51.3, 39.3, 48.4]];  // as HOLES in fake.js
  const SPY = [[50.4, 36.9, 47.5], [50.3, 31.7, 49.4], [49.7, 35.6, 42.9], [51.7, 33.8, 46.1], [51.0, 32.1, 47.2], [52.9, 34.6, 44.5], [50.9, 32.0, 45.3], [52.7, 31.1, 46.4]];  // as FACE in spy.js
  /* Bomb and Boom role costumes, measured by hand. */
  const BOMB_ROLES = [[52, 43, 52], [54, 42, 52], [54, 40.5, 53], [58, 42, 51], [51.5, 37, 52], [50, 37, 52], [47.7, 36.5, 52], [52, 38, 52]];
  const BOOM_ROLES = [[49.6, 41, 53], [49.8, 41.5, 53], [49.8, 41.3, 53], [49.5, 35.5, 53], [49.7, 38, 53], [45.6, 37, 52], [50, 36.5, 53], [51.3, 39, 52]];
  const SHEETS = [
    ['coyote', 'images/coyote/lobby', '🐺', 'Coyote', '코요테'],
    ['cave', 'images/cave/lobby', '🗿', 'Caveman', '원시인'],
    ['hues', 'images/hues/lobby', '🎨', 'Hues', '색깔'],
    ['poker', 'images/poker/lobby', '🃏', 'Poker', '포커'],
    ['block', 'images/block/lobby', '🧱', 'Block', '블록', { 2: { x: 50.5, y: 43.5, w: 35, behind: true } }],  // as in block.js
    ['maze', 'images/maze/lobby', '💾', 'Maze', '미로'],
    ['tick', 'images/tick/lobby', '⏰', 'Tick', '째깍'],
    ['bomb', 'images/bomb/lobby', '💣', 'Bomb', '폭탄', { 7: { x: 49.6, y: 44, w: 53, behind: true } }],
    ['bomb2', 'images/bomb/roles', '🧨', 'Bomb roles', '폭탄 역할', placed(BOMB_ROLES, true)],
    ['boom', 'images/boom/lobby', '💥', 'Boom', '붐'],
    ['boom2', 'images/boom/roles', '🎭', 'Boom roles', '붐 역할', placed(BOOM_ROLES, true)],
    ['fake', 'images/fake/bodies', '🖌️', 'Artist', '화가', placed(FAKE, true)],
    ['spy', 'images/spy/bodies', '🕵️', 'Spy', '스파이', placed(SPY, false)],  // solid background: the face goes on top
    ['police', 'images/police/lobby', '🚓', 'Police', '수사대']
  ].map(([key, src, icon, en, ko, fixed]) => ({ key: 'all-' + key, src, icon, en, ko, fixed }));
  const COUNT = SHEETS.length * 8;
  const valid = n => Number.isInteger(n) && n >= 0 && n < COUNT;
  const random = () => Math.floor(Math.random() * COUNT);

  /* A sheet is only downloaded the first time one of its characters is shown. */
  const wanted = new Set();
  function load(i) {
    const s = SHEETS[i];
    if (wanted.has(s.key)) return;
    wanted.add(s.key);
    // If the picture didn't arrive, allow another try a little later.
    Sprites.add(s.key, s.src, 4, 2, s.fixed).then(ok => { if (!ok) setTimeout(() => wanted.delete(s.key), 10000); });
  }
  function figure(n, face) {
    const c = valid(n) ? n : 0, i = c >> 3;
    load(i);
    return Sprites.figure(SHEETS[i].key, c % 8, face, SHEETS[i].icon, c * 47 % 360);
  }

  /* The phone screen for choosing. Returns { redraw } for when a picture arrives. */
  function chooser(el, { face, ch, ok, done, cancel }) {
    let pick = valid(ch) ? ch : random(), tab = pick >> 3;
    el.innerHTML = `<main class="join ch-screen"><h2>${L('Choose your character', '캐릭터를 고르세요')}</h2><div class="ch-preview"></div>
      <div class="ch-tabs">${SHEETS.map((s, i) => `<button type="button" data-tab="${i}"><em>${s.icon}</em>${L(s.en, s.ko)}</button>`).join('')}</div>
      <div class="ch-grid"></div>
      <div class="ch-actions"><button type="button" class="btn ghost" data-pick="surprise">🎲 ${L('Surprise me', '아무거나')}</button><button type="button" class="btn big" data-pick="ok">${ok}</button></div>
      ${cancel ? `<button type="button" class="link" data-pick="cancel">${L('Cancel', '취소')}</button>` : ''}</main>`;
    const screen = el.firstElementChild, $ = q => screen.querySelector(q);
    function redraw() {
      $('.ch-preview').innerHTML = figure(pick, face);
      $('.ch-grid').innerHTML = Array.from({ length: 8 }, (_, i) => tab * 8 + i).map(n => `<button type="button" data-ch="${n}" aria-pressed="${n === pick}" aria-label="${SHEETS[tab].en} ${n % 8 + 1}">${figure(n, face)}</button>`).join('');
      screen.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.tab === tab));
    }
    screen.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      navigator.vibrate?.(30);
      if (b.dataset.tab) tab = +b.dataset.tab;
      else if (b.dataset.ch) pick = +b.dataset.ch;
      else if (b.dataset.pick === 'surprise') { pick = (pick + 1 + Math.floor(Math.random() * (COUNT - 1))) % COUNT; tab = pick >> 3; }
      else return b.dataset.pick === 'ok' ? done(pick) : cancel();
      redraw();
    };
    redraw();
    return { redraw };
  }
  return { SHEETS, COUNT, valid, random, figure, chooser };
})();
