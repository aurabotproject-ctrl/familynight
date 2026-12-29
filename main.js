(async function () {
  const { app, esc } = UI;
  const q = new URLSearchParams(location.search), room = q.get('join');
  // Old Mafia links (?join=CODE) still work.
  const game = q.get('game') || (room ? 'mafia' : '');
  document.body.className = 'landing';
  UI.ambience('dusk');
  const back = '<a class="link" href="./">← All games</a>';
  const joinForm = () => `<form id="j"><input id="c" maxlength="5" placeholder="Room code" autocomplete="off" required><button class="btn ghost">Join</button></form>${back}`;
  const howto = '<button class="btn ht-open ht-inline"><span class="ht-en">▶ Watch how to play</span><span class="ht-ko">▶ 게임 방법 보기</span></button>'
    + `<a class="btn ghost demo-link" href="demo.html?game=${game}"><span class="ht-en">🤖 Test with bots</span><span class="ht-ko">🤖 봇으로 테스트</span></a>`;
  const wire = () => document.getElementById('j').onsubmit = e => { e.preventDefault(); location.search = `?game=${game}&join=` + encodeURIComponent(document.getElementById('c').value.trim()); };

  if (game === 'spyfall') {
    document.title = 'Spyfall';
    if (room) return Spy.join(room);
    app().innerHTML = `<main class="home enter"><img class="spy-art" src="images/spy/landing.jpg" alt="" onerror="this.remove()"><h1 class="title">SPY<br><span>FALL</span></h1><p class="note">Everyone knows where you are. Except one.</p>
      <button class="btn big" id="host">🕵️ Host a game</button>${howto}${Spy.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    document.getElementById('host').onclick = () => { UI.stayAwake(); Spy.host(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Spy.host(true);
    return wire();
  }
  if (game === 'fake') {
    document.title = 'Fake Artist';
    if (room) return Fake.join(room);
    app().innerHTML = `<main class="home enter"><i class="spy-art fa-landing"></i><h1 class="title">FAKE<br><span>ARTIST</span></h1><p class="note">Goes to New York. One of you is bluffing.</p>
      <button class="btn big" id="host">🎨 Host a game</button>${howto}${Fake.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    document.getElementById('host').onclick = () => { UI.stayAwake(); Fake.host(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Fake.host(true);
    return wire();
  }
  if (game === 'boom') {
    document.title = 'Two Rooms and a Boom';
    if (room) return Boom.join(room);
    app().innerHTML = `<main class="home enter"><div id="art" class="spy-art"></div><h1 class="title">TWO ROOMS<br><span>AND A BOOM</span></h1><p class="note">Keep the President away from the Bomber. 6–20 players.</p>
      <button class="btn big" id="host">💣 Host a game</button>${howto}${Boom.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    Boom.landing(() => document.getElementById('art'));
    document.getElementById('host').onclick = () => { UI.stayAwake(); Boom.host(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Boom.host(true);
    return wire();
  }
  if (game === 'poker') {
    document.title = 'Texas Hold’em';
    if (room) return Poker.join(room);
    app().innerHTML = `<main class="home enter"><div id="art" class="spy-art"></div><h1 class="title">TEXAS<br><span>HOLD’EM</span></h1><p class="note">Best poker face wins. 2–10 players.</p>
      <button class="btn big" id="host">🃏 Host a game</button>${howto}${Poker.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    Poker.landing(() => document.getElementById('art'));
    document.getElementById('host').onclick = () => { UI.stayAwake(); Poker.host(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Poker.host(true);
    return wire();
  }
  if (game === 'coyote') {
    document.title = 'Coyote Chaos';
    if (room) return Coyote.join(room);
    app().innerHTML = `<main class="home enter"><div id="art" class="spy-art"></div><h1 class="title">COYOTE<br><span>CHAOS</span></h1><p class="note">Stomp, stomp, don’t mess up! 3–10 players.</p>
      <button class="btn big" id="host">🐺 Host a game</button>${howto}${Coyote.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    Coyote.landing(() => document.getElementById('art'));
    document.getElementById('host').onclick = () => { UI.stayAwake(); Coyote.host(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Coyote.host(true);
    return wire();
  }
  if (game === 'hues') {
    document.title = 'Hues and Clues';
    if (room) return Hues.join(room);
    app().innerHTML = `<main class="home enter"><div id="art" class="spy-art"></div><h1 class="title">HUES<br><span>&amp; CLUES</span></h1><p class="note">One word. 480 colours. Good luck! 3–10 players.</p>
      <button class="btn big" id="host">🎨 Host a game</button>${howto}${Hues.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    Hues.landing(() => document.getElementById('art'));
    document.getElementById('host').onclick = () => { UI.stayAwake(); Hues.host(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Hues.host(true);
    return wire();
  }
  if (game === 'cave') {
    document.title = 'Caveman Poets';
    if (room) return Cave.join(room);
    app().innerHTML = `<main class="home enter"><div id="art" class="spy-art"></div><h1 class="title">CAVEMAN<br><span>POETS</span></h1><p class="note">Me talk small. You guess big. 4–12 players.</p>
      <button class="btn big" id="host">🦣 Host a game</button>${howto}${Cave.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    Cave.landing(() => document.getElementById('art'));
    document.getElementById('host').onclick = () => { UI.stayAwake(); Cave.host(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Cave.host(true);
    return wire();
  }
  if (game === 'chain') {
    document.title = 'Chain Reaction';
    if (room) return Chain.join(room);
    app().innerHTML = `<main class="home enter"><div id="art" class="spy-art"></div><h1 class="title">CHAIN<br><span>REACTION</span></h1><p class="note">Remember it all. You don’t know which colour is yours. 4–12 players.</p>
      <button class="btn big" id="host">🔗 Host a game</button>${howto}${Chain.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    Chain.landing(() => document.getElementById('art'));
    document.getElementById('host').onclick = () => { UI.stayAwake(); Chain.host(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Chain.host(true);
    return wire();
  }
  if (game === 'bomb') {
    document.title = 'Bomb Squad';
    if (room) return Bomb.join(room);
    app().innerHTML = `<main class="home enter"><div id="art" class="spy-art"></div><h1 class="title">BOMB<br><span>SQUAD</span></h1><p class="note">Keep talking, or everybody explodes! 2–16 players.</p>
      <button class="btn big" id="host">💣 Host a game</button>${howto}${Bomb.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    Bomb.landing(() => document.getElementById('art'));
    document.getElementById('host').onclick = () => { UI.stayAwake(); Bomb.host(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Bomb.host(true);
    return wire();
  }
  if (game === 'tick') {
    document.title = 'Tick.. Tock.. Boom!!';
    if (room) return Tick.join(room);
    app().innerHTML = `<main class="home enter"><div id="art" class="spy-art"></div><h1 class="title">TICK.. TOCK..<br><span>BOOM!!</span></h1><p class="note">One team. Lots of wires. Don’t cut the red one! 2–8 players.</p>
      <button class="btn big" id="host">⏰ Host a game</button>${howto}${Tick.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    Tick.landing(() => document.getElementById('art'));
    document.getElementById('host').onclick = () => { UI.stayAwake(); Tick.host(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Tick.host(true);
    return wire();
  }
  if (game === 'block') {
    document.title = 'Block Rush';
    if (room) return Block.join(room);
    app().innerHTML = `<main class="home enter"><div id="art" class="spy-art"></div><h1 class="title">BLOCK<br><span>RUSH</span></h1><p class="note">Two boards, one big pile-up. 2 or 4–8 players.</p>
      <button class="btn big" id="host">🧱 Host a game</button>${howto}${Block.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    Block.landing(() => document.getElementById('art'));
    document.getElementById('host').onclick = () => { UI.stayAwake(); Block.host(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Block.host(true);
    return wire();
  }
  if (game === 'maze') {
    document.title = 'Coded Maze';
    if (room) return Maze.join(room);
    app().innerHTML = `<main class="home enter"><div id="art" class="spy-art"></div><h1 class="title">CODED<br><span>MAZE</span></h1><p class="note">Type the codes. Spring the traps. Escape first! 2–12 players.</p>
      <button class="btn big" id="host">💾 Host a game</button>${howto}${Maze.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    Maze.landing(() => document.getElementById('art'));
    document.getElementById('host').onclick = () => { UI.stayAwake(); Maze.host(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Maze.host(true);
    return wire();
  }
  if (game === 'police') {
    document.title = 'Police Description';
    if (room) return Police.join(room);
    document.body.classList.add('police-title');
    app().innerHTML = `<main class="home enter"><div id="art" class="spy-art"></div><h1 class="title">POLICE<br><span>DESCRIPTION</span></h1><p class="note">One describes. Everyone draws. Who caught the likeness? 2–12 players.</p>
      <button class="btn big" id="host">🚓 Host a game</button>${howto}${Police.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    Police.landing(() => document.getElementById('art'));
    document.getElementById('host').onclick = () => { UI.stayAwake(); Police.host(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Police.host(true);
    return wire();
  }
  if (game === 'mafia') {
    app().innerHTML = '<main class="splash"><p class="loading-text">Loading the town…</p><div class="bar"><i></i></div></main>';
    await Promise.race([Art.preload(), new Promise(r => setTimeout(r, 6000))]);
    if (room) return Player.start(room);
    app().innerHTML = `<main class="home enter">${Art.html('landing', 'hero float')}<h1 class="title">MAFIA<br><span>NIGHT</span></h1><p class="note">Trust no one. Not even your mum.</p>
      <button class="btn big" id="host">🎩 Host a game</button>${howto}${Host.hasSaved() ? '<button class="btn ghost" id="resume">Resume my last room</button>' : ''}${joinForm()}</main>`;
    document.getElementById('host').onclick = () => { UI.stayAwake(); Host.start(false); };
    const r = document.getElementById('resume'); if (r) r.onclick = () => Host.start(true);
    return wire();
  }
  document.title = 'Family Game Night';
  app().innerHTML = `<main class="home enter"><h1 class="title">FAMILY<br><span>GAME NIGHT</span></h1><p class="note">Pick tonight’s game.</p><div class="langpick"><button data-lang="en">English</button><button data-lang="ko">한국어</button></div><div class="games">
    <a class="game" href="?game=mafia"><img src="images/logo.jpg" alt=""><h2>Mafia</h2><p>Secret roles · 4+ players</p></a>
    <a class="game" href="?game=spyfall"><em>🕵️</em><img class="spy-art" src="images/spy/landing.jpg" alt="" onload="this.previousElementSibling.remove()" onerror="this.remove()"><h2>Spyfall</h2><p>Find the spy · 3–12 players</p></a>
    <a class="game" href="?game=fake"><i class="tile fa-landing"></i><h2>Fake Artist</h2><p>Draw and bluff · 3–12 players</p></a>
    <a class="game" href="?game=boom"><i class="tile boom-tile"></i><h2>Two Rooms and a Boom</h2><p>Two teams, two rooms · 6–20 players</p></a>
    <a class="game" href="?game=poker"><i class="tile poker-tile"></i><h2>Texas Hold’em</h2><p>Chips and bluffs · 2–10 players</p></a>
    <a class="game" href="?game=coyote"><i class="tile coyote-tile"></i><h2>Coyote Chaos</h2><p>Stomp, clap, remember · 3–10 players</p></a>
    <a class="game" href="?game=hues"><i class="tile hues-tile"></i><h2>Hues and Clues</h2><p>Guess the colour · 3–10 players</p></a>
    <a class="game" href="?game=cave"><i class="tile cave-tile"></i><h2>Caveman Poets</h2><p>Small words, big laughs · 4–12 players</p></a>
    <a class="game" href="?game=chain"><i class="tile chain-tile"></i><h2>Chain Reaction</h2><p>Colour memory under pressure · 4–12 players</p></a>
    <a class="game" href="?game=bomb"><i class="tile bomb-tile"></i><h2>Bomb Squad</h2><p>Talk fast, don’t explode · 2–16 players</p></a>
    <a class="game" href="?game=tick"><i class="tile tick-tile"></i><h2>Tick.. Tock.. Boom!!</h2><p>Cut wires together · 2–8 players</p></a>
    <a class="game" href="?game=block"><i class="tile block-tile"></i><h2>Block Rush</h2><p>Stack and shove · 2 or 4–8 players</p></a>

    <a class="game" href="?game=maze"><i class="tile maze-tile"></i><h2>Coded Maze</h2><p>Team code race · 2–12 players</p></a>
    <a class="game" href="?game=police"><i class="tile police-tile"></i><h2>Police Description</h2><p>Describe and draw · 2–12 players</p></a></div></main>`;
})();
