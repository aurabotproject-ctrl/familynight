/* "How to play" animations. Opens only when someone presses the button.
   To change the wording, edit the SCENES lists below: each scene is [picture, English, Korean]. */
(function () {
  const q = new URLSearchParams(location.search);
  const game = q.get('game') || (q.get('join') ? 'mafia' : '');

  /* ---------- picture pieces ----------
     Every picture is drawn on a 100 x 76 board. x, y and w are board units, d is the delay in seconds. */
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const at = (x, y, w, inner, cls = 'pop', d = 0, style = '') =>
    `<div class="ht-a ${cls}" style="left:${x}em;top:${y}em;width:${w}em;--d:${d}s;${style}">${inner}</div>`;
  const pic = (src, x, y, w, d = 0, cls = 'pop') => at(x, y, w, `<img class="ht-card" src="images/${src}" alt="">`, cls, d);
  const emo = (e, x, y, size, d = 0, cls = 'pop') => at(x, y, size, `<span class="ht-emo" style="font-size:${size * .8}em">${e}</span>`, cls, d);
  const tag = (text, x, y, w, d = 0, color = '', cls = 'pop') => at(x, y, w, `<div class="ht-tag ${color}">${text}</div>`, cls, d);
  const big = (text, x, y, w, d = 0, cls = 'stamp') => at(x, y, w, `<div class="ht-big">${text}</div>`, cls, d);
  const half = (sheet, bottom, x, y, w, d = 0, cls = 'pop') =>
    at(x, y, w, `<i class="ht-half" style="background-image:url(images/${sheet});background-position:0 ${bottom ? 100 : 0}%"></i>`, cls, d);
  const phone = (x, y, w, inner, d = 0, cls = 'rise') => at(x, y, w, `<div class="ht-phone">${inner}</div>`, cls, d);
  const qr = () => `<svg class="ht-qr" viewBox="0 0 9 9"><rect width="9" height="9" fill="#fff"/><path fill="#160b2e" d="M1 1h3v3H1zM5 1h3v3H5zM1 5h3v3H1zM5 5h1v1H5zM7 5h1v2H7zM5 7h2v1H5zM6 6h1v1H6z"/><path fill="#fff" d="M2 2h1v1H2zM6 2h1v1H6zM2 6h1v1H2z"/></svg>`;
  const tv = (x, y, w, inner, d = 0) => at(x, y, w, `<div class="ht-tv">${inner}</div>`, 'pop', d);

  /* Characters with a face hole, from your own art sheets. A cartoon face fills the hole. */
  const FACES = ['😀', '😄', '😊', '🙂', '😁', '😎', '🤓', '😋'];
  const SHEETS = {
    spy: { url: 'images/spy/bodies.jpg', ratio: '1/1.33', y: [37, 32, 36, 34, 32, 35, 32, 31], size: 46 },
    fake: { url: 'images/fake/bodies.png', ratio: '3/4', y: [39, 39, 39, 40, 38, 39, 38, 39], size: 47 },
    boom: { url: 'images/boom/roles.webp', ratio: '3/4', y: [36, 36, 36, 36, 36, 36, 36, 36], size: 47 },
    poker: { url: 'images/poker/lobby.webp', ratio: '3/4', y: [42, 44, 43, 43, 36, 37, 38, 39], size: 48 },
    hues: { url: 'images/hues/lobby.webp', ratio: '3/4', y: [35, 35, 35, 35, 35, 35, 35, 35], size: 50 }
  };
  function who(kind, i, x, y, w, d = 0, cls = 'pop', face = FACES[i]) {
    const s = SHEETS[kind];
    return at(x, y, w, `<span class="ht-who" style="aspect-ratio:${s.ratio}"><em style="top:${s.y[i]}%;width:${s.size}%;height:auto;font-size:${w * s.size / 100 * .92}em">${face}</em><i style="background-image:url(${s.url});background-position:${(i % 4) * 100 / 3}% ${i < 4 ? 0 : 100}%"></i></span>`, cls, d);
  }

  /* Little playing cards for the poker pictures: 'As Kh', '?' is face down. */
  const hand = (cards, x, y, w, d = 0, cls = 'pop') => at(x, y, w, `<span class="ht-hand">${cards.split(' ').map(c => c === '?' ? '<i class="bk"></i>' : `<i class="${'hd'.includes(c[1]) ? 'r' : ''}">${c[0] === 'T' ? '10' : c[0]}<u>${{ s: '♠', h: '♥', d: '♦', c: '♣' }[c[1]]}</u></i>`).join('')}</span>`, cls, d);
  const ranks = (list, from) => list.map(([en, ko, cards], i) => tag(`${from + i}. ` + L(en, ko), 3, 3 + i * 14.5, 44, i * .5, i ? '' : 'gold') + hand(cards, 50, 2 + i * 14.5, 47, i * .5 + .2)).join('');

  const scanScene = url => tv(6, 6, 52, `<b>${L('Scan to join', 'QR을 찍고 참가')}</b>${qr()}`) +
    phone(68, 12, 24, `<span class="ht-scan">${qr()}<i></i></span><b>${url}</b>`, .5) + emo('👉', 56, 34, 11, 1, 'nudge');
  const photoScene = () => phone(36, 3, 28, `<span class="ht-face">😄</span><b>✏️</b><div class="ht-input">${L('Grandma', '할머니')}</div><div class="ht-btn">${L('Join game', '게임 참가')}</div>`) +
    at(33, 8, 34, '<div class="ht-flash"></div>', 'flash', 1) + emo('✅', 68, 48, 13, 1.8);
  /* A phone whose secret appears only while the button is held. */
  const holdPhone = (x, secret, d = 0) => phone(x, 3, 28,
    `<div class="ht-peek"><span class="ht-cover">❓</span><span class="ht-secret">${secret}</span></div><div class="ht-btn ht-press">👁 ${L('Hold', '누르기')}</div>`, d) +
    emo('👆', x + 15, 56, 12, .4, 'press');

  /* The line drawing for Fake Artist: one stroke per pen. */
  const STROKES = [['#e5243b', 'M14 58 H70 q14 0 14 -18'], ['#1d6fe0', 'M62 46 C70 12 22 6 20 34 C18 58 54 58 54 38'], ['#1a9e55', 'M54 38 C52 22 32 24 33 36 C34 46 46 44 44 36'],
    ['#7b2cbf', 'M84 40 C92 38 90 22 92 16'], ['#f57c00', 'M80 39 C78 30 72 24 74 16'], ['#111', 'M76 46 q4 5 9 0']];
  const paper = (n, x = 14, y = 4, w = 72, stagger = 1) => at(x, y, w, `<svg class="ht-paper" viewBox="0 0 100 66">${STROKES.slice(0, n).map(([c, p], i) =>
    `<path d="${p}" stroke="${c}" pathLength="1" style="animation-delay:${(.4 + i * stagger).toFixed(2)}s"/>`).join('')}</svg>`, 'fade');

  /* ---------- the games ---------- */
  const GAMES = {
    mafia: {
      en: 'Mafia', ko: '마피아', scenes: [
        [() => pic('logo.jpg', 6, 8, 32) + pic('role-civilian.jpg', 44, 10, 24, .5) + emo('⚔️', 68, 30, 9, .9) + pic('role-mafia.jpg', 76, 10, 22, 1.2) + tag(L('Town', '시민 팀'), 44, 50, 24, 1.5, 'blue') + tag(L('Mafia', '마피아'), 76, 50, 22, 1.7, 'red'),
          'Mafia is a secret-role game. The Town tries to find the Mafia. The Mafia tries not to get caught.',
          '마피아는 비밀 역할 게임이에요. 시민 팀은 마피아를 찾고, 마피아는 들키지 않아야 해요.'],
        [() => scanScene(L('Your name', '내 이름')) + tag(L('4+ players and 1 narrator', '참가자 4명 이상 + 사회자 1명'), 6, 62, 56, 1.4, 'gold'),
          'The narrator hosts on the big screen and does not play. Everyone else scans the code and types a name. You need 4 or more players for 1 Mafia, 6 or more for 2 (one extra if the first vote waits until after night 2).',
          '사회자는 큰 화면에서 방을 만들고, 게임에는 참여하지 않아요. 나머지는 QR 코드를 찍고 이름을 입력하세요. 마피아 1명은 4명 이상, 2명은 6명 이상이 필요해요. (첫 투표를 둘째 밤 이후로 하면 1명 더 필요해요.)'],
        [() => holdPhone(36, '<img class="ht-card" src="images/role-investigator.jpg" alt="">') + emo('🤫', 10, 24, 18, .8) + emo('🙈', 72, 24, 18, 1.1),
          'Hold the button to see your secret role. Let go to hide it. Never show anyone!',
          '버튼을 누르고 있으면 내 비밀 역할이 보여요. 손을 떼면 숨겨져요. 아무에게도 보여주지 마세요!'],
        [() => ['mafia', 'medic', 'investigator', 'civilian'].map((r, i) => pic(`role-${r}.jpg`, 2 + i * 24.5, 4, 22, i * .9) +
          tag([L('Mafia', '마피아'), L('Medic', '의료진'), L('Investigator', '탐정'), L('Civilian', '시민')][i], 2 + i * 24.5, 39, 22, i * .9 + .3, ['red', 'green', 'gold', 'blue'][i]) +
          emo(['🔪', '🩹', '🔍', '🗳️'][i], 7 + i * 24.5, 50, 12, i * .9 + .5)).join(''),
          'Mafia: removes someone at night. Medic: saves someone. Investigator: checks if someone is Mafia. Civilians: no night power, just sharp eyes.',
          '마피아: 밤에 한 명을 제거해요. 의료진: 한 명을 살려요. 탐정: 한 명이 마피아인지 조사해요. 시민: 밤 능력은 없지만 잘 관찰해야 해요.'],
        [() => pic('night.jpg', 30, 2, 40) + emo('🌙', 8, 8, 16, .4, 'float') + emo('😴', 8, 36, 16, .8) + emo('😴', 76, 36, 16, 1) + big('💤', 72, 8, 20, 1.2, 'float'),
          'Night falls. Everyone closes their eyes. The narrator reads the script aloud and wakes one role at a time.',
          '밤이 됐어요. 모두 눈을 감아요. 사회자가 대본을 소리 내어 읽으며 역할을 한 명씩 깨워요.'],
        [() => pic('role-mafia.jpg', 6, 6, 30) + phone(46, 4, 26, `<b>${L('Who do you eliminate?', '누구를 제거할까요?')}</b><div class="ht-row">🧑 ${L('Dad', '아빠')}</div><div class="ht-row ht-pick">👧 ${L('Mia', '지아')}</div><div class="ht-row">👵 ${L('Grandma', '할머니')}</div>`, .4) + emo('🎯', 78, 24, 16, 2.2),
          'First the Mafia wake and silently pick someone on their phone. If there are two Mafia, they must pick the same person.',
          '먼저 마피아가 눈을 뜨고 휴대폰에서 조용히 한 명을 골라요. 마피아가 2명이면 같은 사람을 골라야 해요.'],
        [() => pic('role-medic.jpg', 5, 6, 30) + pic('saved.jpg', 40, 6, 30, 1) + tag(L('Self: once per game', '자기 자신: 게임당 1번'), 72, 14, 26, 1.8, 'green') + tag(L('Not the same person twice in a row', '같은 사람 연속 금지'), 72, 34, 26, 2.4, 'gold'),
          'Next the Medic picks someone to save. They may save themselves only once per game, and not the same person two nights in a row (unless the narrator turns that rule on).',
          '다음은 의료진이 살릴 사람을 골라요. 자기 자신은 게임당 한 번만 살릴 수 있고, 같은 사람을 이틀 연속 살릴 수 없어요. (사회자가 옵션을 켜면 가능해요.)'],
        [() => pic('role-investigator.jpg', 6, 6, 30) + emo('🔍', 38, 24, 16, .6, 'sweep') + tag('🔪 ' + L('MAFIA!', '마피아!'), 60, 18, 34, 1.6, 'red') + tag('✔ ' + L('Not Mafia', '마피아 아님'), 60, 34, 34, 2.4, 'green'),
          'Last, the Investigator checks one person. Their phone secretly says: Mafia, or not Mafia.',
          '마지막으로 탐정이 한 명을 조사해요. 휴대폰에 그 사람이 마피아인지 아닌지 몰래 알려줘요.'],
        [() => pic('morning.jpg', 5, 4, 32) + emo('📖', 41, 24, 18, .6) + pic('death.jpg', 63, 4, 32, 1.6, 'flip'),
          'Morning! The narrator tells a silly story about the night, then reveals who is out — or whether the Medic saved them.',
          '아침이에요! 사회자가 지난밤 이야기를 재미있게 들려준 뒤, 누가 탈락했는지 (또는 의료진이 살렸는지) 공개해요.'],
        [() => pic('vote.jpg', 6, 3, 36) + big(L('Who is it?', '누구야?'), 46, 12, 50, .5) + tag('🗳️ ' + L('Vote out loud', '소리 내어 투표'), 50, 36, 42, 1.2, 'gold') + tag('⚖️ ' + L('Hung vote: nobody goes', '동점이면 아무도 안 나가요'), 48, 50, 46, 2),
          'Day time: talk, accuse, bluff and vote. The narrator taps whoever was voted out. In a hung vote, nobody leaves. (If the first vote is set for after night 2, skip voting the first morning.)',
          '낮에는 토론하고, 의심하고, 속이고, 투표해요. 사회자가 탈락한 사람을 눌러요. 동점이면 아무도 나가지 않아요. (첫 투표를 둘째 밤 이후로 설정했다면 첫 아침에는 투표가 없어요.)'],
        [() => pic('death.jpg', 34, 2, 32) + emo('🤐', 8, 24, 20, .6) + emo('🚫', 72, 24, 20, 1),
          'If you are out, you are a ghost. No talking, no voting, no spoilers. Then night falls again.',
          '탈락하면 유령이 돼요. 말하기, 투표, 스포일러는 금지! 그리고 다시 밤이 찾아와요.'],
        [() => pic('win-town.jpg', 8, 2, 34) + pic('win-mafia.jpg', 58, 2, 34, 1.2) + tag(L('All Mafia out', '마피아 모두 탈락'), 6, 56, 38, .5, 'blue') + tag(L('Mafia ≥ everyone else', '마피아 수 ≥ 나머지'), 56, 56, 38, 1.7, 'red'),
          'The Town wins when every Mafia is out. The Mafia win when they are equal to, or outnumber, everyone else. Have fun!',
          '마피아가 모두 탈락하면 시민 팀 승리! 마피아 수가 나머지와 같거나 더 많아지면 마피아 승리! 재미있게 하세요!']
      ]
    },

    spyfall: {
      en: 'Spyfall', ko: '스파이폴', scenes: [
        [() => pic('spy/landing.jpg', 8, 4, 84) + big('🕵️ ❓', 30, 62, 40, 1),
          'Everyone knows where you are… except one person: the Spy! Find the Spy before the Spy finds out the place.',
          '모두가 장소를 알아요… 딱 한 명, 스파이만 빼고! 스파이가 장소를 알아내기 전에 스파이를 찾으세요.'],
        [() => scanScene('✏️ + ' + L('name', '이름')) + tag(L('3–12 players', '3–12명'), 12, 62, 40, 1.4, 'gold'),
          '3 to 12 players. Scan the code, draw your face and type your name. The host picks a round of 6, 8 or 10 minutes, and can add family places.',
          '3명에서 12명까지. QR 코드를 찍고 얼굴을 그리고 이름을 넣으세요. 방장은 라운드 시간(6, 8, 10분)을 고르고, 우리 가족 장소를 추가할 수도 있어요.'],
        [() => holdPhone(8, `<i class="ht-half" style="background-image:url(images/spy/locs-1.jpg);background-position:0 0"></i><b>${L('Pirate Ship', '해적선')}</b>`) +
          holdPhone(64, `<span class="ht-emo" style="font-size:12em">🕵️</span><b>${L('You are the SPY', '당신은 스파이')}</b>`, .6),
          'Hold to peek. Everyone sees the same place. One player only sees “You are the SPY”. Keep it secret!',
          '버튼을 눌러 몰래 확인하세요. 모두 같은 장소를 보지만, 한 명에게는 “당신은 스파이”만 보여요. 비밀로 하세요!'],
        [() => who('spy', 2, 8, 24, 24) + who('spy', 3, 68, 24, 24, .2) +
          tag(L('Is it cold where we are?', '여기 추워?'), 6, 6, 40, .6, 'bubble') + tag(L('Only if you forget your hat…', '모자 안 쓰면…'), 52, 6, 44, 2.2, 'bubble') + emo('➡️', 43, 36, 14, 3.4, 'nudge'),
          'The first player is named on the TV. They ask anyone a question about the place. Whoever answers asks the next question.',
          'TV에 첫 번째 질문자가 나와요. 아무에게나 장소에 대해 질문하세요. 대답한 사람이 다음 질문을 해요.'],
        [() => tag(L('“I was at the ship with my parrot!”', '“앵무새랑 배에 있었어!”'), 4, 8, 44, 0, 'bubble') + big('😬', 12, 30, 28, .8) + tag(L('Too obvious!', '너무 티 나요!'), 10, 58, 34, 1.2, 'red') +
          tag(L('“Um… it’s nice here.”', '“음… 여기 좋네.”'), 52, 8, 44, 1.8, 'bubble') + big('🤨', 60, 30, 28, 2.4) + tag(L('Too vague!', '너무 애매해요!'), 62, 58, 30, 2.8, 'gold'),
          'Tip: say enough to show you know the place, but not so much that the Spy can work it out. Very vague answers look suspicious!',
          '팁: 장소를 안다는 걸 보여줄 만큼만 말하세요. 너무 자세하면 스파이가 눈치채고, 너무 애매하면 의심받아요!'],
        [() => who('spy', 0, 40, 4, 22, 0, 'shake', '😰') + emo('👉', 18, 16, 16, .8, 'nudge') + emo('👈', 68, 16, 16, 1, 'nudge') + tag(L('Right → family wins', '맞으면 → 가족 승리'), 6, 56, 42, 1.8, 'green') + tag(L('Wrong → Spy wins', '틀리면 → 스파이 승리'), 52, 56, 42, 2.4, 'red'),
          'Think you found the Spy? Everyone else must agree, then tap them on the TV. Right: the family wins. Wrong: the Spy wins. You only get one accusation!',
          '스파이를 찾은 것 같나요? 지목된 사람 빼고 모두 동의하면 TV에서 그 사람을 누르세요. 맞으면 가족 승리, 틀리면 스파이 승리! 기회는 한 번뿐이에요.'],
        [() => phone(8, 3, 34, `<b>${L('Location list', '장소 목록')}</b><div class="ht-row">🏖️ ${L('Beach', '해변')}</div><div class="ht-row ht-pick">🏴‍☠️ ${L('Pirate Ship', '해적선')}</div><div class="ht-row">🎪 ${L('Circus', '서커스')}</div><div class="ht-row">🏫 ${L('School', '학교')}</div>`) +
          big('🕵️💡', 48, 10, 46, 1.8) + tag(L('Right → Spy wins', '정답 → 스파이 승리'), 50, 36, 42, 2.4, 'red') + tag(L('Wrong → family wins', '오답 → 가족 승리'), 50, 50, 42, 3, 'green'),
          'The Spy can guess the place at any time from the list on their phone. Guessing reveals the Spy and ends the round.',
          '스파이는 언제든 휴대폰의 장소 목록에서 정답을 추측할 수 있어요. 추측하는 순간 정체가 드러나고 라운드가 끝나요.'],
        [() => big('⏰ 0:00', 20, 8, 60) + tag(L('No agreement → Spy escapes', '의견이 안 모이면 → 스파이 탈출'), 16, 36, 68, 1.2, 'red') + tag('★ ' + L('Spy win +2 · Family win +1 each', '스파이 승리 +2 · 가족 승리 각 +1'), 12, 54, 76, 2, 'gold'),
          'When time runs out, vote. If you can’t all agree, the Spy escapes and wins. A winning Spy gets 2 points; otherwise everyone else gets 1.',
          '시간이 끝나면 투표하세요. 의견이 모이지 않으면 스파이가 탈출해서 이겨요. 스파이가 이기면 2점, 지면 나머지 모두 1점씩!']
      ]
    },

    fake: {
      en: 'Fake Artist', ko: '가짜 화가', scenes: [
        [() => half('fake/scenes.jpg', 1, 10, 4, 80) + big('🎨 ❓', 30, 63, 40, 1),
          'Everyone draws one picture together. But one of you is a Fake Artist who doesn’t know what it is!',
          '모두 함께 그림 하나를 그려요. 그런데 한 명은 무엇을 그리는지 모르는 가짜 화가예요!'],
        [() => scanScene('📸 + ' + L('name', '이름')) + emo('📱', 8, 58, 13, 1.2) + emo('🖍️', 24, 58, 13, 1.5) + tag(L('3–12 players', '3–12명'), 40, 61, 30, 1.8, 'gold'),
          '3 to 12 players. Scan, draw your face and join. No paper needed: you draw on your phone in your own colour, and the picture builds up on the TV.',
          '3명에서 12명까지. QR 코드를 찍고 얼굴을 그리고 참가하세요. 종이는 필요 없어요. 휴대폰에 내 색으로 그리면 TV에 그림이 쌓여요.'],
        [() => holdPhone(8, `<span class="ht-emo" style="font-size:10em">🐌</span><b>${L('Snail', '달팽이')}</b>`) + holdPhone(64, `<span class="ht-emo" style="font-size:10em">🤫</span><b>${L('You are the Fake', '당신은 가짜')}</b>`, .6) + tag(L('Category: Animals', '주제: 동물'), 37, 24, 26, 1.2, 'gold'),
          'Everyone sees the category. Hold the button to see the secret word. The Fake Artist sees no word, only the category.',
          '주제는 모두에게 보여요. 버튼을 누르고 있으면 비밀 단어가 보여요. 가짜 화가는 단어 없이 주제만 알아요.'],
        [() => paper(6) + who('fake', 0, 2, 50, 14, .2) + who('fake', 1, 84, 50, 14, .4) + emo('✏️', 44, 58, 12, .2, 'float'),
          'Take turns. On your phone, draw just ONE line (finger down to finger up), then tap Done, or Redo line to try again. Go around twice.',
          '차례가 되면 휴대폰에 선을 딱 하나만 그려요 (손가락을 대고 뗄 때까지). 완료를 누르거나, 다시 그리기를 누르세요. 모두 두 바퀴!'],
        [() => paper(3, 24, 4, 52, .2) + tag(L('Too clear: Fake learns the word', '너무 뚜렷하면 가짜가 눈치채요'), 4, 50, 44, 1.2, 'red') + tag(L('Too vague: you look fake', '너무 애매하면 가짜로 의심'), 52, 50, 44, 2, 'gold'),
          'Tip: draw enough to prove you know the word, but don’t make it easy. The Fake is watching and copying! No talking about the word.',
          '팁: 단어를 안다는 걸 보여주되 너무 쉽게 그리지 마세요. 가짜 화가가 보고 따라 해요! 단어를 말하면 안 돼요.'],
        [() => [0, 1, 2, 3].map(i => who('fake', i, 4 + i * 24, 20, 21, i * .2, i === 2 ? 'shake' : 'pop', i === 2 ? '😅' : FACES[i])).join('') +
          emo('🗳️', 55, 3, 12, 1.4, 'drop') + emo('🗳️', 58, 52, 12, 2, 'drop') + big('❓', 5, 52, 20, .8) + tag(L('Tie or wrong pick → Fake wins', '동점이거나 틀리면 → 가짜 승리'), 8, 66, 84, 2.6, 'red'),
          'Discuss, then vote on your phone for the Fake. If the votes tie, or point at the wrong person, the Fake Artist wins.',
          '토론한 뒤 휴대폰으로 가짜 화가에게 투표하세요. 동점이거나 다른 사람을 지목하면 가짜 화가의 승리예요.'],
        [() => who('fake', 2, 8, 12, 26, 0, 'shake', '😮') + tag(L('Caught!', '들켰다!'), 8, 52, 26, .6, 'red') + phone(46, 6, 30, `<b>${L('What was the word?', '단어가 뭐였을까요?')}</b><div class="ht-input ht-type">${L('Snail?', '달팽이?')}</div><div class="ht-btn">${L('Guess', '추측하기')}</div>`, .8) + big('✨', 78, 20, 20, 2.6),
          'Caught? There’s one last chance: the Fake types a guess. If it’s right (the host decides if it’s close enough), the Fake still wins!',
          '들켰나요? 마지막 기회가 있어요. 가짜 화가가 단어를 추측해요. 맞히면 (방장이 정답 인정 여부를 결정해요) 가짜 화가의 역전승!'],
        [() => big('🏆', 34, 4, 32) + tag(L('Fake wins: +2', '가짜 승리: +2점'), 10, 40, 36, 1, 'red') + tag(L('Artists win: +1 each', '화가 승리: 각 +1점'), 54, 40, 36, 1.5, 'blue'),
          'A winning Fake Artist gets 2 points. If the artists win, they get 1 point each. Then play another round!',
          '가짜 화가가 이기면 2점, 화가들이 이기면 각자 1점! 그리고 한 판 더!']
      ]
    },

    boom: {
      en: 'Two Rooms and a Boom', ko: '투 룸 앤 붐', scenes: [
        [() => who('boom', 0, 8, 10, 26) + big('⚡', 40, 26, 20, 1) + who('boom', 4, 66, 10, 26, .5) + tag(L('Blue: protect the President', '파랑: 대통령을 지켜라'), 3, 50, 44, 1.2, 'blue') + tag(L('Red: deliver the Bomber', '빨강: 폭탄범을 보내라'), 53, 50, 44, 1.6, 'red'),
          'Two teams, two rooms! Red wins if the Bomber ends the game in the same room as the President. Blue wins if they are kept apart.',
          '두 팀, 두 방! 게임이 끝날 때 폭탄범이 대통령과 같은 방에 있으면 빨강 팀 승리, 떨어져 있으면 파랑 팀 승리예요.'],
        [() => half('boom/rooms.jpg', 0, 3, 6, 44) + half('boom/rooms.jpg', 1, 53, 6, 44, .4) + tag(L('Room A', '방 A'), 10, 42, 30, .8, 'gold') + tag(L('Room B', '방 B'), 60, 42, 30, 1, 'blue') + emo('📺', 43, 52, 14, 1.4) + tag(L('6–20 players', '6–20명'), 30, 67, 40, 1.8),
          '6 to 20 players in two separate rooms (or two ends of the house). Put the TV where both rooms can hear it. Scan, draw your face and join.',
          '6명에서 20명까지, 방 두 개(또는 집의 양쪽 끝)로 나눠요. TV는 두 방에서 모두 들리는 곳에 두세요. QR 코드를 찍고 얼굴을 그려 참가하세요.'],
        [() => holdPhone(36, `<span class="ht-inner" style="background:#1657b8"><span class="ht-emo" style="font-size:9em">🎩</span><b>${L('President', '대통령')}</b></span>`) + emo('🤫', 10, 22, 18, .8) + tag(L('Playing cards work too', '트럼프 카드도 가능'), 68, 30, 30, 1.6, 'gold'),
          'The app deals secret roles and sends you to a room. Hold the button to see your card. (You can also use real playing cards: the TV shows which ones.)',
          '앱이 비밀 역할을 나눠주고 방을 정해줘요. 버튼을 누르고 있으면 내 카드가 보여요. (진짜 트럼프 카드로도 할 수 있어요. TV가 어떤 카드인지 알려줘요.)'],
        [() => who('boom', 1, 4, 4, 22) + tag(L('Optional Doctor: must card share with the President, or Blue loses', '선택 의사: 대통령과 카드 공유를 못 하면 파랑 패배'), 2, 36, 28, .5, 'blue') +
          who('boom', 5, 38, 4, 22, 1) + tag(L('Engineer: must card share with the Bomber, or Red loses', '기술자: 폭탄범과 카드 공유를 못 하면 빨강 패배'), 36, 36, 28, 1.5, 'red') +
          who('boom', 3, 74, 4, 22, 2) + tag(L('Gambler: guesses who wins', '도박사: 승자 맞히기'), 72, 36, 26, 2.5),
          'Special roles: the Doctor (Blue) and the Engineer (Red) must each find their leader character. The Gambler joins if the numbers are uneven. Everyone else is a team Agent who helps.',
          '특별 역할: 의사(파랑)는 대통령을, 기술자(빨강)는 폭탄범을 꼭 찾아야 해요. 인원이 안 맞으면 도박사가 들어와요. 나머지는 자기 팀을 돕는 요원이에요.'],
        [() => who('boom', 2, 8, 12, 24) + who('boom', 6, 68, 12, 24, .3) + phone(36, 6, 13, '<span class="ht-inner" style="background:#1657b8">&nbsp;</span>', 1, 'slide-r') + phone(51, 6, 13, '<span class="ht-inner" style="background:#b01a45">&nbsp;</span>', 1, 'slide-l') + big('🤝', 38, 38, 24, 1.8) + tag(L('Show card (colour only: 11+ players)', '카드 공개 (색깔만은 11명 이상)'), 22, 62, 56, 2.4, 'gold'),
          'To “card share”, two players show each other their screens. Or show only your team colour. Talk, bluff and make friends!',
          '“카드 공유”는 두 사람이 서로 화면을 보여주는 거예요. 팀 색깔만 보여줄 수도 있어요. 대화하고, 속이고, 동맹을 맺으세요!'],
        [() => who('boom', 7, 36, 3, 28) + tag(L('Real team: BLUE', '진짜 팀: 파랑'), 4, 18, 30, .8, 'blue') + tag(L('Colour shows: RED', '보이는 색: 빨강'), 66, 18, 30, 1.4, 'red') + big('🥸', 40, 48, 20, 2),
          'Optional Spies (10+ players): their colour shows the OTHER team. So don’t trust a colour share too much!',
          '스파이(선택, 10명 이상): 색깔이 반대 팀으로 보여요. 그러니 색깔만 보고 믿지 마세요!'],
        [() => who('boom', 0, 30, 4, 22, 0, 'pop', '😎') + big('👑', 33, 0, 16, 1, 'drop') + emo('👉', 6, 20, 14, 1.4, 'nudge') + emo('👉', 14, 38, 14, 1.8, 'nudge') + emo('👈', 56, 30, 14, 2.2, 'nudge') + tag(L('More than half = new leader', '절반 넘게 = 새 리더'), 16, 62, 68, 2.6, 'gold'),
          'Each room has a leader, first picked by the app. To replace them, more than half of the room must point at the same new person (on their phones).',
          '방마다 리더가 있고, 처음엔 앱이 정해요. 방 사람의 절반이 넘게 휴대폰에서 같은 사람을 지목하면 리더가 바뀌어요.'],
        [() => half('boom/moments.jpg', 1, 27, 2, 46) + emo('➡️', 76, 14, 16, .6, 'nudge') + emo('⬅️', 8, 14, 16, .8, 'nudge') + tag('⏱ 3 → 2 → 1 ' + L('min', '분'), 30, 41, 40, 1.2, 'gold') +
          tag(L('Up to 10 players: 1 each time', '10명 이하: 매번 1명'), 4, 55, 44, 1.8) + tag(L('11+ players: 2, then 1, 1', '11명 이상: 2명, 1명, 1명'), 52, 55, 44, 2.4),
          'When the timer ends, each leader picks hostages to send to the other room (never themselves). There are 3 rounds of 3, 2 and 1 minutes, or choose 5 rounds. The screen always shows how many to send.',
          '시간이 끝나면 각 리더는 상대 방으로 보낼 인질을 골라요 (리더 자신은 안 돼요). 3분, 2분, 1분의 3라운드이고 5라운드도 고를 수 있어요. 보낼 인원은 화면에 항상 나와요.'],
        [() => big('✋', 40, 4, 20) + tag(L('Did the Doctor card share?', '의사가 카드 공유를 했나요?'), 14, 30, 72, .8, 'blue') + tag(L('Did the Engineer card share?', '기술자가 카드 공유를 했나요?'), 14, 46, 72, 1.6, 'red') + tag('💥 ' + L('Reveal!', '공개!'), 32, 63, 36, 2.6, 'gold'),
          'After the last swap, everyone freezes. Answer the Doctor and Engineer questions honestly (the Gambler places a bet), then press Reveal.',
          '마지막 교환이 끝나면 모두 멈춰요. 의사와 기술자 질문에 솔직히 답하고 (도박사는 승자를 고르고) 공개 버튼을 누르세요.'],
        [() => half('boom/endings.jpg', 0, 4, 4, 44) + half('boom/endings.jpg', 1, 52, 4, 44, 1.2) + tag(L('Same room + Engineer done: KABOOM, Red wins', '같은 방 + 기술자 성공: 쾅! 빨강 승리'), 4, 40, 44, .6, 'red') + tag(L('No boom + Doctor done: Blue wins', '폭발 없음 + 의사 성공: 파랑 승리'), 52, 40, 44, 1.8, 'blue') + tag(L('Both fail: nobody wins', '둘 다 실패: 승자 없음'), 26, 62, 48, 2.6),
          'Red wins if the Bomber is with the President and the Engineer succeeded. Otherwise Blue wins, if the Doctor succeeded. If neither happens, nobody wins!',
          '폭탄범이 대통령과 같은 방이고 기술자가 성공했으면 빨강 승리. 아니라면 의사가 성공했을 때 파랑 승리. 둘 다 아니면 승자 없음!']
      ]
    },
    poker: {
      en: 'Texas Hold’em', ko: '텍사스 홀덤', scenes: [
        [() => half('poker/moments.jpg', 0, 10, 2, 80) + tag(L('Play chips only', '게임용 칩만 써요'), 30, 66, 40, 1, 'gold'),
          'Win chips! Have the best five cards at the end, or make everyone else give up.',
          '칩을 따세요! 마지막에 가장 좋은 카드 5장을 갖거나, 다른 사람을 모두 포기시키면 이겨요.'],
        [() => scanScene('📸 + ' + L('name', '이름')) + tag(L('2–10 players', '2–10명'), 12, 62, 40, 1.4, 'gold'),
          '2 to 10 players. The TV is the table. Scan the code, draw your face onto a character and join. Your phone holds your cards and chips.',
          '2명에서 10명까지. TV가 포커 테이블이에요. QR 코드를 찍고 캐릭터에 내 얼굴을 넣고 참가하세요. 휴대폰에 내 카드와 칩이 있어요.'],
        [() => holdPhone(36, `<span class="ht-hand"><i>A<u>♠</u></i><i>K<u>♠</u></i></span><b>${L('Ace and King', '에이스와 킹')}</b>`) + emo('🤫', 10, 24, 18, .8) + emo('🙈', 72, 24, 18, 1.1),
          'You get 2 secret cards. Hold them to peek and let go to hide. The phone also tells you what hand you have.',
          '비밀 카드 2장을 받아요. 누르고 있으면 보이고, 떼면 숨겨져요. 지금 내 패가 무엇인지도 알려줘요.'],
        [() => who('poker', 0, 6, 6, 22) + who('poker', 3, 39, 6, 22, .4) + who('poker', 4, 72, 6, 22, .8) + tag('D · ' + L('Dealer', '딜러'), 4, 42, 26, .5) + tag('SB · ' + L('5 chips', '칩 5개'), 37, 42, 26, 1.2, 'blue') + tag('BB · ' + L('10 chips', '칩 10개'), 70, 42, 26, 1.9, 'red') + emo('➡️', 43, 54, 14, 2.6, 'nudge'),
          'Before the cards, two players put in “blinds” so there is something to win. The dealer button moves one seat every hand.',
          '카드를 받기 전에 두 사람이 “블라인드” 칩을 내요. 그래야 걸린 칩이 생겨요. 딜러 버튼은 판마다 한 칸씩 옮겨요.'],
        [() => phone(36, 2, 30, `<b>${L('Your turn!', '내 차례!')}</b><div class="ht-row">❌ ${L('Fold', '폴드')}</div><div class="ht-row">✔ ${L('Check / Call', '체크 / 콜')}</div><div class="ht-row ht-pick">⬆ ${L('Raise', '레이즈')}</div><div class="ht-row">🔥 ${L('All in', '올인')}</div>`) + emo('👉', 22, 34, 13, 1.4, 'nudge') + emo('🪙', 74, 30, 16, 2.2, 'drop'),
          'On your turn: fold to give up, check to pass for free, call to match the bet, raise to bet more, or go all in.',
          '내 차례에는: 폴드는 포기, 체크는 공짜로 넘기기, 콜은 따라가기, 레이즈는 더 걸기, 올인은 전부 걸기!'],
        [() => hand('As 7d 2c', 4, 14, 50, .3) + hand('Kh', 58, 14, 17, 1.6, 'flip') + hand('9s', 79, 14, 17, 2.8, 'flip') + tag(L('Flop', '플랍'), 14, 44, 30, .8, 'gold') + tag(L('Turn', '턴'), 57, 44, 19, 2, 'blue') + tag(L('River', '리버'), 78, 44, 19, 3.2, 'red') + tag(L('Bet after each one', '공개할 때마다 베팅'), 24, 62, 52, 3.8),
          'Then shared cards appear on the TV: three on the flop, one on the turn, one on the river. There is a betting round each time.',
          '그다음 TV에 공용 카드가 나와요. 플랍에 3장, 턴에 1장, 리버에 1장. 그때마다 베팅해요.'],
        [() => ranks([['Royal Flush', '로열 플러시', 'As Ks Qs Js Ts'], ['Straight Flush', '스트레이트 플러시', '9h 8h 7h 6h 5h'], ['Four of a Kind', '포카드', 'Qs Qh Qd Qc 3d'], ['Full House', '풀 하우스', 'Ks Kh Kd 7c 7s'], ['Flush', '플러시', 'Ad Jd 8d 6d 2d']], 1),
          'The five strongest hands: royal flush, straight flush, four of a kind, full house, and flush.',
          '가장 강한 족보 다섯 가지: 로열 플러시, 스트레이트 플러시, 포카드, 풀 하우스, 플러시.'],
        [() => ranks([['Straight', '스트레이트', 'Ts 9d 8c 7h 6s'], ['Three of a Kind', '트리플', '8s 8h 8d Kc 4s'], ['Two Pair', '투 페어', 'Js Jd 5c 5h 9s'], ['One Pair', '원 페어', 'As Ad 9c 6h 3s'], ['High Card', '하이 카드', 'As Jd 8c 5h 2s']], 6),
          'Then: straight, three of a kind, two pair, one pair, and high card. Tap “Hands” on your phone to see this list any time.',
          '그다음은 스트레이트, 트리플, 투 페어, 원 페어, 하이 카드. 휴대폰의 “족보” 버튼으로 언제든 다시 볼 수 있어요.'],
        [() => hand('As Ah', 30, 2, 40, .2) + hand('Ad 7c 7s 2h 9d', 14, 30, 72, .9) + big('✨', 4, 2, 18, 1.8) + tag(L('Full House!', '풀 하우스!'), 30, 62, 40, 2.2, 'gold'),
          'At the showdown you make the best five cards from your two plus the five on the table. Exact ties split the pot.',
          '쇼다운에서는 내 카드 2장과 테이블 카드 5장 중 가장 좋은 5장을 써요. 완전히 같으면 팟을 나눠요.'],
        [() => half('poker/moments.jpg', 1, 25, 1, 50) + big('🔥', 2, 10, 22, .6) + big('🔥', 76, 10, 22, .8) + tag(L('Main pot: everyone matched', '메인 팟: 모두가 낸 만큼'), 4, 44, 44, 1.4, 'green') + tag(L('Side pot: the extra', '사이드 팟: 초과분'), 52, 44, 44, 2, 'blue'),
          'All in with fewer chips? You can only win what you matched. Extra bets go into a side pot for the others.',
          '칩이 적은 상태로 올인하면, 내가 낸 만큼까지만 가져갈 수 있어요. 더 건 칩은 다른 사람들의 사이드 팟이 돼요.'],
        [() => half('poker/endings.jpg', 0, 4, 4, 44) + half('poker/endings.jpg', 1, 52, 4, 44, 1.2) + tag(L('Everyone folded? Show your bluff… or don’t', '모두 폴드? 뻥을 자랑하거나 숨기거나'), 8, 58, 84, 1.8, 'gold'),
          'Play as many hands as you like. When you are done, press Finish on the TV to crown the champion. Good luck!',
          '원하는 만큼 여러 판 하세요. 끝나면 TV에서 끝내기를 눌러 챔피언을 뽑아요. 행운을 빌어요!']
      ]
    }
  };

  const tile = (icon, x, y, w, d = 0, label = '', color = 'gold') => emo(icon, x + w * .2, y, w * .6, d) + (label ? tag(label, x, y + w * .7, w, d + .2, color) : '');
  GAMES.coyote = {
    en: 'Coyote Chaos', ko: '코요테 대소동', scenes: [
      [() => emo('🐺', 36, 6, 30, 0, 'float') + emo('👢', 6, 30, 18, .6, 'nudge') + emo('👏', 76, 30, 18, 1) + big(L('Stomp, stomp, GO!', '쿵, 쿵, 짝!'), 14, 56, 72, 1.3),
        'Coyote Chaos is a memory and rhythm game. Remember the moves, keep the beat and try not to laugh.',
        '코요테 대소동은 기억력과 박자 게임이에요. 동작을 외우고, 박자를 지키고, 웃음을 참아 보세요.'],
      [() => scanScene('📸 + ' + L('name', '이름')) + tag(L('3–10 players', '3–10명'), 12, 62, 40, 1.4, 'gold'),
        'Scan the code, put your face on a character and type your name. The host picks the card packs and the speed of the beat.',
        'QR 코드를 찍고, 캐릭터에 얼굴을 넣고 이름을 입력하세요. 방장이 카드 팩과 박자 속도를 골라요.'],
      [() => tile('1', 4, 16, 28, 0, L('Starts', '먼저')) + tile('2', 36, 16, 28, .7, L('Next', '다음')) + tile('3', 68, 16, 28, 1.4, L('Then…', '그다음'), 'red'),
        'The TV shows the cards, the playing order and who starts. Take turns, one card each, in your own time.',
        'TV에 카드, 순서, 먼저 하는 사람이 나와요. 자기 속도대로 한 장씩 차례로 해요.'],
      [() => tile('👢', 4, 16, 28, 0, L('Stomp', '쿵')) + tile('👢', 36, 16, 28, .7, L('Stomp', '쿵')) + tile('👏', 68, 16, 28, 1.4, L('Do your card!', '내 카드!'), 'red'),
        'Want more pressure? Turn on the beat: stomp, stomp, clap, and do one card on each clap. You can change the speed.',
        '더 긴장감 있게 하려면 박자를 켜세요. 쿵, 쿵, 짝! ‘짝’마다 카드 한 장. 속도도 바꿀 수 있어요.'],
      [() => tile('🐔', 4, 8, 28, 0, '1. ' + L('Grandma', '할머니')) + tile('💅', 36, 8, 28, 1, '2. ' + L('Dad', '아빠'), 'blue') + tile('🫰', 68, 8, 28, 2, '3. ' + L('Mia', '지아'), 'green') + emo('➡️', 43, 52, 14, 2.6, 'nudge'),
        'Go along the whole line, round and round the players. Tap any card on your phone to see what it means.',
        '플레이어가 돌아가며 줄 끝까지 해요. 휴대폰에서 카드를 누르면 설명이 나와요.'],
      [() => phone(36, 3, 28, `<b>${L('Pick 1 new card', '새 카드 1장 고르기')}</b><div class="ht-row">🐒</div><div class="ht-row ht-pick">🦖</div><div class="ht-row">🤫</div>`) + tag(L('Then choose where it goes', '그다음 넣을 곳 고르기'), 20, 66, 60, 1.6),
        'Made it through? Press Great Success!!! on the TV. The next player draws 3 cards, keeps 1, and places it on their phone.',
        '성공했나요? TV에서 ‘대성공!!!’을 누르세요. 다음 사람이 카드 3장 중 1장을 골라 휴대폰에서 원하는 곳에 넣어요.'],
      [() => tile('🐺', 6, 10, 38, 0, L('Coyote: changes the rules', '코요테: 규칙 바꾸기')) + tile('🎯', 56, 10, 38, 1.2, L('Attack: one player or card', '공격: 한 사람 또는 카드'), 'red'),
        'Coyote cards change the rules, like whispering every blue card. Attack cards stick to a player or a card, like doing it with T-Rex arms.',
        '코요테 카드는 규칙을 바꿔요 (예: 파랑 카드는 속삭이기). 공격 카드는 사람이나 카드에 붙어요 (예: 티라노 팔로 하기).'],
      [() => big('💔', 34, 4, 32) + tag('❤️❤️❤️', 6, 44, 26, .6) + tag('❤️❤️🖤', 37, 44, 26, 1.2) + tag('🖤🖤🖤 ' + L('OUT', '탈락'), 68, 44, 30, 1.8, 'red'),
        'Somebody got it wrong? Tap their name on the TV. They lose a life and the same line starts again. Lose all three and you are out.',
        '누가 틀렸나요? TV에서 그 이름을 누르세요. 목숨 하나를 잃고 같은 줄을 다시 해요. 3개를 다 잃으면 탈락!'],
      [() => emo('🏆', 34, 6, 32) + tag(L('Last one standing wins', '마지막 생존자 승리'), 4, 56, 44, .8, 'gold') + tag(L('Or play as one team', '또는 한 팀으로 협동'), 52, 56, 44, 1.4, 'blue'),
        'The last player standing wins. In team play you share 3 strikes and win by beating a long line together. Have fun!',
        '마지막까지 남은 사람이 승리! 협동 모드에서는 실수 3번을 함께 쓰고, 긴 줄을 같이 성공하면 승리해요. 재미있게 하세요!']
    ]
  };

  /* A small patch of the colour board. marks: [column, row, text] */
  const chips = (x, y, w, marks = [], framed = false, d = 0) => at(x, y, w, `<span class="ht-chips">${Array.from({ length: 35 }, (_, i) => `<i style="background:hsl(${190 + (i % 7) * 17} 75% ${78 - Math.floor(i / 7) * 11}%)"></i>`).join('')}${framed ? '<b class="ht-box"></b>' : ''}${marks.map(([c, r, t], i) => `<u style="left:${(c + .5) / 7 * 100}%;top:${(r + .5) / 5 * 100}%;animation-delay:${d + .5 + i * .5}s">${t}</u>`).join('')}</span>`, 'pop', d);
  GAMES.hues = {
    en: 'Hues and Clues', ko: '휴즈 앤 클루즈', scenes: [
      [() => chips(18, 2, 64) + pic('hues/mascot.webp', 1, 34, 24, .6, 'rise').replace('ht-card', 'ht-cut') + big('🎨', 80, 46, 18, .9) + tag(L('One word. 480 colours.', '단어 하나, 색깔 480개.'), 20, 62, 60, 1.2, 'gold'),
        'One player describes a secret colour with tiny clues. Everyone else tries to find it on the board.',
        '한 사람이 짧은 힌트로 비밀 색을 설명하고, 나머지는 판에서 그 색을 찾아요.'],
      [() => scanScene('📸 + ' + L('name', '이름')) + tag(L('3–10 players', '3–10명'), 12, 62, 40, 1.4, 'gold'),
        '3 to 10 players. The TV shows the colour board. Scan the code, put your face on a character and join. Your face becomes your marker!',
        '3명에서 10명까지. TV에 색깔 판이 나와요. QR 코드를 찍고 캐릭터에 얼굴을 넣고 참가하세요. 내 얼굴이 마커가 돼요!'],
      [() => holdPhone(36, '<span class="ht-inner" style="background:#d65db1"><b>H26</b></span>') + emo('🤫', 10, 24, 18, .8) + emo('🙈', 72, 24, 18, 1.1),
        'The clue giver picks 1 of 4 secret colours on their phone. Only they can see it.',
        '힌트를 주는 사람이 휴대폰에서 비밀 색 4개 중 1개를 골라요. 본인만 볼 수 있어요.'],
      [() => tag(L('“Flamingo!”', '“플라밍고!”'), 25, 8, 50, .2, 'bubble') + who('hues', 1, 38, 22, 24, .8, 'float') + tag(L('No colour names, letters or numbers', '색 이름, 글자, 숫자 금지'), 14, 62, 72, 1.6, 'red'),
        'First clue: ONE word, said out loud. No basic colour names like red or blue, no letters or numbers, and no pointing at things in the room.',
        '첫 번째 힌트는 한 단어! 빨강, 파랑 같은 기본 색 이름, 글자와 숫자, 방 안 물건 가리키기는 안 돼요.'],
      [() => chips(18, 4, 64, [[2, 1, '😀'], [4, 2, '😎'], [1, 3, '🤓']], false, .2) + tag(L('One marker each, no sharing squares', '한 명당 1개, 같은 칸 금지'), 16, 62, 68, 2, 'gold'),
        'Everyone else takes a turn placing a marker: tap the board on your phone, zoom in and choose a square.',
        '나머지는 차례대로 마커를 놓아요. 휴대폰에서 판을 누르고, 확대해서 칸을 고르세요.'],
      [() => tag(L('“Bubble gum”', '“풍선 껌”'), 25, 0, 50, .2, 'bubble') + chips(18, 14, 64, [[3, 2, '😀'], [3, 1, '😎'], [4, 3, '🤓']], false, .8) + tag(L('Or skip and score now', '또는 건너뛰고 바로 점수'), 22, 68, 56, 2.2),
        'Second clue: up to TWO words, or skip it. Then everyone places a second marker in reverse order. No “lighter” or “darker”!',
        '두 번째 힌트는 두 단어까지, 건너뛰어도 돼요. 그다음 반대 순서로 마커를 하나 더 놓아요. “더 밝게”, “더 진하게”는 금지!'],
      [() => chips(4, 4, 52, [[3, 2, '🎯'], [2, 1, '😀'], [5, 4, '😎']], true) + tag(L('Exact square: 3', '정확한 칸: 3점'), 60, 6, 38, .8, 'gold') + tag(L('Inside the frame: 2', '틀 안: 2점'), 60, 22, 38, 1.4, 'green') + tag(L('Just outside: 1', '틀 바로 바깥: 1점'), 60, 38, 38, 2, 'blue') + tag(L('Clue giver: 1 per marker in the frame', '힌트 준 사람: 틀 안 마커당 1점'), 14, 62, 72, 2.8),
        'Reveal! 3 points for the exact square, 2 inside the frame, 1 just outside. The clue giver gets 1 point for every marker inside the frame, or 2 with 3 players.',
        '공개! 정확한 칸은 3점, 틀 안은 2점, 바로 바깥은 1점. 힌트 준 사람은 틀 안의 마커 1개당 1점, 3명일 때는 2점이에요.'],
      [() => half('hues/moments.jpg', 1, 22, 1, 56) + tag(L('3–6 players: 2 clues each', '3–6명: 각자 2번'), 4, 56, 44, .8, 'gold') + tag(L('7–10 players: 1 each', '7–10명: 각자 1번'), 52, 56, 44, 1.4, 'blue'),
        'Take turns giving clues. The highest score wins, and a tie for first is played off. Have fun!',
        '돌아가며 힌트를 줘요. 점수가 가장 높은 사람이 승리, 동점이면 연장전! 재미있게 하세요!']
    ]
  };

  GAMES.police = {
    en: 'Police Description', ko: '몽타주 수사대', scenes: [
      [() => pic('police/title.webp', 10, 2, 80).replace('ht-card', 'ht-cut') + pic('police/01.webp', 34, 34, 32, .6, 'rise') + emo('🚓', 6, 46, 18, .9) + emo('✏️', 76, 46, 18, 1.1),
        'One player describes a suspect. Everyone else draws the face.',
        '한 사람이 용의자를 설명하고, 나머지는 얼굴을 그려요.'],
      [() => scanScene('✏️ + ' + L('name', '이름')) + tag(L('2–12 players', '2–12명'), 12, 62, 40, 1.4, 'gold'),
        '2 to 12 players. Scan the code, draw your own face, type your name and join.',
        '2명에서 12명까지. QR 코드를 찍고 내 얼굴을 그린 뒤 이름을 넣고 참가하세요.'],
      [() => phone(36, 3, 28, '<img class="ht-card" src="images/police/04.webp" alt="">') + emo('🤫', 10, 24, 18, .8) + emo('🙈', 72, 24, 18, 1.1),
        'Only the describer’s phone shows the suspect. Don’t let anyone see it!',
        '설명하는 사람의 휴대폰에만 용의자가 보여요. 아무에게도 보여주지 마세요!'],
      [() => tag(L('“A big orange moustache!”', '“커다란 주황색 콧수염!”'), 10, 4, 80, .2, 'bubble') + emo('🗣️', 8, 34, 20, .6) + emo('✏️', 40, 34, 20, 1.1, 'float') + emo('👂', 72, 34, 20, 1.6),
        'Describe the face out loud. Everyone else draws on their phone, and the drawings appear on the TV.',
        '얼굴을 말로 설명해요. 나머지는 휴대폰에 그리고, 그림은 TV에 나와요.'],
      [() => emo('🥈', 10, 22, 22, .6) + emo('🥇', 37, 8, 28, 1.2) + emo('🥉', 70, 28, 20, .2) + tag(L('1st: 3 points · 2nd: 2 · 3rd: 1', '1등 3점 · 2등 2점 · 3등 1점'), 12, 60, 76, 1.8, 'gold'),
        'The describer picks the closest drawings. Then someone else describes. Most points wins!',
        '설명한 사람이 가장 닮은 그림을 골라요. 다음엔 다른 사람이 설명해요. 점수가 가장 높으면 승리!']
    ]
  };

  /* Art is optional: until you add it, the emoji underneath shows instead. */
  const caveArt = (x, y, w, d = 0) => emo('🗿', x + w * .2, y + 4, w * .6, d) + at(x, y, w, '<img class="ht-cut" src="images/cave/mascot.webp" alt="" onload="this.parentElement.previousElementSibling.style.display=\'none\'" onerror="this.remove()">', 'rise', d);
  const mini = (got) => `<div class="ht-row ${got ? 'ht-pick' : ''}">1 · ${L('dog', '개')}</div><div class="ht-row">3 · ${L('hot dog stand', '개 산책')}</div>`;
  const pads = lit => `<span style="display:grid;grid-template-columns:1fr 1fr;gap:.6em;width:100%">${['#e5243b', '#1d6fe0', '#1a9e55', '#f2b705'].map((c, i) => `<i style="aspect-ratio:1;border-radius:1.2em;background:${c};opacity:${i === lit ? 1 : .35}"></i>`).join('')}</span>`;
  GAMES.chain = {
    en: 'Chain Reaction', ko: '연쇄 반응', scenes: [
      [() => scanScene('📸 + 🎭') + tag(L('4–12 players, 2 teams', '4–12명, 2팀'), 12, 62, 46, 1.4, 'gold'),
        'Scan the code, draw your face, pick a character and join. The TV puts you in Team Spark or Team Comet.',
        'QR 코드를 찍고 얼굴을 그린 뒤 캐릭터를 골라 참가하세요. 번개 팀이나 혜성 팀이 돼요.'],
      [() => at(30, 3, 40, pads(0)) + emo('👀', 8, 22, 18, .4) + tag(L('Remember it ALL', '전부 기억하기'), 22, 62, 56, 1, 'gold'),
        'The TV plays a colour pattern once. Everyone on the team has to remember the whole thing.',
        'TV가 색깔 패턴을 한 번 보여줘요. 팀 모두가 전부 기억해야 해요.'],
      [() => emo('😱', 36, 6, 28, .2, 'float') + tag(L('Grandma! Colour number 4?', '할머니! 4번째 색은?'), 14, 50, 72, 1, 'red'),
        'Then a random player is picked for each colour. Nobody knows which one will be theirs. No helping!',
        '그다음 색마다 누가 답할지 무작위로 골라요. 어떤 색이 내 차례인지 아무도 몰라요. 도와주기 금지!'],
      [() => tag('❤️❤️❤️', 28, 10, 44, .2, 'gold') + tag(L('Right: the link lights up', '정답: 고리에 불!'), 16, 34, 68, .8, 'green') + tag(L('Wrong: SNAP!', '오답: 끊어졌다!'), 24, 56, 52, 1.6, 'red'),
        'Light every link to complete the chain. One wrong colour snaps it and costs a life. Each team has two or three.',
        '모든 고리에 불을 켜면 성공! 한 번 틀리면 사슬이 끊기고 목숨을 잃어요. 팀마다 목숨은 두 개나 세 개.'],
      [() => tag('⏩', 8, 10, 40, 0.3, 'red') + tag('🎯', 52, 10, 40, 0.6, 'red') + tag('🌫️', 8, 30, 40, 0.9, 'red') + tag('👻', 52, 30, 40, 1.2, 'red') + tag('🛡️', 30, 50, 40, 1.5, 'green'),
        'Complete a chain to win a card: Speed Up, Pick the Victim, Fog or Decoy to use on the other team, or a Shield that protects you.',
        '사슬을 완성하면 카드를 얻어요. 빨리 감기, 지목하기, 안개, 미끼는 상대 팀에게 쓰고, 방패는 우리 팀을 지켜줘요.'],
      [() => tag(L('1 Echo', '1 메아리'), 6, 4, 40, 0.2, 'blue') + tag(L('2 Shuffle', '2 뒤섞기'), 54, 4, 40, 0.5, 'blue') + tag(L('3 Liar', '3 거짓말쟁이'), 6, 20, 40, 0.8, 'blue') + tag(L('4 Mirror', '4 거울'), 54, 20, 40, 1.1, 'blue') + tag(L('5 Ghost', '5 유령'), 6, 36, 40, 1.4, 'blue') + tag(L('6 Trap', '6 함정'), 54, 36, 40, 1.7, 'blue') + tag(L('7 Disguise', '7 변장'), 6, 52, 40, 2.0, 'blue') + tag(L('8 Blackout', '8 정전'), 54, 52, 40, 2.3, 'blue'),
        'Each level adds a colour and a new twist. When a team has no lives left at the end of a level, the other team wins.',
        '단계마다 색이 하나 늘고 새 규칙이 나와요. 한 단계가 끝났을 때 목숨이 없는 팀이 지고 상대 팀이 이겨요.']
    ]
  };
  GAMES.cave = {
    en: 'Caveman Poets', ko: '원시인 시인', scenes: [
      [() => caveArt(32, 2, 36) + emo('🦣', 6, 24, 20, .5, 'float') + emo('🔥', 76, 26, 18, .8) + tag(L('Me talk small. You guess big.', '말은 짧게, 정답은 크게!'), 14, 62, 72, 1.3, 'gold'),
        'Caveman Poets is a team word game. One Poet gives clues using only tiny words, and their team guesses before time runs out.',
        '원시인 시인은 팀 단어 게임이에요. 시인이 짧은 말로만 힌트를 주고, 팀원들은 시간 안에 맞혀요.'],
      [() => scanScene('📸 + ' + L('name', '이름')) + tag(L('4–12 players, 2 teams', '4–12명, 2팀'), 12, 62, 46, 1.4, 'gold'),
        'Scan the code, put your face on a character and join. The TV splits you into Team Glad and Team MAD. With an odd number, one person judges.',
        'QR 코드를 찍고 캐릭터에 얼굴을 넣고 참가하세요. TV가 기쁨 팀과 화남 팀으로 나눠요. 홀수면 한 명은 심판이에요.'],
      [() => phone(36, 3, 28, `<b>📜 ${L('Poet', '시인')}</b>${mini(false)}`) + emo('🤫', 10, 24, 18, .8) + emo('🙈', 72, 24, 18, 1.1),
        'Only the Poet and the Judge see the card. It has a word worth 1 point and a phrase worth 3.',
        '카드는 시인과 심판만 볼 수 있어요. 1점짜리 단어와 3점짜리 구절이 있어요.'],
      [() => tag(L('“Pet. It go woof!”', '“집. 멍! 함!”'), 20, 8, 60, .2, 'bubble') + emo('🗣️', 40, 30, 20, .6, 'float') + tag('✔ ' + L('pet', '집'), 10, 54, 24, 1.2, 'green') + tag('✘ ' + L('animal', '동물'), 62, 54, 30, 1.8, 'red'),
        'The Poet may only use words of one syllable. No gestures, no “sounds like”, no other languages, and no card words until your team says them.',
        '시인은 한 글자 말만 써요. 손짓, “비슷한 소리”, 다른 언어는 금지. 팀원이 말하기 전에는 카드의 단어도 금지!'],
      [() => phone(8, 3, 28, `<b>${L('YES! +1', '정답! +1')}</b>${mini(true)}`) + tag(L('Keep 1…', '1점 챙기기…'), 44, 18, 46, .8, 'blue') + tag(L('…or go for 3!', '…아니면 3점 도전!'), 44, 38, 46, 1.6, 'gold'),
        'Team got the word? Keep 1 point and draw a new card, or push on for the phrase and make it 3. You can also go straight for the phrase.',
        '팀이 단어를 맞혔나요? 1점을 챙기고 새 카드를 뽑거나, 구절까지 도전해 3점! 처음부터 구절을 노려도 돼요.'],
      [() => emo('🦴', 30, 6, 32, 0, 'nudge') + big(L('NO!', '안 돼!'), 22, 40, 56, .8) + tag(L('Other team +1', '상대 팀 +1'), 28, 64, 44, 1.6, 'red'),
        'Broke a rule? The Judge presses NO. The card is lost and the other team gets a point. Skipping a card also gives them a point. Bonk gently, or just shout!',
        '규칙을 어겼나요? 심판이 “안 돼!”를 눌러요. 그 카드는 잃고 상대 팀이 1점. 넘기기도 상대에게 1점이에요. 살살 콩, 아니면 말로만!'],
      [() => emo('⏳', 8, 14, 24) + emo('🏆', 62, 8, 30, .8) + tag(L('Teams take turns', '팀이 번갈아'), 6, 56, 42, 1, 'blue') + tag(L('Highest score wins', '높은 점수 승리'), 52, 56, 44, 1.6, 'gold'),
        'Teams take turns until everyone has been the Poet. The higher score wins, and a tie gets one more round. Have fun!',
        '모두가 시인을 할 때까지 팀이 번갈아 해요. 점수가 높은 팀이 승리, 동점이면 한 번 더! 재미있게 하세요!']
    ]
  };

  const bombArt = (x, y, w, d = 0, cls = 'pop') => emo('💣', x, y, w, d, cls);
  const page = (rows) => rows.map((r, i) => `<div class="ht-row ${i === 1 ? 'ht-pick' : ''}">${r}</div>`).join('');
  GAMES.bomb = {
    en: 'Bomb Squad', ko: '폭탄 해체반', scenes: [
      [() => bombArt(36, 4, 30, 0, 'float') + emo('⚡', 8, 16, 20, .5) + emo('🍜', 72, 16, 20, .8) + half('bomb/moments.jpg', false, 26, 34, 48, 1) + tag(L('Keep talking, or it goes BOOM!', '계속 말해요, 안 그러면 펑!'), 12, 62, 76, 1.3, 'gold'),
        'Bomb Squad is a talking game. Work together to defuse a silly bomb.',
        '폭탄 해체반은 말하기 게임이에요. 힘을 합쳐 우스꽝스러운 폭탄을 해체해요.'],
      [() => scanScene('📸 + ' + L('name', '이름')) + tag(L('2–16 players', '2–16명'), 12, 62, 46, 1.4, 'gold'),
        'Scan the code, put your face on a character and join. With 2 or 3 players you are one squad. With 4 or more, the TV splits you into Team Sparks and Team Noodles.',
        'QR 코드를 찍고 캐릭터에 얼굴을 넣고 참가하세요. 2~3명이면 한 팀, 4명 이상이면 TV가 번개 팀과 국수 팀으로 나눠요.'],
      [() => phone(10, 3, 28, `<b>✂️ ${L('Defuser', '해체 담당')}</b><span class="ht-face">💣</span><b>2:41</b>`) + phone(62, 3, 28, `<b>📖 ${L('Expert', '전문가')}</b>${page(['1 …', L('cut the 2nd', '2번째 자르기'), '3 …'])}`, .6) + emo('🙈', 42, 26, 16, 1.1) + tag(L('Experts: back to the TV!', '전문가는 TV를 등지고!'), 14, 62, 72, 1.8, 'red'),
        'The Defuser’s screen shows on the TV for everyone watching. Experts see only the manual and must face away from the TV. No peeking!',
        '해체 담당의 화면은 TV에 나와서 모두가 구경해요. 전문가는 설명서만 보고 TV를 등지고 앉아요. 훔쳐보기 금지!'],
      [() => tag(L('“Three wires: blue, red, white!”', '“선 세 개: 파랑, 빨강, 하양!”'), 8, 8, 70, .2, 'bubble') + emo('😰', 10, 30, 20, .5, 'float') + tag(L('“Cut the last one!”', '“마지막 선 잘라!”'), 24, 52, 62, 1.6, 'bubble') + emo('🤓', 72, 28, 20, 1.3, 'float'),
        'The Defuser describes what is there, and the Experts find the rule. Start with the serial number, batteries, lights and ports.',
        '해체 담당은 보이는 것을 말하고, 전문가는 규칙을 찾아요. 일련번호, 건전지, 표시등, 포트부터!'],
      [() => tag('🗣️ ' + L('Mum: wires', '엄마: 전선'), 16, 8, 68, .2, 'blue') + tag('🗣️ ' + L('Jun: button', '준: 버튼'), 16, 28, 68, 1, 'gold') + tag('🗣️ ' + L('Gran: symbols', '할머니: 기호'), 16, 48, 68, 1.8, 'green'),
        'Experts take turns. Each puzzle’s page goes to one person, and their phone tells them when it is their turn.',
        '전문가는 돌아가며 설명해요. 퍼즐마다 한 명이 설명서를 맡고, 차례가 되면 휴대폰이 알려줘요.'],
      [() => big('✖', 10, 10, 24, .2) + big('✖', 38, 10, 24, .8) + big('✖', 66, 10, 24, 1.4) + bombArt(38, 38, 24, 2) + tag(L('3 strikes = KABOOM', '실수 3번 = 펑!'), 22, 64, 56, 2.2, 'red'),
        'A wrong move is a strike and the clock speeds up. Three strikes, or running out of time, and it blows up in glitter.',
        '틀리면 실수 1번, 시계가 빨라져요. 실수 3번이나 시간 초과면 반짝이가 펑!'],
      [() => emo('🎉', 10, 12, 24) + emo('🏆', 60, 8, 30, .8) + tag(L('+1 each puzzle', '퍼즐마다 +1'), 6, 56, 42, 1, 'blue') + tag(L('Defused: +3 and time bonus', '성공: +3, 시간 보너스'), 50, 56, 46, 1.6, 'gold'),
        'Teams take turns, and the most points wins. A squad of 2 or 3 climbs as many levels as it can with 3 lives. Good luck!',
        '팀은 번갈아 하고 점수가 높은 팀이 승리. 2~3명은 목숨 3개로 최대한 높은 레벨에 도전해요. 행운을 빌어요!']
    ]
  };

  const wires = (list, y, d = 0) => at(4, y, 92, `<span style="display:flex;gap:.8em;justify-content:center">${list.split(' ').map(w => {
    const bg = { '?': '#2c3355', Y: '#ffd21f', R: '#e5243b' }[w[0]] || '#eaf3ff', cutIt = w.endsWith('!');
    return `<i style="font-style:normal;width:9em;height:15em;display:grid;place-items:center;border-radius:1.5em;border:.6em solid #0c0520;background:${bg};color:${w[0] === '?' || w[0] === 'R' ? '#fff' : '#1253b8'};${cutIt ? 'transform:translateY(2em) rotate(-8deg);box-shadow:0 0 0 .8em #3ddc97;' : ''}"><b style="font-size:5em">${w[0] === 'Y' || w[0] === 'R' ? '●' : w.replace('!', '')}</b></i>`;
  }).join('')}</span>`, 'pop', d);
  GAMES.tick = {
    en: 'Tick.. Tock.. Boom!!', ko: '째깍.. 째깍.. 펑!!', scenes: [
      [() => pic('tick/cover.webp', 22, 2, 56) + tag(L('Everyone is on ONE team', '모두가 한 팀'), 16, 62, 68, 1, 'gold'),
        'You are one bomb squad. Cut every wire together and you all win.',
        '여러분은 하나의 해체반이에요. 선을 모두 자르면 다 같이 승리!'],
      [() => scanScene('📸 + ' + L('name', '이름')) + tag(L('2–8 players', '2–8명'), 12, 62, 46, 1.4, 'gold'),
        'Scan the code, put your face on a character and join. The TV is the board. Your phone holds your wires.',
        'QR 코드를 찍고 캐릭터에 얼굴을 넣고 참가하세요. TV는 게임판, 휴대폰은 내 선이에요.'],
      [() => wires('1 3 4 4 7 9 11', 14) + tag(L('Only you can see these', '나만 볼 수 있어요'), 18, 46, 64, .8, 'blue') + tag(L('Small → big', '작은 수 → 큰 수'), 26, 60, 48, 1.4, 'gold'),
        'Your wires are sorted from small to big. That order is your biggest clue. First, everyone tags one blue wire so the team can see its number.',
        '선은 작은 수부터 순서대로 놓여요. 이 순서가 가장 큰 힌트! 먼저 모두가 파란 선 하나에 숫자표를 붙여요.'],
      [() => wires('? ? ? ? ? ?', 10) + emo('👉', 44, 34, 14, .8, 'nudge') + tag(L('“Is this a 7?”', '“이거 7이야?”'), 20, 56, 60, 1.4, 'bubble'),
        'Your turn, step by step. 1: tap one of your wires. 2: choose a teammate (skipped if there is only one). 3: tap their wire you think is the same number. 4: press the big button.',
        '내 차례 순서. 1: 내 선 하나를 누르기. 2: 동료 고르기 (한 명뿐이면 생략). 3: 같은 숫자라고 생각하는 동료의 선 누르기. 4: 큰 버튼 누르기.'],
      [() => wires('7! 7!', 6) + tag(L('Right: both are cut', '맞음: 둘 다 싹둑'), 8, 30, 84, .6, 'green') + tag(L('Wrong: the dial moves and a tag appears', '틀림: 다이얼 전진, 숫자표 공개'), 8, 46, 84, 1.3, 'gold') + tag(L('Red wire: BOOM!', '빨간 선: 펑!'), 8, 62, 84, 2, 'red'),
        'If you are right, both wires are cut. If you are wrong, the dial moves one step. Point at a red wire and it blows up at once.',
        '맞으면 두 선이 잘려요. 틀리면 다이얼이 한 칸 움직여요. 빨간 선을 가리키면 바로 펑!'],
      [() => wires('9! 9! Y! Y! R', 12) + tag(L('All yellows match each other', '노란 선끼리는 모두 같음'), 12, 46, 76, .8, 'gold') + tag(L('Hold all that are left? Cut alone', '남은 걸 다 가졌다면 혼자 자르기'), 8, 61, 84, 1.5, 'blue'),
        'Yellow wires all count as the same. If you hold every wire left of a number, cut them by yourself. If only red wires are left, just show them.',
        '노란 선은 모두 같은 것으로 쳐요. 남은 같은 숫자를 전부 가졌다면 혼자 잘라요. 빨간 선만 남으면 공개하세요.'],
      [() => emo('👃', 10, 10, 24) + emo('🧰', 62, 10, 24, .6) + tag(L('Double Sniffer: 2 wires, once', '더블 탐지기: 선 2개, 1번'), 8, 46, 84, 1, 'blue') + tag(L('Gadgets unlock as you cut', '자를수록 도구가 열려요'), 12, 61, 76, 1.6, 'gold'),
        'Everyone has one Double Sniffer. Team gadgets on the board unlock when two wires with their number have been cut.',
        '모두에게 더블 탐지기가 하나씩 있어요. 게임판의 도구는 그 숫자의 선 2개가 잘리면 열려요.'],
      [() => emo('🤫', 36, 6, 28) + tag(L('No talking about your wires!', '내 선 이야기 금지!'), 10, 48, 80, .8, 'red') + tag(L('8 missions to master', '미션 8개에 도전'), 22, 63, 56, 1.5, 'gold'),
        'No hints and no talking about your wires. Beat mission 1, then work up to the Grand Kaboom Exam. Good luck!',
        '힌트 금지, 내 선 이야기 금지! 미션 1부터 대폭발 졸업 시험까지 도전하세요. 행운을 빌어요!']
    ]
  };

  const sq = (c, x, y, w, d = 0, cls = 'pop') => at(x, y, w, `<i style="display:block;width:100%;aspect-ratio:1;border-radius:18%;background:${c}"></i>`, cls, d);
  const row = (colors, y, x = 10, w = 10, d = 0) => colors.map((c, i) => sq(c, x + i * w, y, w - 1, d + i * .08)).join('');
  const R_ = '#ff4d5e', O_ = '#ff9326', Y_ = '#ffe234', G_ = '#35d46a', C_ = '#2fd8ff';
  GAMES.block = {
    en: 'Block Rush', ko: '블록 러시', scenes: [
      [() => big('BLOCK RUSH', 8, 10, 84) + row([R_, R_, Y_, Y_, G_, G_, C_, C_], 46, 10, 10, .5) + tag(L('2 teams, 2 boards, all at once', '2팀, 게임판 2개, 동시에'), 14, 68, 72, 1.4, 'gold'),
        'Block Rush is a team stacking game. Two teams play on two boards at the same time.',
        '블록 러시는 팀 블록 쌓기 게임이에요. 두 팀이 두 게임판에서 동시에 해요.'],
      [() => scanScene('📸 + ' + L('name', '이름')) + tag(L('2 players, or 4–8 in teams', '2명, 또는 4~8명 팀전'), 12, 62, 46, 1.4, 'gold'),
        'Scan the code, put your face on a character and join. With 2 players you go head to head and full rows cross over by themselves. With 4 or more, each team has one pusher and everyone else takes turns dropping blocks.',
        'QR 코드를 찍고 캐릭터에 얼굴을 넣고 참가하세요. 2명이면 1대1이고 꽉 찬 줄은 저절로 넘어가요. 4명 이상이면 팀마다 밀기 담당 1명, 나머지는 차례대로 블록을 내려놓아요.'],
      [() => phone(36, 3, 28, `<b>${L('Next piece', '다음 블록')}</b><div class="ht-row">⟳</div><div class="ht-row">◀ ▶</div><div class="ht-row">▼ ⤓</div>`) + tag(L('Droppers take turns, one piece at a time', '블록 담당은 한 번에 하나씩 차례대로'), 10, 70, 80, 1, 'blue'),
        'Droppers take turns. Move, turn and drop your piece. When it lands, the next dropper gets the next one.',
        '블록 담당은 차례대로 해요. 블록을 옮기고, 돌리고, 내려놓아요. 착지하면 다음 사람이 다음 블록을 받아요.'],
      [() => row([C_, C_, C_, C_], 26, 8, 10) + row([Y_, Y_], 26, 52, 10, .6) + row([G_, G_], 26, 76, 10, 1) + tag(L('Each shape has its own colour', '모양마다 색이 달라요'), 14, 62, 72, 1.4, 'gold'),
        'Every shape has its own colour, so your team’s stack becomes a mix of colours.',
        '모양마다 색이 달라서 팀의 블록 더미는 여러 색이 섞여요.'],
      [() => row([R_, R_, Y_, Y_, Y_, G_, R_, R_], 30, 10, 10) + big('✨', 40, 48, 20, 1) + tag(L('Full rows stay put!', '꽉 찬 줄은 안 사라져요!'), 18, 70, 64, 1.4, 'red'),
        'In a team game a full row does not disappear. It glows and stays there, taking up space, until the pusher gets rid of it.',
        '팀 게임에서는 꽉 찬 줄이 사라지지 않아요. 밀기 담당이 치울 때까지 빛나면서 자리를 차지해요.'],
      [() => emo('▶️', 4, 22, 12, 0, 'nudge') + row([R_, R_, Y_, G_], 22, 20, 12) + row([R_, R_, Y_, G_], 50, 20, 12, 1) + tag(L('Tap the colours, left to right', '왼쪽부터 색 누르기'), 16, 70, 68, 1.8, 'gold'),
        'Pushers move an arrow up or down to the glowing row, then tap its colours from left to right. One mistake and you start again.',
        '밀기 담당은 화살표를 빛나는 줄로 옮긴 뒤, 왼쪽부터 색을 눌러요. 하나라도 틀리면 처음부터!'],
      [() => row([R_, Y_, G_], 28, 4, 9) + emo('➡️', 40, 26, 16, .8, 'nudge') + row([R_, Y_, G_], 28, 62, 9, 1.4) + tag(L('1 row pushed = 1 row for them', '1줄 밀면 상대에게 1줄'), 12, 52, 76, 1.8, 'red') + tag(L('Stack hits the top = you lose', '천장에 닿으면 패배'), 16, 68, 68, 2.4, 'blue'),
        'The pushed row lands at the bottom of the other team’s board, with one square missing. If your stack reaches the top, your team loses. Start building!',
        '밀어낸 줄은 상대 게임판 맨 아래로 가요. 한 칸은 비어 있어요. 블록이 천장에 닿으면 패배! 이제 공사를 시작하세요!']
    ]
  };

  /* Coded Maze */
  const term = (lines, x, y, w, d = 0) => at(x, y, w, `<div style="background:#06140d;border:.8em solid #1f7a4a;border-radius:3em;padding:3em 4em;color:#5cff9d;font:5.5em/1.35 VT323,'Nanum Gothic Coding',monospace;text-align:left;white-space:nowrap;font-size:3.6em">${lines.map(l => `<div>&gt; ${l}</div>`).join('')}</div>`, 'pop', d);
  GAMES.maze = {
    en: 'Coded Maze', ko: '코딩 미로', scenes: [
      [() => pic('maze/cover.webp', 22, 2, 56) + tag(L('Two teams, one maze, opposite ends', '두 팀, 한 미로, 양쪽 끝에서 출발'), 8, 62, 84, 1, 'gold'),
        'Two teams race through the same maze from opposite ends. The first traveller to reach the other side wins.',
        '두 팀이 같은 미로를 양쪽 끝에서 달려요. 반대편에 먼저 도착하면 승리!'],
      [() => scanScene('📸 + ' + L('name', '이름')) + tag(L('2–12 players', '2–12명'), 12, 62, 46, 1.4, 'gold'),
        'Scan the code, put your face on a character and pick a team. The TV shows the maze. Your phone is your computer.',
        'QR을 찍고 캐릭터에 얼굴을 넣고 팀을 고르세요. TV에는 미로, 휴대폰은 내 컴퓨터예요.'],
      [() => term(['forward.3', 'left', 'forward.5', 'back.2'], 20, 6, 60) + tag(L('Driver: move the traveller', '운전자: 말 움직이기'), 16, 60, 68, 1.2, 'blue'),
        'One player on each team is the driver. Type how far to walk, and turn left or right.',
        '팀마다 한 명이 운전자예요. 몇 칸 갈지 입력하고 왼쪽, 오른쪽으로 돌아요.'],
      [() => emo('💥', 38, 8, 24) + tag(L('2 squares too far = wait 10 seconds', '2칸 초과 = 10초 대기'), 10, 48, 80, .8, 'red'),
        'Careful! If you hit a wall or a shut door, you wait five seconds for every square you still had left.',
        '조심! 벽이나 닫힌 문에 부딪히면 남은 칸마다 5초씩 기다려야 해요.'],
      [() => term(['scan.door5', 'switch.red,green,red', 'open.door5', 'turn.light3'], 14, 6, 72) + tag(L('Coders: doors and lights', '코더: 문과 전등'), 18, 60, 64, 1.2, 'green'),
        'Everyone else is a coder. Scan a lock to see its puzzle, type the answer, open the door and switch on the lights.',
        '나머지는 코더예요. 자물쇠를 스캔해 문제를 풀고, 문을 열고, 불을 켜세요.'],
      [() => emo('🔑', 10, 14, 22) + emo('👉', 40, 18, 16, .5, 'nudge') + emo('🚪', 64, 14, 22, .8) + tag(L('Driver: unlock.door', '운전자: unlock.door'), 8, 46, 84, 1.2, 'gold') + tag(L('Coder: open.door', '코더: open.door'), 16, 61, 68, 1.8, 'blue'),
        'Colour doors need the matching key. Walk over the key, stand next to the door and unlock it. Then a teammate opens it.',
        '색깔 문은 같은 색 열쇠가 필요해요. 열쇠를 줍고 문 옆에서 잠금을 풀면, 팀원이 문을 열어요.'],
      [() => ['🕸️', '🍌', '👻', '🐔', '🌀', '🦝'].map((e, i) => emo(e, 6 + i * 15, 8, 14, i * .25)).join('') + term(['web.f7', 'defuse.g5'], 26, 28, 48, 1.6) + tag(L('Traps only hit the other team', '함정은 상대 팀에게만'), 12, 62, 76, 2, 'red'),
        'Traps pop up for twenty seconds. Walk over one, then your coders can hide it anywhere. Solve a puzzle to delete an enemy trap.',
        '함정 아이템은 20초 동안 나타나요. 지나가서 주우면 코더가 원하는 칸에 설치해요. 상대 함정은 문제를 풀어 삭제!'],
      [() => emo('🦆', 16, 12, 24) + emo('🎒', 58, 12, 24, .5) + tag(L('grab … then drop behind you', '줍고 … 내 뒤에 놓기'), 12, 46, 76, 1, 'gold') + tag(L('Backpack holds 5', '가방은 5칸'), 24, 61, 52, 1.6, 'blue'),
        'Grab an obstacle to get past it, then drop it behind you to block the others. Open the cheat sheet any time. Happy hacking!',
        '장애물을 주워 지나간 뒤, 내 뒤에 놓아 상대를 막으세요. 치트시트는 언제든 볼 수 있어요. 즐거운 해킹!']
    ]
  };

  const G = GAMES[game === 'spy' ? 'spyfall' : game];
  if (!G) return;

  /* ---------- player ---------- */
  const isKo = () => document.documentElement.lang === 'ko';
  const say = (en, ko) => isKo() ? ko : en;
  let box, i = 0, paused = false, voice = false, timer, started = 0, remaining = 0, done = false, opener, run = 0;
  const speech = window.speechSynthesis;

  const secondsFor = text => Math.max(7, Math.min(18, text.length * (isKo() ? .13 : .068) + 2));
  function stopClock() { clearTimeout(timer); run++; if (speech) speech.cancel(); }
  function startClock(ms) {
    remaining = ms; started = Date.now();
    clearTimeout(timer); timer = setTimeout(next, ms);
  }
  /* With the voice on, the next scene waits until the sentence has been read out. */
  function narrate(text) {
    const id = ++run;
    clearTimeout(timer);
    speech.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[“”→≥]/g, ' '));
    u.lang = isKo() ? 'ko-KR' : 'en-US'; u.rate = .95;
    u.onend = () => { if (id === run && !paused) startClock(1200); };
    speech.speak(u);
    // Safety net for devices with no voice installed.
    startClock(secondsFor(text) * 2000);
  }

  function show(n) {
    stopClock();
    i = n; done = false; paused = false;
    const [art, en, ko] = G.scenes[i], text = say(en, ko);
    box.classList.remove('paused', 'done');
    box.querySelector('.ht-title').textContent = `${say(G.en, G.ko)} · ${say('How to play', '게임 방법')}`;
    box.querySelector('.ht-world').innerHTML = art();
    box.querySelector('.ht-caption').textContent = text;
    box.querySelector('.ht-count').textContent = `${i + 1} / ${G.scenes.length}`;
    box.querySelector('.ht-dots').innerHTML = G.scenes.map((_, k) => `<button data-h="go" data-n="${k}" class="${k < i ? 'seen' : k === i ? 'now' : ''}" aria-label="${k + 1}"><i></i></button>`).join('');
    const ms = secondsFor(text) * 1000;
    box.style.setProperty('--len', ms + 'ms');
    labels();
    voice && speech ? narrate(text) : startClock(ms);
  }
  function labels() {
    const set = (h, t, label) => { const b = box.querySelector(`[data-h="${h}"]`); b.textContent = t; b.setAttribute('aria-label', label); b.title = label; };
    set('prev', '⏮', say('Back', '이전'));
    set('pause', done ? '↻' : paused ? '▶' : '⏸', done ? say('Watch again', '다시 보기') : paused ? say('Play', '재생') : say('Pause', '일시정지'));
    set('next', i === G.scenes.length - 1 ? '✔' : '⏭', i === G.scenes.length - 1 ? say('Finish', '끝') : say('Next', '다음'));
    set('voice', voice ? '🔊' : '🔇', say('Read aloud', '읽어주기'));
    set('close', '✕', say('Close', '닫기'));
    box.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === document.documentElement.lang));
  }
  function next() {
    if (i < G.scenes.length - 1) return show(i + 1);
    stopClock(); done = true; box.classList.add('done'); labels();
  }
  function togglePause() {
    if (done) return show(0);
    paused = !paused;
    box.classList.toggle('paused', paused);
    if (paused) { remaining = Math.max(500, remaining - (Date.now() - started)); clearTimeout(timer); if (speech) speech.pause(); }
    else if (voice && speech) show(i);
    else startClock(remaining);
    labels();
  }
  function open() {
    if (box) return;
    opener = document.activeElement;
    box = document.createElement('div');
    box.id = 'howto';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.tabIndex = -1;
    box.innerHTML = `<div class="ht-top"><b class="ht-title"></b><span class="ht-langs"><button data-lang="en">English</button><button data-lang="ko">한국어</button></span>
      ${speech ? '<button data-h="voice"></button>' : '<button data-h="voice" hidden></button>'}<button data-h="close"></button></div>
      <div class="ht-dots"></div><div class="ht-screen"><div class="ht-world" aria-hidden="true"></div></div>
      <p class="ht-caption" aria-live="polite"></p>
      <div class="ht-controls"><button data-h="prev"></button><button data-h="pause" class="main"></button><button data-h="next"></button><span class="ht-count"></span></div>`;
    document.body.appendChild(box);
    document.body.classList.add('ht-lock');
    show(0);
    box.focus();
  }
  function close() {
    stopClock();
    box.remove(); box = null;
    document.body.classList.remove('ht-lock');
    opener?.focus?.();
  }

  document.addEventListener('click', e => {
    if (e.target.closest('.ht-open')) return open();
    const b = box && e.target.closest('#howto [data-h]');
    if (!b) return;
    switch (b.dataset.h) {
      case 'close': return close();
      case 'prev': return show(Math.max(0, i - 1));
      case 'next': return i === G.scenes.length - 1 ? close() : next();
      case 'go': return show(+b.dataset.n);
      case 'pause': return togglePause();
      case 'voice': voice = !voice; return show(i);
    }
  });
  document.addEventListener('keydown', e => {
    if (!box) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') next();
    else if (e.key === 'ArrowLeft') show(Math.max(0, i - 1));
    else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); togglePause(); }
  });
  // Changing language restarts the current scene in the new one.
  new MutationObserver(() => box && show(i)).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  /* The small button that stays on screen inside a game (hidden where a big one is already showing). */
  const pill = document.createElement('button');
  pill.id = 'ht-pill'; pill.type = 'button'; pill.className = 'ht-open';
  pill.innerHTML = '❓ ' + L('How to play', '게임 방법');
  document.body.appendChild(pill);
  document.body.classList.add('has-howto');
  // Games reset the body classes, so put ours back when they do.
  new MutationObserver(() => {
    if (!document.body.classList.contains('has-howto')) document.body.classList.add('has-howto');
    if (box && !document.body.classList.contains('ht-lock')) document.body.classList.add('ht-lock');
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
