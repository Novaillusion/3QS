// 3QS – hiệu ứng sát thương: lửa cháy quanh khung và sét đánh xuống. Vẽ trên một canvas phủ bàn chơi.
(function () {
'use strict';
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const R = (a, b) => a + Math.random() * (b - a);
let cv = null, g = null, W = 0, H = 0, live = [], raf = 0, before = 0;

function start(host) {
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'fxc'; cv.setAttribute('aria-hidden', 'true'); host.append(cv); g = cv.getContext('2d'); }
  const w = host.clientWidth, h = host.clientHeight, d = Math.min(2, devicePixelRatio || 1);
  if (w !== W || h !== H) { W = w; H = h; cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); }
  if (!raf) { before = performance.now(); raf = requestAnimationFrame(tick); }
}
function tick(now) {
  const dt = Math.min(.05, (now - before) / 1000); before = now;
  g.clearRect(0, 0, W, H);
  live = live.filter(e => now - e.t0 < e.len);
  for (const e of live) { g.save(); e.draw((now - e.t0) / e.len, dt, now); g.restore(); }
  raf = live.length ? requestAnimationFrame(tick) : 0;
}
const frame = (b, pad) => { g.beginPath(); g.roundRect(b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2, 10); };

/** Lửa bốc lên từ bốn cạnh của khung b. */
function fire(host, b) {
  const sparks = [], len = calm.matches ? 900 : 1700, size = Math.max(7, Math.min(13, b.w / 11)); let debt = 0;
  const spawn = () => {
    const p = Math.random() * (b.w * 1.6 + b.h * 2); let x, y; // cạnh dưới cháy mạnh hơn cạnh trên
    if (p < b.w) { x = b.x + p; y = b.y + b.h; } else if (p < b.w * 1.6) { x = b.x + (p - b.w) / .6; y = b.y + 3; }
    else { const q = p - b.w * 1.6; x = q < b.h ? b.x : b.x + b.w; y = b.y + q % b.h; }
    sparks.push({ x, y, vx: R(-9, 9), vy: R(-85, -35), r: size * R(.6, 1.15), age: 0, life: R(.35, .75) });
  };
  live.push({ t0: performance.now(), len, draw(k, dt) {
    const fade = k < .12 ? k / .12 : k > .7 ? (1 - k) / .3 : 1;
    g.globalAlpha = fade; g.lineWidth = 4; g.strokeStyle = '#ff6a00'; g.shadowColor = '#ff3d00'; g.shadowBlur = 18; frame(b, 1); g.stroke(); g.shadowBlur = 0;
    if (calm.matches) return;
    if (k < .72) for (debt += dt * (b.w + b.h) * 1.1; debt > 1; debt--) spawn();
    for (const s of sparks) {
      s.age += dt; if (s.age >= s.life) continue;
      const a = s.age / s.life, r = s.r * (1 - a * .75); s.x += s.vx * dt; s.y += s.vy * dt;
      // giọt lửa: đỏ ở ngoài, vàng ở lõi
      for (const [c, z] of [[a < .5 ? '#ff5a00' : '#d92b00', 1], [a < .5 ? '#ffc53a' : '#ff8a1c', .55]]) {
        g.globalAlpha = (1 - a) * .9; g.fillStyle = c; g.beginPath();
        g.moveTo(s.x, s.y - r * 2.1 * z); g.quadraticCurveTo(s.x + r * 1.15 * z, s.y - r * .2, s.x, s.y + r * z); g.quadraticCurveTo(s.x - r * 1.15 * z, s.y - r * .2, s.x, s.y - r * 2.1 * z); g.fill();
      }
    }
  } });
  start(host);
}

/** Đường sét gãy khúc từ (x1,y1) đến (x2,y2). */
function bolt(x1, y1, x2, y2, rough) {
  let pts = [[x1, y1], [x2, y2]];
  for (let k = 0; k < 5; k++, rough /= 2) pts = pts.flatMap((p, i) => i ? [[(pts[i - 1][0] + p[0]) / 2 + R(-rough, rough), (pts[i - 1][1] + p[1]) / 2 + R(-rough, rough) * .4], p] : [p]);
  return pts;
}
const line = (pts, w) => { for (const [c, z] of [['#6a4dff', 3.2], ['#b9a8ff', 1.8], ['#ffffff', .8]]) { g.strokeStyle = c; g.lineWidth = w * z; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); } };
/** Sét giáng ba nhịp từ trên cao xuống khung b. */
function thunder(host, b) {
  const cx = b.x + b.w / 2, hitY = b.y + b.h * .55, hits = [];
  for (const at of calm.matches ? [] : [0, .2, .42]) {
    const main = bolt(cx + R(-90, 90), -12, cx + R(-b.w * .2, b.w * .2), hitY, Math.max(26, hitY * .16));
    const twigs = [.3, .5, .68, .84].map(f => { const p = main[Math.floor(main.length * f)], s = Math.random() < .5 ? -1 : 1; return bolt(p[0], p[1], p[0] + s * R(30, 75), p[1] + R(18, 55), 10); });
    hits.push({ at, main, twigs });
  }
  live.push({ t0: performance.now(), len: 1100, draw(k) {
    g.lineCap = g.lineJoin = 'round';
    g.globalAlpha = 1 - k; g.lineWidth = 4; g.strokeStyle = '#7a5cff'; g.shadowColor = '#7a5cff'; g.shadowBlur = 20; frame(b, 1); g.stroke();
    for (const h of hits) {
      const a = (k - h.at) / .3; if (a < 0 || a > 1) continue;
      g.shadowBlur = 0; g.globalAlpha = (1 - a) * .55; g.fillStyle = '#e4dcff'; frame(b, 0); g.fill();
      g.shadowBlur = 16; g.globalAlpha = 1 - a * a; line(h.main, 2.4); for (const t of h.twigs) line(t, 1.1);
    }
  } });
  start(host);
}
window.QSFx = { fire, thunder, calm };
})();
