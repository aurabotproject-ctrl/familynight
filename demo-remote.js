/* "See it on a real phone", computer side. One real phone takes over one bot's seat in the
   pretend room. The phone runs the normal player screens; this file passes its messages
   to and from the pretend TV over PeerJS. The phone side is demo-phone.html. */
window.DemoRemote = function (opts) {
  const PREFIX = 'family-demo-v1-';
  const save = (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { } };
  const load = k => { try { return sessionStorage.getItem(k); } catch { return null; } };
  let code = load('demo-code'), peer = null, phone = null, seat = null, link = null, heard = 0;
  let wanted = load('demo-seat') === null ? null : +load('demo-seat');

  const send = m => { if (phone?.open) phone.send(m); };
  const status = (text) => opts.status(text);

  function dropLink() {
    const old = link; link = null;
    if (old) old.close();
  }
  /* Hand the current seat back to its bot. */
  function release() {
    if (seat === null) return;
    const i = seat; seat = null;
    dropLink();
    opts.give(i);
  }
  function assign() {
    if (!phone?.open || wanted === null || !opts.ready(wanted)) return;
    if (seat !== null && seat !== wanted) release();
    dropLink();
    seat = wanted;
    opts.take(seat);
    send({ t: 'seat', ...opts.info(seat) });
    status(`📱 Your phone is now ${opts.info(seat).bot.name}.`);
  }

  /* The phone's end of a pretend connection, as the pretend TV sees it. */
  function relay(n) {
    const c = {
      n, open: false, other: null,
      emit(e) { if (e === 'open') send({ t: 'opened', n }); if (e === 'error') send({ t: 'unavailable', n }); },
      receive(text) { send({ t: 'data', n, text }); },
      close() { if (!c.open) return; c.open = false; send({ t: 'close', n }); c.other?.close(); }
    };
    return c;
  }

  function receive(m) {
    heard = Date.now();
    if (m.t === 'ping') return send({ t: 'pong', ...opts.clock() });
    if (m.t === 'open') { dropLink(); link = relay(m.n); return opts.hub.connect({ link: () => link, emit: link.emit }, m.to); }
    if (!link || link.n !== m.n) return;
    if (m.t === 'data' && link.open) link.other.receive(m.text);
    if (m.t === 'close') dropLink();
  }

  function listen() {
    if (peer && !peer.destroyed) return;
    const p = peer = new Peer(PREFIX + code, window.PEER_OPTIONS);
    p.on('open', () => status(phone?.open ? '' : 'Ready. Scan the code with your phone.'));
    p.on('connection', c => {
      c.on('open', () => {
        // Only one phone at a time: the newest one wins.
        if (phone && phone !== c) { const old = phone; dropLink(); if (old.open) old.send({ t: 'bye' }); setTimeout(() => old.close(), 300); }
        phone = c; heard = Date.now();
        assign();
      });
      c.on('data', m => { if (c === phone) receive(m); });
      c.on('close', () => { if (c === phone) gone(); });
    });
    p.on('disconnected', () => setTimeout(() => !p.destroyed && p.reconnect(), 1500));
    p.on('error', e => {
      // Straight after Restart the old code can still be taken for a few seconds.
      if (e.type === 'unavailable-id') { p.destroy(); setTimeout(listen, 3000); status('Getting your phone link back…'); }
      else if (e.type !== 'peer-unavailable') { status('Connection problem: ' + e.type + '. Retrying…'); if (p.destroyed) setTimeout(listen, 3000); }
    });
  }

  function gone() {
    phone = null;
    release();
    status('Phone disconnected. Its bot has taken over again.');
  }
  // A locked or closed phone often says nothing, so give up after 15 quiet seconds.
  setInterval(() => { if (phone && Date.now() - heard > 15000) { const old = phone; gone(); old.close(); } }, 2000);
  window.addEventListener('pagehide', () => peer && peer.destroy());

  return {
    /* Show this bot on the phone (connecting the phone first if needed). */
    choose(i) {
      wanted = i; save('demo-seat', i);
      if (!code) { code = UI_rand(8); save('demo-code', code); }
      listen();
      assign();
      return { url: new URL('demo-phone.html?d=' + code, location.href).href, connected: !!phone?.open };
    },
    stop() {
      wanted = null; save('demo-seat', null);
      send({ t: 'bye' });
      const old = phone; phone = null;
      release();
      setTimeout(() => old?.close(), 300);
    },
    /* Called when the pretend room is ready, so a phone that was watching before Restart comes back. */
    resume() { if (code && wanted !== null) { listen(); return true; } return false; },
    assign,
    get seat() { return seat; },
    get wanted() { return wanted; },
    /* True while the phone's player is in the room. The TV waits for this. */
    get joined() { return !!link?.open; }
  };
  function UI_rand(n) { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(n)), b => a[b % a.length]).join(''); }
};
