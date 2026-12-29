/* Sprite sheets with face holes. Finds each hole by itself, so ChatGPT art doesn't need hand-measuring. */
window.Sprites = (function () {
  const sheets = {}, listeners = [];
  const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  async function first(name) { for (const ext of ['webp', 'png', 'jpg', 'jpeg']) { const url = `${name}.${ext}`, img = await load(url); if (img) return { url, img }; } return null; }
  /* Flood fill from where the hole should be; its bounding box is the hole. */
  function hole(img, col, row, cols, rows) {
    const W = 96, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, col * img.width / cols, row * img.height / rows, img.width / cols, img.height / rows, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, start = Math.round(H * .35) * W + W / 2, s = start * 4;
    const clear = d[s + 3] < 40;
    const same = i => clear ? d[i * 4 + 3] < 128 : Math.abs(d[i * 4] - d[s]) + Math.abs(d[i * 4 + 1] - d[s + 1]) + Math.abs(d[i * 4 + 2] - d[s + 2]) < 36 && d[i * 4 + 3] > 128;
    const seen = new Uint8Array(W * H), todo = [start]; seen[start] = 1;
    let x0 = W, x1 = 0, y0 = H, y1 = 0;
    while (todo.length) {
      const i = todo.pop(), px = i % W, py = (i / W) | 0;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      for (const [j, inside] of [[i - 1, px > 0], [i + 1, px < W - 1], [i - W, py > 0], [i + W, py < H - 1]]) if (inside && !seen[j] && same(j)) { seen[j] = 1; todo.push(j); }
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    if (w < W * .3 || w > W * .75 || w / h < .75 || w / h > 1.3) return { x: 50, y: 35, w: 50, behind: clear };
    return { x: (x0 + x1 + 1) / 2 / W * 100, y: (y0 + y1 + 1) / 2 / H * 100, w: (w + h) / 2 / W * 100 * (clear ? 1.08 : 1.02), behind: clear };
  }
  /* `fixed` places a face by hand, for a costume whose hole isn't a closed ring: { index: { x, y, w, behind } }. */
  async function add(key, name, cols = 4, rows = 2, fixed = {}) {
    const found = await first(name);
    if (!found) return;
    let holes = [];
    try { for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) holes.push(hole(found.img, c, r, cols, rows)); }
    catch { holes = Array(cols * rows).fill({ x: 50, y: 35, w: 50, behind: false }); }
    for (const [i, h] of Object.entries(fixed)) holes[i] = h;
    sheets[key] = { url: found.url, holes, cols, rows };
    listeners.forEach(f => f());
    return true;
  }
  const safe = f => /^data:image\/jpeg;base64,[\w+/=]+$/.test(f) ? f : '';
  /* One character: body from the sheet (or an emoji stand-in) with the player's face in the hole. */
  function figure(key, i, face, icon, hue) {
    const s = sheets[key], f = safe(face);
    const h = s ? s.holes[i] : { x: 50, y: 35, w: 50 };
    const img = f ? `<img class="sf-face" src="${f}" alt="" style="left:${h.x}%;top:${h.y}%;width:${h.w}%">` : '';
    if (!s) return `<span class="sf stand" style="--hue:${hue}">${img}<em>${icon}</em></span>`;
    const body = `<i class="sf-body" style="background-image:url(${s.url});background-size:${s.cols * 100}% ${s.rows * 100}%;background-position:${(i % s.cols) * 100 / (s.cols - 1)}% ${Math.floor(i / s.cols) * 100 / (s.rows - 1)}%"></i>`;
    return `<span class="sf">${h.behind ? img + body : body + img}</span>`;
  }
  return { add, figure, first, onLoad: f => listeners.push(f) };
})();
