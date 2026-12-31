// Tự chơi hàng loạt ván để kiểm tra luật: node test/sim.js [số ván]
const { Game, KINDS, buildDeck } = require('../docs/engine.js');
const Q = require('../docs/heroes.js'), { HEROES } = Q;
const ai = require('../docs/ai.js');

function rngFrom(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Người chơi đánh bừa nhưng hợp lệ: chạm tới những nhánh mà máy ít khi chọn
function wild(g, p, req) {
  const r = n => g.rnd(n), some = (a, lo, hi) => g.shuffle([...a]).slice(0, lo + r(Math.min(hi, a.length) - lo + 1));
  if (req.cancel && r(req.ctx.t === 'play' ? 8 : 3) === 0) return { cancel: true };
  if (req.buttons) return { btn: req.buttons[r(req.buttons.length)].v };
  if (req.picks) for (;;) { const a = { picks: some(req.picks.map(x => x.v), req.pmin, req.pmax) }; if (g.check(req, a)) return a; }
  if (req.order) { const a = g.shuffle([...req.order]), k = r(a.length + 1); return { order: { top: a.slice(0, k), bottom: a.slice(k) } }; }
  for (let k = 0; k < 20 && req.options.length; k++) {
    const opt = r(req.options.length), o = req.options[opt], a = { opt, cards: some(o.src, o.cmin, o.cmax), targets: some(o.tg, o.tmin, o.tmax) };
    if (g.check(req, a)) return a;
  }
  return { cancel: true };
}

function verify(g) {
  const all = [...g.deck, ...g.discard, ...g.table];
  for (const p of g.players) all.push(...p.hand, ...g.eqs(p), ...p.judge.map(j => j.c));
  if (all.length !== g.cards.length || new Set(all).size !== all.length) throw new Error(`Thất lạc bài: ${all.length}/${new Set(all).size}`);
  for (const p of g.players) {
    if (p.hero2 && g.H[p.hero2].f !== p.h.f) throw new Error('Hai tướng khác phe');
    if (p.alive && p.h && (p.hp > p.max)) throw new Error('Máu vượt mức');
    for (const z in p.eq) if (p.eq[z] && KINDS[p.eq[z].k].t !== z) throw new Error('Sai ô trang bị');
  }
}

// Bộ tướng ngẫu nhiên: mỗi tướng 1–5 kỹ năng, trộn cả có sẵn lẫn tự tạo
function chaos(rng) {
  const r = a => a[Math.floor(rng() * a.length)], K = Object.keys;
  const custom = i => { const t = r(['conv', 'stat', 'trig']), when = r(K(Q.WHEN)); return { n: 'T' + i, t, from: r(K(Q.FROM)), to: r(K(Q.TO)), stat: r(K(Q.STAT)), when, act: r(Q.ALLOW[when]), v: 1 + Math.floor(rng() * 3) }; };
  return Q.build(Q.cleanRoster(Array.from({ length: 30 }, (_, i) => ({ id: 'h' + i, n: 'Tướng ' + i, f: r(K(Q.FACTION)), g: r(['m', 'f']), hp: 2 + Math.floor(rng() * 4), sk: Array.from({ length: 1 + Math.floor(rng() * 5) }, (_, j) => rng() < .5 ? r(K(Q.SKILLS)) : custom(j)) }))));
}
(async () => {
  const deck = buildDeck(), n = +process.argv[2] || 1500;
  if (deck.length !== 146 || Object.keys(HEROES).length !== 25) throw new Error('Thiếu bài hoặc tướng');
  for (const mix of [false, true]) for (const [dual, hidden] of [[false, false], [true, false], [false, true], [true, true]]) for (const mode of ['ai', 'wild']) {
    const win = { lord: 0, rebel: 0, spy: 0, none: 0 }, five = { lord: 0, rebel: 0, spy: 0, none: 0 }; let turns = 0;
    for (let s = 0; s < n; s++) {
      const size = 2 + s % 7, heroes = mix ? chaos(rngFrom(s + 7e5)) : HEROES;
      if (Q.problem(heroes, size, dual ? 2 : 1)) continue;
      const g = new Game({ dual, hidden, heroes, players: Array.from({ length: size }, (_, i) => ({ name: 'M' + i, bot: true })), ai: mode === 'ai' ? ai : wild, delay: 0, strict: true, rng: rngFrom(s + 1), maxTurns: 600 });
      const turn = g.takeTurn.bind(g); g.takeTurn = async p => { await turn(p); g.flush(); verify(g); };
      let r; try { r = await g.run(); verify(g); } catch (e) { console.log(`LỖI ${mode} hạt ${s + 1}:`, e.stack, g.logs.slice(-8).map(l => l.text)); process.exit(1); }
      win[r ? r.side : 'none']++; if (size >= 5) five[r ? r.side : 'none']++; turns += g.turnNo;
    }
    console.log(mix ? 'tướng trộn' : 'tướng gốc', dual ? '2 tướng' : '1 tướng', hidden ? 'úp' : 'lật', mode, n, 'ván | tất cả', win, '| 5–8 người', five, '| TB', (turns / n).toFixed(1), 'lượt');
  }
})();
