export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

export function dl(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function png(c, name) {
  c.toBlob((b) => { if (b) dl(name, b, 'image/png'); }, 'image/png');
}

export function on(id, fn, event = 'click') {
  const el = document.getElementById(id);
  if (el) el.addEventListener(event, fn);
  return el;
}

export function slider(id, label, min, max, step, val) {
  return `<label for="${id}"><span>${esc(label)} <strong id="${id}v" class="val">${val}</strong></span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
}

export function bindRange(id, fn, afterChange) {
  return on(id, (e) => {
    const valEl = document.getElementById(id + 'v');
    const v = +e.target.value;
    if (valEl) valEl.textContent = e.target.value;
    fn(v);
    if (afterChange) afterChange(v);
  }, 'input');
}

export function canvasHtml(w = 640, h = 400, label = '實驗互動畫布') {
  return `<canvas id="cv" width="${w}" height="${h}" data-lw="${w}" data-lh="${h}" aria-label="${esc(label)}" tabindex="0"></canvas>`;
}

/**
 * Retina / HiDPI scaling helper that preserves logical coordinate space (lw x lh).
 */
export function setupHiDPI(c, lw = 640, lh = 400) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.dataset.lw = String(lw);
  c.dataset.lh = String(lh);
  if (c.width !== Math.round(lw * dpr) || c.height !== Math.round(lh * dpr)) {
    c.width = Math.round(lw * dpr);
    c.height = Math.round(lh * dpr);
  }
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return g;
}

export function point(e, c) {
  const r = c.getBoundingClientRect();
  const lw = +(c.dataset.lw || c.width);
  const lh = +(c.dataset.lh || c.height);
  return [(e.clientX - r.left) * lw / (r.width || 1), (e.clientY - r.top) * lh / (r.height || 1)];
}

export function base(g, w = 640, h = 400) {
  g.fillStyle = '#0e1a29';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#203247';
  g.lineWidth = 1;
  for (let x = 0; x < w; x += 32) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
  for (let y = 0; y < h; y += 32) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
}

export function pixelDraw(g, p, x, y, size) {
  const side = p && p.length === 1024 ? 32 : 16;
  const k = size / side;
  g.imageSmoothingEnabled = false;
  p.forEach((c, i) => {
    if (c) {
      g.fillStyle = c;
      g.fillRect(x + (i % side) * k, y + Math.floor(i / side) * k, k + 0.08, k + 0.08);
    }
  });
}

export function imageFor(src) {
  const i = new Image();
  if (src) i.src = src;
  return i;
}

export function drawChar(g, s, x, y, size, img) {
  if (s.image && img && img.complete && img.naturalWidth) {
    g.imageSmoothingEnabled = true;
    g.drawImage(img, x, y, size, size);
  } else {
    pixelDraw(g, s.pixels, x, y, size);
  }
}
