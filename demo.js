/* The bots. Each one looks at its screen and presses what a player would press.
   A rule is: what to look for, how long to wait first (seconds), and optionally how to act. */
(function () {
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const R = (sel, wait = 1, extra = {}) => ({ sel, wait, ...extra });

  /* Press and hold, the way a player peeks at a secret card. */
  const hold = (el, win) => {
    const ev = type => el.dispatchEvent(new win.PointerEvent(type, { bubbles: true, pointerId: 7 }));
    ev('pointerdown'); setTimeout(() => ev('pointerup'), 1800);
  };
  const peek = (sel, wait = 2) => R(sel, wait, { act: hold, once: true });
  const type = (inputSel, words) => (el, win) => {
    const form = el.closest('form'), input = form.querySelector(inputSel);
    input.value = rnd(words);
    form.requestSubmit();
  };
  /* A wobbly line on the Fake Artist drawing sheet. */
  const draw = (el, win) => {
    const box = el.getBoundingClientRect();
    let x = .2 + Math.random() * .6, y = .2 + Math.random() * .6;
    const ev = (t) => el.dispatchEvent(new win.PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 9, clientX: box.left + x * box.width, clientY: box.top + y * box.height }));
    ev('pointerdown');
    let dx = (Math.random() - .5) * .06, dy = (Math.random() - .5) * .06;
    for (let i = 0; i < 14; i++) {
      x = Math.min(.92, Math.max(.08, x + dx)); y = Math.min(.92, Math.max(.08, y + dy));
      dx += (Math.random() - .5) * .02; dy += (Math.random() - .5) * .02;
      ev('pointermove');
    }
    ev('pointerup');
  };

  const tapBoard = (el, win) => {
    const b = el.getBoundingClientRect();
    el.dispatchEvent(new win.MouseEvent('click', { bubbles: true, clientX: b.left + Math.random() * b.width, clientY: b.top + Math.random() * b.height }));
  };
  const join = R('#f button', 1.2);
  const GAMES = {
    mafia: {
      name: 'Mafia', min: 4, max: 12, bots: 6,
      tv: [R('#host', 1), R('[data-act=start]', 4), R('[data-act=night]', 6), R('[data-act=next]', 7), R('[data-act=day]', 5), R('[data-act=reveal]', 5),
        R('[data-act=vote]', 7, { pick: 'any' }), R('[data-act=after]', 6), R('[data-act=again]', 12)],
      phone: [R('#f button', 1.2, { act: (el, win, bot) => { el.closest('form').querySelector('#name').value = bot.name; el.closest('form').requestSubmit(); } }),
        peek('#hold', 1), R('[data-pick]:not([disabled])', 1.5, { pick: 'any', unless: '[data-pick].chosen' })]
    },
    spyfall: {
      name: 'Spyfall', min: 3, max: 12, bots: 5,
      tv: [R('#host', 1), R('[data-spy=start]', 4), R('[data-spy=accuse]', 14, { pick: 'any' }), R('[data-spy=lobby]', 9)],
      phone: [join, peek('#hold')]
    },
    fake: {
      name: 'Fake Artist', min: 3, max: 12, bots: 5,
      tv: [R('#host', 1), R('[data-fa=start]', 4), R('[data-fa=next]', 8), R('[data-fa=count]', 12), R('[data-fa=right],[data-fa=wrong]', 7, { pick: 'any' }), R('[data-fa=lobby]', 10)],
      phone: [join, R('#done:not([disabled])', 1), R('.join:has(#done) svg, main:has(#done) svg', 1, { act: draw }), peek('#hold'),
        R('[data-vote]', 1.5, { pick: 'any', unless: '[data-vote][aria-pressed=true]' }), R('#g button', 3, { act: type('#word', ['pizza', 'banana', 'a castle', 'grandpa']) })]
    },
    boom: {
      name: 'Two Rooms and a Boom', min: 6, max: 20, bots: 8,
      tv: [R('#host', 1), R('[data-bm=start]', 4), R('[data-bm=round]', 9), R('[data-bm=end]', 14), R('[data-bm=next]', 7),
        R('.seg:not(:has(.on)) [data-bm=ans]', 2, { pick: 'any' }), R('[data-bm=reveal]', 4), R('[data-bm=lobby]', 14)],
      phone: [join, R('[data-pick]:not(.chosen)', 1.5, { pick: 'any', when: '[data-lock][disabled]' }), R('[data-lock]:not([disabled])', 1.5),
        R('[data-bet]', 2, { pick: 'any' }), peek('[data-hold=full]', 2)]
    },
    poker: {
      name: 'Texas Hold’em', min: 2, max: 10, bots: 5,
      tv: [R('#host', 1), R('[data-pk=deal]', 6), R('[data-pk=new]', 12)],
      phone: [join, R('[data-rebuy]', 2),
        R('[data-a]', 1.5, { pick: list => { const by = a => list.find(e => e.dataset.a === a), r = Math.random(); if (r < .12 && by('fold') && !by('check')) return by('fold'); if (r > .85 && by('raise')) return by('raise'); return by('check') || by('call') || by('fold') || list[0]; } })]
    },
    coyote: {
      name: 'Coyote Chaos', min: 3, max: 10, bots: 4,
      tv: [R('#host', 1), R('[data-cy=start]', 4),
        R('[data-cy=strike]', 3),
        // Usually a success; now and then somebody slips up.
        R('[data-cy=success]', 8, { pick: list => Math.random() < .7 ? list[0] : [...list[0].ownerDocument.querySelectorAll('[data-cy=blame]')].sort(() => Math.random() - .5)[0] }),
        R('[data-cy=again]', 14)],
      phone: [join, R('[data-slot]', 2, { pick: 'any' }), R('[data-on]', 2, { pick: 'any' }), R('[data-pid]', 2, { pick: 'any' }), R('[data-play]', 2),
        R('[data-take]:not([data-take="0"])', 2, { pick: 'any' })]
    },
    hues: {
      name: 'Hues and Clues', min: 3, max: 10, bots: 4,
      tv: [R('#host', 1), R('[data-hu=start]', 4), R('[data-hu=next]', 9)],
      phone: [join, R('[data-choose]', 2, { pick: 'any' }), R('[data-clue]', 4), R('[data-place]', 1), R('[data-map]', 1.5, { act: tapBoard, when: '[data-map] ~ .note, [data-map] ~ .hu-zoom', unless: '[data-place]' }), R('[data-next]', 8)]
    },
    police: {
      name: 'Police Description', min: 2, max: 12, bots: 4,
      tv: [R('#host', 1), R('[data-po=start]', 4), R('[data-po=next]', 9)],
      phone: [join, R('#po-pad:not(.locked) .sk-canvas', 1.5, { act: draw, once: true }), R('[data-done=""]:not([disabled])', 6),
        R('[data-medal][aria-pressed=false]', 1, { pick: 'any', when: '[data-confirm][disabled]' }), R('[data-confirm]:not([disabled])', 1.5)]
    },
    bomb: {
      name: 'Bomb Squad', min: 2, max: 16, bots: 4,
      tv: [R('#host', 1), R('[data-bs=start]', 4), R('[data-bs=next]', 9)],
      phone: [join, R('[data-go]', 3),
        // Bots guess, so most of their bombs go off.
        R('[data-move]:not([disabled])', 3, { pick: 'any' }), R('[data-big]', 4, { act: hold })]
    },
    tick: {
      name: 'Tick.. Tock.. Boom!!', min: 2, max: 8, bots: 4,
      tv: [R('#host', 1), R('[data-tk=start]', 4), R('[data-tk=again]', 10)],
      // Bots guess: they pick a wire, a teammate and a wire of theirs, then cut.
      phone: [join, R('[data-reds]', 1.5), R('[data-solo]', 1.5), R('[data-choose]', 2, { pick: 'any' }),
        R('.tk-banner.go ~ .tk-hand [data-mine]', 1.5, { pick: 'any', when: '.tk-banner.go', unless: '.tk-tile.picked[data-mine]' }),
        R('[data-aim]', 1.2, { pick: 'any', unless: '[data-aim].on' }),
        R('[data-their]', 1.2, { pick: 'any', unless: '[data-cut]' }), R('[data-cut]', 1.5)]
    },
    block: {
      name: 'Block Rush', min: 2, max: 8, skip: 3, bots: 4, parallel: true,
      tv: [R('#host', 1), R('[data-bk=start]', 3), R('[data-bk=again]', 12)],
      // The TV marks the next sensible button, and the bots press it. Every bot plays at once.
      phone: [join, R('[data-hint]', .2)]
    },
    maze: {
      name: 'Coded Maze', min: 2, max: 12, bots: 4,
      tv: [R('#host', 1), R('[data-mz=start]', 4), R('[data-mz=again]', 10)],
      // Bots type codes at random, so they bump into a lot of walls.
      phone: [join, R('#mz-run', 1.6, { act: (el, win) => {
        const input = win.document.getElementById('mz-in'), driver = !!win.document.querySelector('[data-chip="forward."]'), coder = !!win.document.querySelector('[data-chip="open.door"]');
        const n = k => 1 + Math.floor(Math.random() * k), list = [];
        if (driver) list.push('forward.1', 'forward.2', 'forward.3', 'forward.' + n(5), 'left', 'right', 'back.1', 'unlock.door', 'grab', 'cluck');
        if (coder) list.push('open.door' + n(10), 'scan.door' + n(10), 'turn.light' + n(8), 'shut.door' + n(10));
        for (const b of win.document.querySelectorAll('[data-chip]')) if (/^(web|spikes|portal|ghost|banana|mirror|disco|chicken|raccoon|ufo|ink)\.$/.test(b.dataset.chip)) list.push(b.dataset.chip + 'abcdefghijklmnopqrst'[n(20) - 1] + n(20));
        input.value = rnd(list);
        input.closest('form').requestSubmit();
      } })]
    },
    chain: {
      name: 'Chain Reaction', min: 4, max: 12, bots: 4,
      tv: [R('#host', 1), R('[data-cr=start]', 4), R('[data-cr=play]', 6), R('[data-cr=next]', 6)],
      // Bots peek at the pretend TV so most of them get it right.
      phone: [join, R('[data-pick=surprise]', 1, { once: true, chance: .5 }), R('[data-pick=ok]', 2), R('[data-p=card]', 2, { pick: 'any', chance: .5 }), R('[data-p=victim]', 1.5, { pick: 'any' }),
        R('[data-p=colour]', 2, { pick: list => Math.random() < .9 ? list.find(e => +e.dataset.v === window.DEMO_WANTED?.()) || list[0] : rnd(list) })]
    },
    cave: {
      name: 'Caveman Poets', min: 4, max: 12, bots: 5,
      tv: [R('#host', 1), R('[data-cv=start]', 4), R('[data-cv=end]', 28), R('[data-cv=next]', 9)],
      phone: [join, R('[data-p=go]', 3),
        R('[data-p=word],[data-p=phrase],[data-p=bank],[data-p=skip]', 2.5, { pick: list => { const by = a => list.find(e => e.dataset.p === a), r = Math.random(); return by('bank') ? (r < .7 ? by('phrase') : by('bank')) : (r < .65 ? by('word') : r < .85 ? by('phrase') : by('skip')) || list[0]; } }),
        R('[data-p=no]', 3, { chance: .12 })]
    }
  };

  window.DemoBots = {
    GAMES,
    /* Looks at one screen and returns what this bot could do right now. */
    look(win, rules, bot, now) {
      const doc = win.document, out = [];
      const seen = el => el.checkVisibility() && !el.disabled;
      rules.forEach((rule, i) => {
        let list = [...doc.querySelectorAll(rule.sel)].filter(el => rule.act === draw || seen(el));
        if (rule.when && !doc.querySelector(rule.when)) list = [];
        if (rule.unless && doc.querySelector(rule.unless)) list = [];
        if (!list.length) { delete bot.since[i]; if (rule.once || rule.maybe) delete bot.done[i]; return; }
        if (rule.maybe && bot.since[i] === undefined && Math.random() > rule.maybe) bot.done[i] = true;
        if ((rule.once || rule.maybe) && bot.done[i]) return;
        bot.since[i] = bot.since[i] ?? now;
        out.push({
          rule, i, ready: now - bot.since[i] >= rule.wait, run: () => {
            delete bot.since[i];
            if (rule.once || rule.maybe) bot.done[i] = true;
            if (rule.chance && Math.random() > rule.chance) return null;
            const el = typeof rule.pick === 'function' ? rule.pick(list) : rule.pick === 'any' ? rnd(list) : list[0];
            if (!el) return null;
            const label = (el.innerText || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
            if (rule.act) rule.act(el, win, bot); else el.click();
            return rule.act === draw ? 'drew a line' : rule.act === hold ? 'peeked at their card' : rule.act === tapBoard ? 'picked a square' : label.slice(0, 60) || 'tapped';
          }
        });
      });
      return out;
    }
  };
})();
