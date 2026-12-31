// Kiểm tra từng luật bằng tình huống dựng sẵn: node test/rules.js
const assert = require('assert');
const { Game } = require('../docs/engine.js');
const { HEROES, DEFAULT, build, cleanRoster, problem } = require('../docs/heroes.js');
function make(heroes, script = () => null) {
  const g = new Game({ players: heroes.map((_, i) => ({ name: 'P' + i, bot: true })), delay: 0, strict: true, rng: () => 0.5, ai: (g, p, req) => script(g, p, req) || (req.cancel ? { cancel: true } : req.buttons ? { btn: req.buttons[0].v } : req.picks ? { picks: [req.picks[0].v] } : { opt: 0, cards: req.options[0].src.slice(0, req.options[0].cmin), targets: req.options[0].tg.slice(0, req.options[0].tmin) }) });
  heroes.forEach((h, i) => { const p = g.players[i]; p.role = i ? 'rebel' : 'lord'; g.setHero(p, h); });
  g.turn = 0; g.phase = 'play'; g.players[0].f = { sha: 0 };
  g.take = (f) => { const i = g.deck.findIndex(f); assert(i >= 0); return g.deck.splice(i, 1)[0]; };
  g.give = (i, k, f = () => true) => { const c = g.take(c => c.k === k && f(c)); g.players[i].hand.push(c); return c; };
  g.wear = (i, k) => { const c = g.take(c => c.k === k), z = require('../docs/engine.js').KINDS[k].t; g.players[i].eq[z] = c; };
  g.next = f => g.deck.unshift(g.take(f));
  g.use = async (i, c, tg) => { const p = g.players[i], T = tg.map(x => g.players[x]); const u = await g.play(p, c.k, [c.id], '', T); await g.resolve(p, u, T); g.flush(); };
  return g;
}
const yes = kinds => (g, p, req) => { const i = req.options.findIndex(o => kinds.includes(o.k) || kinds.includes(o.act) || kinds.includes(o.skill)); return i >= 0 ? { opt: i, cards: req.options[i].src.slice(0, req.options[i].cmin), targets: req.options[i].tg.slice(0, req.options[i].tmin) } : null; };
const black = c => c.s === 's' || c.s === 'c';
// Bộ tướng thử: đổi kỹ năng của Quan Vũ thành danh sách sk
const mod = sk => build(cleanRoster(DEFAULT.map(h => h.id === 'guanyu' ? Object.assign({}, h, { sk }) : h)));
const withSkill = (sk, script) => { const g = make(['caocao', 'ganning', 'zhangfei'], script); g.H = mod(sk); g.setHero(g.players[0], 'guanyu'); return g; };
// Bàn có người 1 (Quan Vũ + Hoàng Nguyệt Anh) đang úp cả hai tướng
const downed = (script, a = 'guanyu', b = 'huangyueying') => { const g = make(['caocao', 'ganning', 'zhangfei'], script); g.o.hidden = true; g.setHero(g.players[1], a, b); return g; };
const T = {
  async 'Bỏ luật Chủ công: không cộng máu, không còn chủ công kỹ'() {
    const g = make(['caocao', 'ganning', 'zhangfei', 'guanyu', 'machao']); assert.equal(g.players[0].max, 4); assert(!Object.values(HEROES).some(h => h.sk.some(s => /Chủ công kỹ/.test(s[1]))));
  },
  async 'Úp tướng: chưa có tên, phe, giới tính và kỹ năng'() {
    const g = downed(), [a, p, c] = g.players; assert.equal(g.nm(p), 'P1'); assert.equal(g.fac(p), null); assert.equal(g.sex(p), null); assert.equal(p.skills.size, 0); assert(!p.fish);
    const see = g.view(0).players[1], own = g.view(1).players[1]; assert.equal(see.hero, null); assert.equal(see.hero2, null); assert(see.two); assert.equal(own.hero, 'guanyu');
    assert(!/Quan Vũ|Nguyệt Anh|guanyu|huangyueying/.test(JSON.stringify(g.view(0)))); // không lộ ở bất kỳ đâu
    g.flip(p, 1); assert.equal(g.nm(p), 'Hoàng Nguyệt Anh'); assert.equal(g.fac(p), 'shu'); assert.equal(g.sex(p), 'f'); assert(!p.fish); assert(g.has(p, 'jizhi') && !g.has(p, 'wusheng')); assert.equal(g.view(0).players[1].hero, null);
    g.flip(p, 0); assert(p.fish); assert.equal(g.sex(p), 'm'); // lật đủ hai tướng mới nhận Âm Dương Ngư
  },
  async 'Úp tướng: dùng kỹ năng thì tự lật đúng tướng đó'() {
    const g = downed(yes(['Võ Thánh'])), p = g.players[1]; g.give(1, 'shan', c => c.s === 'h'); assert(await g.respond(p, 'sha', 'thử', { src: g.players[0] })); assert.deepEqual(p.down, [false, true]);
  },
  async 'Úp tướng: kỹ năng tự kích hoạt thì hỏi, từ chối thì vẫn úp'() {
    let ans = null; const g = downed((g, p, r) => r.ctx.t === 'expose' && ans ? { btn: 'y' } : null), p = g.players[1]; g.turn = 1; p.f = { sha: 0 };
    await g.use(1, g.give(1, 'wuzhong'), []); assert.equal(p.hand.length, 2); assert.deepEqual(p.down, [true, true]);
    ans = 1; await g.use(1, g.give(1, 'wuzhong'), []); assert.equal(p.hand.length, 5); assert.deepEqual(p.down, [true, false]);
  },
  async 'Úp tướng: tử trận thì lộ, Hỏa Thiêu không lan qua người còn úp'() {
    const g = make(['caocao', 'guanyu', 'zhangfei', 'ganning']); g.o.hidden = true; g.setHero(g.players[2], 'zhangfei'); assert.deepEqual(g.burnLine(g.players[0]).map(p => p.i), [1]); g.flip(g.players[2], 0); assert.deepEqual(g.burnLine(g.players[0]).map(p => p.i), [1, 2]);
    const h = downed(); await h.damage(h.players[2], h.players[1], 9, null); assert.equal(h.view(0).players[1].hero, 'guanyu');
  },
  async 'Bộ bài: đúng số lá mở rộng theo wiki'() {
    const d = require('../docs/engine.js').buildDeck(), n = f => d.filter(f).length;
    assert.equal(d.length, 146); assert.equal(n(c => c.el === 'f'), 5); assert.equal(n(c => c.el === 't'), 9); assert(d.every(c => c.el !== 'f' || !black(c)) && d.every(c => c.el !== 't' || black(c)));
    assert.deepEqual(['sha', 'shan', 'tao', 'wuxie', 'huogong', 'huoshao', 'shuiyan'].map(k => n(c => c.k === k)), [44, 24, 12, 7, 3, 3, 2]);
  },
  async 'Hỏa Sát và Lôi Sát: như Sát, gây đúng loại sát thương'() {
    for (const el of ['f', 't']) {
      const g = make(['zhangfei', 'ganning'], yes(['shan'])), last = () => g.fx.filter(f => f.t === 'dmg').pop();
      const c = g.give(0, 'sha', c => c.el === el); assert(g.playOpts(g.players[0]).some(o => o.k === 'sha' && o.src[0] === c.id)); await g.use(0, c, [1]); assert.equal(last().el, el); assert.equal(g.players[1].hp, 3);
      g.give(1, 'shan'); await g.use(0, g.give(0, 'sha', c => c.el === el), [1]); assert.equal(g.players[1].hp, 3);
    }
    const g = make(['guanyu', 'ganning']); const c = g.give(0, 'sha', c => c.el === 'f'); assert.deepEqual(g.conv(g.players[0], 'sha').map(x => x.skill), ['']); // Võ Thánh không làm mất thuộc tính
  },
  async 'Hỏa Công: mở bài, bỏ lá cùng chất để đốt'() {
    let g = make(['zhangfei', 'ganning'], (g, p, r) => r.ctx.t === 'burn' ? { opt: 0, cards: [r.options[0].src[0]] } : null); const p = g.players[1];
    g.give(1, 'shan', c => c.s === 'd'); const d = g.give(0, 'tao', c => c.s === 'd'); await g.use(0, g.give(0, 'huogong'), [1]); assert.equal(p.hp, 3); assert(!g.players[0].hand.includes(d)); assert.equal(p.hand.length, 1);
    g.give(0, 'sha', black); await g.use(0, g.give(0, 'huogong'), [1]); assert.equal(p.hp, 3); // không cùng chất
  },
  async 'Hỏa Thiêu Liên Doanh: người kế tiếp và người cùng phe liền kề'() {
    const g = make(['caocao', 'guanyu', 'zhangfei', 'ganning', 'machao']); await g.use(0, g.give(0, 'huoshao'), []); assert.deepEqual(g.players.map(p => p.max - p.hp), [0, 1, 1, 0, 0]);
    const h = make(['liubei', 'guanyu', 'ganning', 'zhangfei']); assert.deepEqual(h.burnLine(h.players[0]).map(p => p.i), [1, 3]); // hàng ngũ nối qua chính mình
  },
  async 'Thủy Yêm Thất Quân: bỏ hết trang bị hoặc nhận sát thương lôi'() {
    let ans = 'y'; const g = make(['zhangfei', 'ganning'], (g, p, r) => r.ctx.t === 'flood' ? { btn: ans } : null), p = g.players[1], opt = () => g.playOpts(g.players[0]).some(o => o.k === 'shuiyan');
    const c = g.give(0, 'shuiyan'); assert(!opt()); g.wear(1, 'liannu'); g.wear(1, 'bagua'); assert(opt()); await g.use(0, c, [1]); assert.equal(g.eqs(p).length, 0); assert.equal(p.hp, 4);
    ans = 'n'; g.wear(1, 'renwang'); await g.use(0, g.give(0, 'shuiyan'), [1]); assert.equal(g.eqs(p).length, 1); assert.equal(p.hp, 3); assert.equal(g.fx.filter(f => f.t === 'dmg').pop().el, 't');
  },
  async 'Sát thương hỏa và lôi được ghi đúng loại'() {
    let g = withSkill([{ n: 'Lửa', t: 'trig', when: 'hurt', act: 'fire', v: 1 }]); const last = () => g.fx.filter(f => f.t === 'dmg').pop();
    await g.damage(g.players[1], g.players[0], 1, null); assert.equal(last().el, 'f'); assert.equal(last().p, 1); assert.equal(g.players[1].hp, 3);
    g = make(['zhangfei', 'ganning']); const p = g.players[0]; p.judge.push({ c: g.take(c => c.k === 'shandian'), k: 'shandian' }); g.next(c => c.s === 's' && c.n === 5);
    await g.takeTurn(p); assert.equal(p.hp, 1); assert.equal(last().el, 't');
  },
  async 'Huyết Chiến: còn 3 người thì Đào chỉ như Sát hoặc Thiểm'() {
    const g = make(['caocao', 'ganning', 'zhangfei', 'huatuo', 'daqiao'], yes(['shan', 'tao'])), [a, b, , d, e] = g.players; const c = g.give(0, 'tao', c => c.s === 'h'); a.hp = 2;
    assert(!g.blood); assert(g.playOpts(a).some(o => o.k === 'tao'));
    g.players[2].alive = false; assert(!g.blood); b.alive = false; assert(g.blood);
    assert.deepEqual(g.playOpts(a).filter(o => o.src.includes(c.id)).map(o => o.k), ['sha']);
    g.give(3, 'shan', c => c.s === 'd'); d.hand.push(g.take(c => c.k === 'tao' && c.s === 'h')); // Cấp Cứu dùng được mọi lá đỏ, kể cả lá Đào
    assert.deepEqual(g.conv(d, 'tao').map(x => [x.skill, x.id]), d.hand.map(c => ['Cấp Cứu', c.id])); assert.equal(d.hand.length, 2);
    for (const left of [1, 0]) { a.hp = 1; await g.damage(b, a, 1, null); assert.equal(a.hp, 1); assert.equal(d.hand.length, left); }
    e.hand.push(g.take(c => c.k === 'tao' && c.s === 'd')); assert.equal(g.conv(e, 'lebu').length, 1); // Quốc Sắc vẫn dùng được Đào ♦
    await g.use(0, g.give(0, 'sha'), [4]); assert.equal(e.hp, 3); assert.equal(e.hand.length, 0); // đánh Đào làm Thiểm
    const h = make(['caocao', 'ganning', 'zhangfei']); assert(!h.blood); // ván 3 người thì không áp dụng
  },
  async 'Kỹ năng tự tạo: chuyển bài'() {
    const g = withSkill([{ n: 'Thử', t: 'conv', from: 'b', to: 'duel' }]), p = g.players[0]; g.give(0, 'shan', c => c.s === 'd'); const c = g.give(0, 'sha', black);
    const o = g.playOpts(p).filter(o => o.skill === 'Thử'); assert.equal(o.length, 1); assert.deepEqual([o[0].k, o[0].src[0]], ['duel', c.id]);
  },
  async 'Kỹ năng tự tạo: chỉ số'() {
    const S = (stat, v) => ({ n: stat, t: 'stat', stat, v }), g = withSkill([S('sha', 2), S('range', 1), S('dmg', 1), S('draw', 1), S('hand', 2)]), [p, q] = g.players; p.max = p.hp = 1;
    p.f.sha = 2; g.give(0, 'sha'); assert(g.playOpts(p).some(o => o.k === 'sha')); p.f.sha = 3; assert(!g.playOpts(p).some(o => o.k === 'sha'));
    assert.equal(g.range(p), 2); await g.use(0, p.hand[0], [1]); assert.equal(q.hp, 2);
    p.hand.push(...g.top(1)); await g.takeTurn(p); assert.equal(p.hand.length, 3);
  },
  async 'Kỹ năng tự tạo: phản ứng'() {
    let g = withSkill([{ n: 'A', t: 'trig', when: 'hurt', act: 'draw', v: 2 }, { n: 'B', t: 'trig', when: 'hurt', act: 'dmg', v: 1 }]); await g.damage(g.players[1], g.players[0], 1, null);
    assert.equal(g.players[0].hand.length, 2); assert.equal(g.players[1].hp, 3);
    g = withSkill([{ n: 'C', t: 'trig', when: 'hit', act: 'heal', v: 1 }, { n: 'D', t: 'trig', when: 'kill', act: 'draw', v: 1 }]); const p = g.players[0]; p.hp = 1; g.players[1].hp = 1;
    await g.damage(p, g.players[1], 1, null); assert.equal(p.hp, 2); assert.equal(p.hand.length, 4);
  },
  async 'Bộ tướng: lọc dữ liệu xấu, báo khi thiếu tướng'() {
    const r = cleanRoster([{ id: 'x1', n: '<img onerror=1>A&"', c: '操操', f: 'wei', hp: 99, sk: ['wusheng', 'wusheng', 'constructor', { n: 'K', t: 'stat', stat: '__proto__' }, { n: 'K', t: 'trig', when: 'start', act: 'dmg', v: 1 }], img: 'javascript:1' }, { id: 'X"', n: 'B', f: 'wei' }, { id: 'x2', n: 'C', f: 'toString' }, null]);
    assert.equal(r.length, 1); assert(!/[<>&"]/.test(r[0].n)); assert.deepEqual([r[0].hp, r[0].c, r[0].sk.join(), r[0].img], [6, '操', 'wusheng', undefined]);
    assert(problem(build(r), 2, 1)); assert(!problem(HEROES, 8, 2)); assert(problem(build(DEFAULT.filter(h => h.f === 'wei')), 4, 2));
  },
  async 'Cạn bài: xào chồng bỏ, cạn cả hai thì thêm bộ mới'() {
    const g = make(['caocao', 'ganning']), p = g.players[0];
    g.discard = g.deck; g.deck = []; assert.equal(g.top(2).length, 2); assert.equal(g.cards.length, 146);
    p.hand.push(...g.deck); g.deck = []; assert.equal(g.top(3).length, 3); assert.equal(g.cards.length, 292); assert(g.cards.every((c, i) => c.id === i));
  },
  async 'Song tướng: 4+4 = 4 máu, 3+3 = 3 máu, 4+3 = 3 máu và Âm Dương Ngư'() {
    const g = make(['caocao', 'caocao']), p = g.players[1], hp = (a, b) => { g.setHero(p, a, b); return [p.max, p.fish]; };
    assert.deepEqual(hp('guanyu', 'zhangfei'), [4, false]); assert.deepEqual(hp('guojia', 'simayi'), [3, false]); assert.deepEqual(hp('guanyu', 'guojia'), [3, true]);
    assert(g.has(p, 'wusheng') && g.has(p, 'yiji')); assert.equal(p.h.f, 'shu');
  },
  async 'Âm Dương Ngư: rút 1 lá hoặc giữ thêm 2 lá, chỉ dùng một lần'() {
    let g = make(['caocao', 'ganning'], yes(['Âm Dương Ngư'])), p = g.players[0]; g.setHero(p, 'guanyu', 'guojia');
    await g.takeTurn(p); assert.equal(p.hand.length, 3); assert.equal(p.fish, false);
    g = make(['caocao', 'ganning'], (g, p, r) => r.ctx.t === 'fish' ? { btn: 'y' } : null); p = g.players[0]; g.setHero(p, 'guanyu', 'guojia'); p.hand.push(...g.top(6));
    await g.takeTurn(p); assert.equal(p.hand.length, 5); assert.equal(p.fish, false); p.hand.push(...g.top(2));
    await g.takeTurn(p); assert.equal(p.hand.length, 3);
  },
  async 'Tư Mã Ý + Chân Cơ: Quỷ Tài chỉ đổi Lạc Thần 1 lần mỗi lượt'() {
    const g = make(['caocao', 'ganning'], yes(['Quỷ Tài'])), p = g.players[0]; g.setHero(p, 'zhenji', 'simayi');
    g.give(0, 'sha', black); g.next(c => c.s === 'h'); g.next(c => c.s === 'h'); g.next(c => c.s === 'h');
    await g.takeTurn(p); assert.equal(g.logs.filter(l => /dùng Quỷ Tài/.test(l.text)).length, 1);
  },
  async 'Song tướng phải cùng phe, ai cũng được chia ít nhất một cặp'() {
    const g = make(['caocao', 'ganning']), req = { picks: ['liubei', 'luxun', 'guanyu'].map(v => ({ v })), pmin: 2, pmax: 2, sameFaction: true };
    assert.equal(g.check(req, { picks: ['liubei', 'luxun'] }), null); assert(g.check(req, { picks: ['liubei', 'guanyu'] }));
    g.o.rng = Math.random;
    for (const [n, each] of [[1, 7], [3, 7], [5, 4], [7, 3]]) for (let k = 0; k < 200; k++) {
      const hands = g.dealPairs(g.shuffle(Object.keys(HEROES)).slice(2), n, each);
      assert.equal(new Set(hands.flat()).size, n * each); for (const h of hands) assert(h.some(a => h.some(b => a !== b && HEROES[a].f === HEROES[b].f)));
    }
  },
  async 'Sát trúng khi không có Thiểm, bị né khi có'() {
    const g = make(['zhangfei', 'ganning'], yes(['shan'])), p = g.players[1];
    await g.use(0, g.give(0, 'sha'), [1]); assert.equal(p.hp, 3);
    g.give(1, 'shan'); await g.use(0, g.give(0, 'sha'), [1]); assert.equal(p.hp, 3); assert.equal(p.hand.length, 0);
  },
  async 'Vô Song cần 2 Thiểm'() {
    const g = make(['lvbu', 'ganning'], yes(['shan'])), p = g.players[1];
    g.give(1, 'shan'); await g.use(0, g.give(0, 'sha'), [1]); assert.equal(p.hp, 3);
    g.give(1, 'shan'); g.give(1, 'shan'); await g.use(0, g.give(0, 'sha'), [1]); assert.equal(p.hp, 3);
  },
  async 'Bát Quái né được khi ra đỏ, Thanh Công xuyên giáp'() {
    const g = make(['zhangfei', 'ganning'], yes(['bagua'])), p = g.players[1]; g.wear(1, 'bagua');
    g.next(c => c.s === 'h'); await g.use(0, g.give(0, 'sha'), [1]); assert.equal(p.hp, 4);
    g.next(c => c.s === 's'); await g.use(0, g.give(0, 'sha'), [1]); assert.equal(p.hp, 3);
    g.wear(0, 'qinggang'); g.next(c => c.s === 'h'); await g.use(0, g.give(0, 'sha'), [1]); assert.equal(p.hp, 2);
  },
  async 'Nhân Vương Thuẫn chặn Sát đen, không chặn Sát đỏ'() {
    const g = make(['zhangfei', 'ganning']), p = g.players[1]; g.wear(1, 'renwang');
    await g.use(0, g.give(0, 'sha', black), [1]); assert.equal(p.hp, 4);
    await g.use(0, g.give(0, 'sha', c => !black(c)), [1]); assert.equal(p.hp, 3);
  },
  async 'Vô Giải chặn cẩm nang, Vô Giải thứ hai phá lại'() {
    let n = 1; const s = (g, p, r) => r.ctx.t === 'null' && n-- > 0 ? yes(['wuxie'])(g, p, r) : null;
    let g = make(['zhangfei', 'ganning'], s); g.give(1, 'wuxie'); await g.use(0, g.give(0, 'duel'), [1]); assert.equal(g.players[1].hp, 4);
    n = 2; g = make(['zhangfei', 'ganning'], s); g.give(1, 'wuxie'); g.give(0, 'wuxie'); await g.use(0, g.give(0, 'duel'), [1]); assert.equal(g.players[1].hp, 3);
  },
  async 'Thiểm Điện + Lạc Bất Tư Thục đều được phán xét'() {
    const g = make(['zhangfei', 'ganning']), p = g.players[0];
    for (const k of ['lebu', 'shandian']) p.judge.push({ c: g.take(c => c.k === k), k });
    g.next(c => c.s === 'c'); g.next(c => c.s === 'd'); // Thiểm Điện: ♦ (trượt), Lạc: ♣ (mất ra bài)
    await g.takeTurn(p); assert.equal(p.judge.length, 0); assert.equal(g.players[1].judge.length, 1); assert(g.logs.some(l => /mất giai đoạn/.test(l.text)));
  },
  async 'Không Thành: hết bài thì không bị Sát và Quyết Đấu'() {
    const g = make(['zhangfei', 'zhugeliang']); g.give(0, 'sha'); g.give(0, 'duel');
    assert.equal(g.playOpts(g.players[0]).length, 0); g.give(1, 'shan'); assert.equal(g.playOpts(g.players[0]).length, 2);
  },
  async 'Hấp hối được cứu bằng Đào'() {
    const g = make(['sunquan', 'ganning', 'zhangfei'], yes(['tao'])); const p = g.players[0]; p.hp = 1; g.give(1, 'tao');
    await g.damage(g.players[2], p, 1, null); assert.equal(p.hp, 1);
  },
  async 'Giết Phản tặc thưởng 3 lá, Chủ công chết thì ván kết thúc'() {
    const g = make(['zhangfei', 'ganning', 'huanggai']); g.players[1].hp = 1; await g.damage(g.players[0], g.players[1], 1, null);
    assert.equal(g.players[0].hand.length, 3); assert(!g.players[1].alive);
    await assert.rejects(g.damage(g.players[2], g.players[0], 9, null)); assert.equal(g.result.side, 'rebel');
  },
  async 'Gian Hùng lấy lá Sát; Liên Doanh và Kiêu Cơ rút bù'() {
    let g = make(['zhangfei', 'caocao']); const c = g.give(0, 'sha'); await g.use(0, c, [1]); assert(g.players[1].hand.includes(c));
    g = make(['luxun', 'sunshangxiang']); g.give(0, 'shan'); await g.lose(g.players[0], [g.players[0].hand[0].id], 'discard'); assert.equal(g.players[0].hand.length, 1);
    g.wear(1, 'liannu'); await g.lose(g.players[1], [g.players[1].eq.w.id], 'discard'); assert.equal(g.players[1].hand.length, 2);
  },
  async 'Khoảng cách: ngựa, Mã Thuật, tầm vũ khí'() {
    const g = make(['machao', 'ganning', 'zhangfei', 'huanggai', 'lvmeng']), [a, b, c] = g.players;
    assert.equal(g.dist(a, c), 1); assert.equal(g.dist(c, a), 2); g.wear(0, 'jueying'); assert.equal(g.dist(b, a), 2);
    assert(!g.shaTargets(b).includes(0)); g.wear(1, 'qinggang'); assert(g.shaTargets(b).includes(0));
  },
  async 'Mỗi lượt 1 Sát, trừ Liên Nỏ và Bào Hao; Họa Kích 3 mục tiêu'() {
    const g = make(['ganning', 'huanggai', 'lvmeng']), p = g.players[0]; g.give(0, 'sha', c => !black(c)); p.f.sha = 1;
    const n = () => g.playOpts(p).filter(o => o.k === 'sha');
    assert.equal(n().length, 0); g.wear(0, 'liannu'); assert.equal(n().length, 1);
    p.eq.w = null; p.f.sha = 0; g.wear(0, 'fangtian'); assert.equal(n()[0].tmax, 3);
  },
  async 'Quỷ Tài đổi phán xét'() {
    const g = make(['caocao', 'simayi', 'zhangfei'], yes(['Quỷ Tài'])); const c = g.give(1, 'shan', c => c.s === 'd');
    g.next(c => c.s === 's'); assert.equal(await g.judge(g.players[0], 'thử', () => true), c);
  },
};
(async () => { let bad = 0; for (const k in T) try { await T[k](); console.log('đạt  ', k); } catch (e) { bad++; console.log('HỎNG ', k, e.stack.split('\n').slice(0, 4).join('\n')); } process.exit(bad ? 1 : 0); })();
