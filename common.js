window.UI = (function () {
  const app = () => document.getElementById('app');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } },
    del(k) { try { localStorage.removeItem(k); } catch { } }
  };
  const rand = (n, alphabet) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => alphabet[b % alphabet.length]).join('');
  const peerId = code => 'mafia-night-v1-' + code;
  let lock = null;
  async function stayAwake() {
    try { if ('wakeLock' in navigator && (!lock || lock.released)) lock = await navigator.wakeLock.request('screen'); } catch { }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) stayAwake(); });
  document.addEventListener('pointerdown', stayAwake);
  function confetti() {
    const box = document.createElement('div');
    box.className = 'confetti';
    const colors = ['#ff3d6e', '#ffcf3f', '#41c7ff', '#3ddc97', '#ff7ac3'];
    for (let i = 0; i < 90; i++) {
      const s = document.createElement('i');
      s.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % 5]};animation-delay:${Math.random() * 2}s;animation-duration:${2.5 + Math.random() * 2}s`;
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 7000);
  }
  /* Full-screen title card for big moments. */
  function flash(text, sub, theme) {
    document.querySelectorAll('.flash').forEach(e => e.remove());
    const d = document.createElement('div');
    d.className = 'flash ' + theme;
    d.innerHTML = `<div class="rays"></div><h1>${esc(text)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}`;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 1900);
  }
  /* Drifting stars, fog or gold dust behind everything. */
  function ambience(mood) {
    let fx = document.getElementById('fx');
    if (!fx) { fx = document.createElement('div'); fx.id = 'fx'; fx.setAttribute('aria-hidden', 'true'); document.body.prepend(fx); }
    if (fx.className === mood) return;
    fx.className = mood;
    let html = mood === 'night' ? '<b></b><b></b>' : '';
    for (let i = 0; i < 40; i++) html += `<i style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:-${(Math.random() * 12).toFixed(1)}s;animation-duration:${(5 + Math.random() * 9).toFixed(1)}s;--s:${(2 + Math.random() * 5).toFixed(1)}px"></i>`;
    fx.innerHTML = html;
  }
  function burst(symbols, count = 26) {
    const box = document.createElement('div');
    box.className = 'burst';
    for (let i = 0; i < count; i++) {
      const s = document.createElement('i'), a = Math.random() * 6.283, r = 25 + Math.random() * 45;
      s.textContent = symbols[i % symbols.length];
      s.style.cssText = `--x:${(Math.cos(a) * r).toFixed(0)}vmax;--y:${(Math.sin(a) * r).toFixed(0)}vmax;animation-delay:${(Math.random() * .25).toFixed(2)}s`;
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 2600);
  }
  return { flash, ambience, burst, app, esc, store, rand, peerId, stayAwake, confetti };
})();
