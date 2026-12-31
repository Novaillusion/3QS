// 3QS – máy chơi. Chỉ dùng thông tin công khai và bài trên tay của chính nó.
(function (root) {
'use strict';
const QS = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.QS;
const { isRed, isEquip, HARMFUL, KINDS } = QS;

const VAL = { tao: 10, wuxie: 7, wuzhong: 8, shan: 6, sha: 5, shunshou: 6, guohe: 5, lebu: 6, duel: 4, nanman: 4, wanjian: 4, taoyuan: 3, wugu: 3, jiedao: 2, shandian: 1, huogong: 3, huoshao: 5, shuiyan: 4, liannu: 4, bagua: 5, renwang: 5 };
const val = c => VAL[c.k] || 3;

/** Mức thiện cảm của p với q: dương là bạn, âm là địch. */
function att(g, p, q) {
  if (p === q) return 10;
  const e = q.est, side = Math.abs(e) < 0.6 ? 0 : Math.sign(e);
  if (p.role === 'lord' || p.role === 'loyal') return q.role === 'lord' ? 8 : side ? side * 3 : -0.5;
  if (p.role === 'rebel') return q.role === 'lord' ? -5 : side ? -side * 3 : 0.3;
  // Nội gián: giữ Chủ công sống, đánh phe đang mạnh hơn
  const rest = g.others(p);
  if (rest.length === 1) return -5;
  if (q.role === 'lord') return 2;
  const pro = rest.filter(x => x.role !== 'lord' && x.est > 0.6).length, anti = rest.filter(x => x.est < -0.6).length;
  if (!side) return -0.6;
  return side > 0 ? (pro >= anti ? -3 : 0.5) : (anti >= pro ? -3 : 0.5);
}

function ai(g, p, req) {
  const worth = c => g.blood && c.k === 'tao' ? 5.5 : val(c); // Huyết Chiến: Đào chỉ như Sát hoặc Thiểm
  const x = req.ctx, A = q => att(g, p, q), card = id => g.cards[id], opts = req.options;
  const cheap = (ids, n) => [...ids].sort((a, b) => cost(a) - cost(b)).slice(0, n);
  const cost = id => { // giá trị giữ lại của một lá
    const c = card(id), same = p.hand.filter(h => h.k === c.k).length;
    let v = worth(c) - (same > 1 && c.k !== 'tao' ? 1.5 : 0);
    if (!p.hand.includes(c)) v += g.can(p, 'xiaoji') ? -5 : 2;
    return v;
  };
  const yes = b => ({ btn: b ? 'y' : 'n' }), no = { cancel: true };
  const best = (tg, f) => tg.map(i => [f(g.players[i]), i]).sort((a, b) => b[0] - a[0])[0];
  const give = o => ({ opt: opts.indexOf(o), cards: cheap(o.src, o.cmin), targets: [] });
  // chọn cách đánh rẻ nhất cho một phản hồi
  const cheapest = () => {
    const free = opts.find(o => o.act === 'bagua');
    if (free) return give(free);
    return give([...opts].sort((a, b) => cheap(a.src, a.cmin).reduce((s, i) => s + cost(i), 0) - cheap(b.src, b.cmin).reduce((s, i) => s + cost(i), 0))[0]);
  };

  switch (x.t) {
    case 'hero': {
      const good = ['guojia', 'zhouyu', 'huangyueying', 'zhenji', 'lvbu', 'simayi', 'zhangliao', 'sunquan', 'machao', 'guanyu', 'caocao', 'ganning', 'lvmeng', 'diaochan', 'huatuo'];
      const s = v => (good.includes(v.v) ? 1 : 0) + g.o.rng() * 1.6;
      if (req.sameFaction) { // cặp cùng phe tốt nhất
        const l = req.picks.map(v => [s(v), v.v]), f = v => g.H[v].f, pairs = [];
        for (const a of l) for (const b of l) if (a !== b && f(a[1]) === f(b[1])) pairs.push([a[0] + b[0], [a[1], b[1]]]);
        return { picks: pairs.sort((a, b) => b[0] - a[0])[0][1] };
      }
      return { picks: [...req.picks.map(v => [s(v), v.v]).sort((a, b) => b[0] - a[0]).slice(0, req.pmin).map(v => v[1])] };
    }
    case 'reveal': return { opt: 0, cards: cheap(opts[0].src, 1) };
    case 'burn': return A(x.who) < 0 && cost(cheap(opts[0].src, 1)[0]) < (x.who.hp <= 1 ? 9 : 6.5) ? { opt: 0, cards: cheap(opts[0].src, 1) } : no;
    case 'flood': { const e = g.eqs(p); return yes(g.can(p, 'xiaoji') || p.hp <= 2 || (e.length === 1 && KINDS[e[0].k].t !== 'a')); }
    // Lật ở đầu lượt: để dành vài lượt đầu, lật sớm hơn nếu có kỹ năng cần lật mới có tác dụng
    case 'flip': {
      const need = ['guanxing', 'luoshen', 'tuxi', 'luoyi', 'yingzi', 'mashu', 'paoxiao', 'wushuang', 'qianxun', 'kongcheng', 'qicai'];
      const good = g.sides(p).filter(([h, d]) => d && (g.H[h].ids.some(s => need.includes(s)) || g.H[h].cu.some(c => c.t !== 'conv'))).map(s => s[2]), turn = Math.ceil(g.turnNo / g.players.length);
      if (turn >= 4 || p.hp <= 2) return { btn: req.buttons[req.buttons.length - 1].v };
      return good.length && g.rnd(4) < turn ? { btn: String(good[0]) } : no;
    }
    case 'expose': return { btn: 'y' };
    case 'fish': return yes(x.over >= 2 || p.hand.some(c => c.k === 'tao'));
    case 'play': return playPhase(g, p, req, A, cost, cheap);
    case 'resp': {
      if (x.chase) return A(x.chase) < 0 ? cheapest() : no;
      if (x.duel && A(x.src) > 1 && p.hp > 1) return no;
      if (x.need > 1 && opts.length < x.need) return no;
      return cheapest();
    }
    case 'save': return x.who === p || (A(x.who) > 1 && (p.role !== 'spy' || g.living().length > 2)) ? cheapest() : no;
    case 'null': {
      const a = A(x.who), gain = x.good ? a : -a; // >0: hiệu ứng có lợi cho phe mình
      const big = ['duel', 'lebu', 'nanman', 'wanjian', 'shunshou', 'guohe', 'jiedao', 'shandian', 'wuxie', 'wuzhong', 'huogong', 'huoshao', 'shuiyan'].includes(x.k);
      if (gain >= 0 || !big) return no;
      if (x.who === p) return give(opts[0]);
      if (['guohe', 'shunshou', 'jiedao', 'shuiyan'].includes(x.k)) return no;
      return Math.abs(a) >= 3 && (x.k !== 'nanman' && x.k !== 'wanjian' || x.who.hp <= 1) ? give(opts[0]) : no;
    }
    case 'discard': { const o = opts[0]; return { opt: 0, cards: cheap(o.src, o.cmin) }; }
    case 'ganglie': return p.hp <= 2 || p.hand.length >= 4 ? { opt: 0, cards: cheap(opts[0].src, 2) } : no;
    case 'cixiong': return p.hand.length > 2 ? { opt: 0, cards: cheap(opts[0].src, 1) } : no;
    case 'axe': return A(x.who) < 0 && (p.hand.length >= 3 || x.who.hp <= 1) ? { opt: 0, cards: cheap(opts[0].src, 2) } : no;
    case 'ice': return yes(A(x.who) > 0 || (x.who.hp > 2 && g.own(x.who).length >= 2 && !!x.who.eq.a));
    case 'hurt': return yes(A(x.who) < 0);
    case 'suit': return { btn: 'shcd'[g.rnd(4)] };
    case 'luoyi': return yes(p.hand.some(c => c.k === 'sha' || c.k === 'duel') && g.shaTargets(p).some(i => A(g.players[i]) < 0));
    case 'yiji': {
      if (p.hand.length <= p.hp) return no;
      const b = best(opts[0].tg, A);
      return b[0] > 2 ? { opt: 0, cards: cheap(opts[0].src, 1), targets: [b[1]] } : no;
    }
    case 'tuxi': {
      const t = opts[0].tg.filter(i => A(g.players[i]) < 0).sort((a, b) => A(g.players[a]) - A(g.players[b])).slice(0, opts[0].tmax);
      return t.length === 2 || (t.length && opts[0].tmax === 1 && g.rnd(3) === 0) ? { opt: 0, targets: t } : no;
    }
    case 'liuli': {
      const list = opts.map((o, i) => { const b = best(o.tg, q => -A(q)); return { i, s: b[0], t: b[1], c: cost(o.src[0]) }; }).filter(o => o.s > 0).sort((a, b) => a.c - b.c);
      return list.length ? { opt: list[0].i, cards: opts[list[0].i].src, targets: [list[0].t] } : no;
    }
    case 'victim': return { opt: 0, targets: [best(opts[0].tg, q => -A(q))[1]] };
    case 'wugu': return { picks: [[...req.picks].sort((a, b) => worth(b.card) - worth(a.card))[0].v] };
    case 'pickfrom': {
      const friend = A(x.who) > 0, judge = req.picks.find(k => k.card && x.who.judge.some(j => j.c === k.card && j.k === 'lebu'));
      if (friend && judge) return { picks: [judge.v] };
      if (friend && req.cancel) return no;
      const ok = req.picks.filter(k => !k.card || !x.who.judge.some(j => j.c === k.card));
      const list = ok.length ? ok : req.picks, s = k => !k.card ? 3.5 : { a: 6, w: 4, p: 4, m: 3 }[KINDS[k.card.k].t] || 1;
      return { picks: [[...list].sort((a, b) => s(b) - s(a))[0].v] };
    }
    case 'guicai': {
      const friend = A(x.who) > 0, ok = x.good(x.card);
      if (Math.abs(A(x.who)) < 1 || friend === ok) return no;
      const c = opts[0].src.filter(i => x.good(card(i)) === friend && worth(card(i)) < 9);
      return c.length ? { opt: 0, cards: cheap(c, 1) } : no;
    }
    case 'guanxing': {
      let left = [...x.cards]; const top = [];
      for (const j of [...p.judge].reverse()) { // xếp lá phán xét có lợi lên trước
        const f = left.find(c => j.k === 'lebu' ? c.s === 'h' : !(c.s === 's' && c.n >= 2 && c.n <= 9));
        if (f) { top.push(f); left = left.filter(c => c !== f); }
      }
      left.sort((a, b) => worth(b) - worth(a));
      top.push(...left.filter((c, i) => i < 2 || worth(c) >= 5)); left = left.filter(c => !top.includes(c));
      return { order: { top: top.map(c => c.id), bottom: left.map(c => c.id) } };
    }
  }
  return no;
}

function playPhase(g, p, req, A, cost, cheap) {
  const card = id => g.cards[id], P = i => g.players[i], cand = [];
  const shas = p.hand.filter(c => c.k === 'sha').length;
  const add = (s, i, cards, targets) => { if (s > 0) cand.push({ s: s + g.o.rng() * 0.3, a: { opt: i, cards, targets: targets || [] } }); };
  const foe = (tg, f) => tg.filter(i => A(P(i)) < 0).map(i => [f(P(i)), i]).sort((a, b) => b[0] - a[0])[0];
  const weak = q => -A(q) * 2 + (6 - q.hp) + (q.hand.length ? 0 : 2);

  req.options.forEach((o, i) => {
    const c = o.src.length === 1 ? card(o.src[0]) : null, spend = o.skill && c ? cost(c.id) : 0;
    if (o.act) switch (o.act) {
      case 'rende': {
        const f = o.tg.filter(t => A(P(t)) > 1); if (!f.length) return;
        const spare = p.hand.length - p.hp, need = p.hp < p.max && (p.f.rende || 0) < 2 ? 2 - (p.f.rende || 0) : 0, n = Math.max(spare, Math.min(need, p.hand.length));
        if (n > 0) add(2, i, cheap(o.src, n), [f.sort((a, b) => P(a).hand.length - P(b).hand.length)[0]]);
        return;
      }
      case 'zhiheng': { const junk = o.src.filter(id => cost(id) < 5 && !(isEquip(card(id).k) && !p.hand.includes(card(id)))); if (junk.length) add(1.5, i, junk); return; }
      case 'kurou': if (p.hp > 2 || (p.hp > 1 && !g.blood && p.hand.some(c => c.k === 'tao'))) add(p.hand.length < 5 ? 3 : 0, i, []); return;
      case 'fish': add(p.hand.length < p.hp ? 1 : 0, i, []); return;
      case 'fanjian': { const f = foe(o.tg, weak); if (f) add(4, i, [], [f[1]]); return; }
      case 'jieyin': { const f = o.tg.filter(t => A(P(t)) > 0); if (f.length && (p.hp < p.max || p.hand.length > p.hp)) add(4, i, cheap(o.src, 2), [f[0]]); return; }
      case 'qingnang': { const f = o.tg.filter(t => A(P(t)) > 1).sort((a, b) => P(a).hp - P(b).hp); if (f.length) add(4.5, i, cheap(o.src, 1), [f[0]]); return; }
      case 'lijian': {
        const f = o.tg.filter(t => A(P(t)) < 0).sort((a, b) => weak(P(b)) - weak(P(a))), hit = f.find(t => g.canBeHit(P(t))), by = f.find(t => t !== hit);
        if (hit !== undefined && by !== undefined) add(5, i, cheap(o.src, 1), [by, hit]);
        return;
      }
    }
    if (o.skill && c && spend > 6.5) return; // không phí lá quý vào kỹ năng chuyển bài
    const t1 = f => f && f[1] !== undefined ? [f[1]] : null;
    switch (o.k) {
      case 'sha': {
        const f = foe(o.tg, weak); if (!f || (g.can(p, 'keji') && p.hand.length > p.hp + 1 && p.hand.length < 10 && P(f[1]).hp > 1)) return;
        if (o.cmax === 2) { if (!shas && p.hand.length > 3) add(3, i, cheap(o.src, 2), [f[1]]); return; }
        if (spend > 7) return;
        const more = o.tg.filter(t => t !== f[1] && A(P(t)) < 0).slice(0, o.tmax - 1);
        add(5 - spend * 0.2, i, o.src, [f[1], ...more]); return;
      }
      case 'tao': add(p.hp <= 2 || p.hand.length > p.hp ? 7 : 2.2, i, o.src); return;
      case 'wuzhong': add(p.hand.length < 30 ? 12 : 0, i, o.src); return;
      case 'taoyuan': add(g.living().reduce((s, q) => s + (q.hp < q.max ? Math.sign(A(q)) * (q === p ? 2 : 1) : 0), 0), i, o.src); return;
      case 'wugu': add(g.living().reduce((s, q) => s + Math.sign(A(q)), 0) + 1.5, i, o.src); return;
      case 'nanman': case 'wanjian': {
        const s = g.others(p).reduce((a, q) => a - Math.max(-3, Math.min(3, A(q))) * (q.hp <= 1 ? 2 : 1), 0), l = g.lord();
        if (A(l) > 0 && l !== p && l.hp <= 1) return;
        add(s > 0 ? 6 : 0, i, o.src); return;
      }
      case 'duel': { const f = foe(o.tg, q => weak(q) - q.hand.length); if (f && (shas >= 1 || !P(f[1]).hand.length) && !g.has(P(f[1]), 'wushuang')) add(4.6, i, o.src, [f[1]]); return; }
      case 'guohe': case 'shunshou': {
        const help = o.tg.find(t => A(P(t)) > 1 && P(t).judge.some(j => j.k === 'lebu'));
        if (help !== undefined) { add(9 - spend * 0.3, i, o.src, [help]); return; }
        const f = t1(foe(o.tg.filter(t => P(t).hand.length || g.eqs(P(t)).length), q => weak(q) + (q.eq.a ? 2 : 0)));
        if (f && spend < 6) add((o.k === 'shunshou' ? 9 : 8) - spend * 0.6, i, o.src, f); return;
      }
      case 'lebu': { const f = t1(foe(o.tg, q => q.hand.length - A(q))); if (f && spend < 6.5) add(7.5 - spend * 0.4, i, o.src, f); return; }
      case 'huogong': { const f = t1(foe(o.tg, q => weak(q))); if (f && new Set(p.hand.filter(h => h !== c).map(h => h.s)).size >= 2) add(4.2, i, o.src, f); return; }
      case 'shuiyan': { const f = t1(foe(o.tg, q => weak(q) + g.eqs(q).length)); if (f) add(5.8, i, o.src, f); return; }
      case 'huoshao': { const l = g.lord(), hit = g.burnLine(p); if (A(l) > 0 && l.hp <= 1 && hit.includes(l)) return; const s = hit.reduce((a, q) => a - Math.max(-3, Math.min(3, A(q))) * (q.hp <= 1 ? 2 : 1), 0); add(s > 0 ? 6.2 : 0, i, o.src); return; }
      case 'jiedao': { const f = t1(foe(o.tg, () => 1)); if (f && g.shaTargets(P(f[0])).some(v => A(P(v)) < 0)) add(5.5, i, o.src, f); return; }
      case 'shandian': add(g.others(p).filter(q => A(q) < 0).length > g.living().length / 2 ? 1 : 0, i, o.src); return;
    }
    if (o.k && isEquip(o.k)) {
      const T = KINDS[o.k].t, old = p.eq[T];
      if (!old) add(10, i, o.src);
      else if (T === 'w' && old.k !== 'liannu' && (o.k === 'liannu' ? shas > 1 : KINDS[o.k].r > KINDS[old.k].r)) add(6, i, o.src);
      else if (g.can(p, 'xiaoji')) add(6, i, o.src);
    }
  });
  if (!cand.length) return { cancel: true };
  return cand.sort((a, b) => b.s - a.s)[0].a;
}

if (typeof module !== 'undefined' && module.exports) module.exports = ai; else root.QSAI = ai;
})(typeof self !== 'undefined' ? self : this);
