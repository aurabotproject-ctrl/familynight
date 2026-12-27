/* Test mode. Does nothing in a normal game: it only switches on inside the screens of demo.html.
   It gives each screen its own throwaway memory (so your saved rooms and faces are never touched)
   and links the TV to the bot phones inside the page, with no internet connection needed. */
(function () {
  let hub;
  try { hub = window.parent !== window && window.parent.DEMO_HUB; } catch { }
  if (!hub) return;
  const mem = new Map(Object.entries(hub.seed(window.frameElement)));
  Object.defineProperty(window, 'localStorage', { configurable: true, value: {
    getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k), clear: () => mem.clear()
  } });
  window.confirm = () => true;
  window.alert = m => hub.problem('message: ' + m);
  window.addEventListener('error', e => hub.problem(e.message));
  window.addEventListener('unhandledrejection', e => hub.problem(String(e.reason)));
  // Bots have no real finger, so capturing the pointer would fail.
  const capture = Element.prototype.setPointerCapture;
  Element.prototype.setPointerCapture = function (id) { try { capture.call(this, id); } catch { } };

  function FakePeer(id) {
    const handlers = {}, links = [];
    const peer = {
      id: typeof id === 'string' ? id : 'bot-' + Math.random().toString(36).slice(2),
      destroyed: false,
      on: (e, f) => (handlers[e] = handlers[e] || []).push(f),
      emit: (e, a) => (handlers[e] || []).forEach(f => f(a)),
      connect: to => hub.connect(peer, to),
      link: () => {
        const h = {};
        const c = { open: false, on: (e, f) => (h[e] = h[e] || []).push(f), emit: (e, a) => (h[e] || []).forEach(f => f(a)) };
        c.send = d => { const text = JSON.stringify(d); setTimeout(() => c.other && c.open && c.other.receive(text), 20); };
        c.receive = text => c.emit('data', JSON.parse(text));
        c.close = () => { if (!c.open) return; c.open = false; c.emit('close'); c.other?.close(); };
        links.push(c);
        return c;
      },
      destroy: () => { peer.destroyed = true; links.forEach(c => c.close()); hub.remove(peer); },
      reconnect: () => { }
    };
    // So the test page knows which pretend screen this connection belongs to.
    peer.owner = window.frameElement;
    hub.add(peer, typeof id === 'string');
    setTimeout(() => peer.emit('open', peer.id), 60);
    return peer;
  }
  // Stands in for the real connection library, which loads after this file.
  Object.defineProperty(window, 'Peer', { configurable: true, get: () => FakePeer, set: () => { } });
  document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = '.demo-link,#ht-pill{display:none!important}';
    document.head.appendChild(style);
  });
})();
