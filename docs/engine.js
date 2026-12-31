// 3QS – bộ luật. Chạy được cả trên máy chủ (Node) lẫn trong trình duyệt.
(function (root) {
'use strict';
const { HEROES, SKILLS, problem } = typeof module !== 'undefined' && module.exports ? require('./heroes.js') : root.QSH;

const SUIT = { s: '♠', h: '♥', c: '♣', d: '♦' };
const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const isRed = s => s === 'h' || s === 'd';
const isBlack = s => s === 's' || s === 'c';

// t: basic | trick | delay | w (vũ khí) | a (giáp) | p (ngựa thủ) | m (ngựa công); r: tầm đánh
const KINDS = {
  sha:    { n: 'Sát', t: 'basic', c: '殺', d: 'Tấn công 1 người trong tầm. Họ phải đánh Thiểm, nếu không sẽ mất 1 máu. Mỗi lượt dùng 1 lần.' },
  shan:   { n: 'Thiểm', t: 'basic', c: '閃', d: 'Né một lá Sát hoặc Vạn Tiễn Tề Phát.' },
  tao:    { n: 'Đào', t: 'basic', c: '桃', d: 'Hồi 1 máu cho mình, hoặc cứu người đang hấp hối.' },
  duel:   { n: 'Quyết Đấu', t: 'trick', c: '鬥', d: 'Hai bên lần lượt đánh Sát, đối phương đánh trước. Ai dừng trước mất 1 máu.' },
  nanman: { n: 'Nam Man Nhập Xâm', t: 'trick', c: '蠻', d: 'Mọi người khác phải đánh Sát, không thì mất 1 máu.' },
  wanjian:{ n: 'Vạn Tiễn Tề Phát', t: 'trick', c: '箭', d: 'Mọi người khác phải đánh Thiểm, không thì mất 1 máu.' },
  taoyuan:{ n: 'Đào Viên Kết Nghĩa', t: 'trick', c: '園', d: 'Tất cả mọi người hồi 1 máu.' },
  wugu:   { n: 'Ngũ Cốc Phong Đăng', t: 'trick', c: '穀', d: 'Lật số lá bằng số người còn sống, lần lượt mỗi người chọn 1 lá.' },
  wuzhong:{ n: 'Vô Trung Sinh Hữu', t: 'trick', c: '有', d: 'Rút 2 lá.' },
  guohe:  { n: 'Quá Hà Sách Kiều', t: 'trick', c: '拆', d: 'Bỏ 1 lá bất kỳ của người khác (trên tay, trang bị hoặc vùng phán xét).' },
  shunshou:{ n: 'Thuận Thủ Khiên Dương', t: 'trick', c: '牽', d: 'Lấy 1 lá của người ở khoảng cách 1.' },
  jiedao: { n: 'Tá Đao Sát Nhân', t: 'trick', c: '借', d: 'Buộc 1 người có vũ khí phải Sát người bạn chỉ định, nếu không họ mất vũ khí cho bạn.' },
  huogong:{ n: 'Hỏa Công', t: 'trick', c: '火', d: 'Chọn 1 người có bài trên tay, họ mở 1 lá trên tay. Bạn có thể bỏ 1 lá trên tay cùng chất để gây 1 sát thương hỏa cho họ.' },
  huoshao:{ n: 'Hỏa Thiêu Liên Doanh', t: 'trick', c: '燒', d: 'Gây 1 sát thương hỏa cho người đánh kế tiếp và những người cùng phe tướng ngồi liền kề với người đó.' },
  shuiyan:{ n: 'Thủy Yêm Thất Quân', t: 'trick', c: '淹', d: 'Chọn 1 người khác có trang bị. Họ phải bỏ toàn bộ trang bị hoặc nhận 1 sát thương lôi.' },
  wuxie:  { n: 'Vô Giải Khả Kích', t: 'trick', c: '解', d: 'Vô hiệu một lá cẩm nang đối với một người.' },
  lebu:   { n: 'Lạc Bất Tư Thục', t: 'delay', c: '樂', d: 'Đặt trước mặt người khác. Đến lượt họ phán xét: không ra ♥ thì mất giai đoạn ra bài.' },
  shandian:{ n: 'Thiểm Điện', t: 'delay', c: '電', d: 'Đặt trước mặt mình. Phán xét ra ♠ 2–9 thì mất 3 máu, nếu không chuyển sang người kế tiếp.' },
  liannu: { n: 'Gia Cát Liên Nỏ', t: 'w', r: 1, c: '弩', d: 'Tầm 1. Dùng Sát không giới hạn số lần trong lượt.' },
  qinggang:{ n: 'Thanh Công Kiếm', t: 'w', r: 2, c: '劍', d: 'Tầm 2. Sát bỏ qua giáp của mục tiêu.' },
  cixiong:{ n: 'Thư Hùng Song Cổ Kiếm', t: 'w', r: 2, c: '雙', d: 'Tầm 2. Sát người khác giới: họ bỏ 1 lá trên tay hoặc để bạn rút 1 lá.' },
  hanbing:{ n: 'Hàn Băng Kiếm', t: 'w', r: 2, c: '冰', d: 'Tầm 2. Khi Sát trúng, có thể bỏ 2 lá của mục tiêu thay vì gây sát thương.' },
  qinglong:{ n: 'Thanh Long Yển Nguyệt Đao', t: 'w', r: 3, c: '刀', d: 'Tầm 3. Sát bị né thì được Sát tiếp cùng mục tiêu.' },
  zhangba:{ n: 'Trượng Bát Xà Mâu', t: 'w', r: 3, c: '矛', d: 'Tầm 3. Dùng 2 lá trên tay làm 1 lá Sát.' },
  guanshi:{ n: 'Quán Thạch Phủ', t: 'w', r: 3, c: '斧', d: 'Tầm 3. Sát bị né thì có thể bỏ 2 lá để vẫn gây sát thương.' },
  fangtian:{ n: 'Phương Thiên Họa Kích', t: 'w', r: 4, c: '戟', d: 'Tầm 4. Nếu Sát là lá cuối trên tay, được chọn tối đa 3 mục tiêu.' },
  qilin:  { n: 'Kỳ Lân Cung', t: 'w', r: 5, c: '弓', d: 'Tầm 5. Khi Sát trúng, có thể bỏ 1 ngựa của mục tiêu.' },
  bagua:  { n: 'Bát Quái Trận', t: 'a', c: '卦', d: 'Khi cần Thiểm, có thể phán xét: ra đỏ thì coi như đã đánh Thiểm.' },
  renwang:{ n: 'Nhân Vương Thuẫn', t: 'a', c: '盾', d: 'Sát màu đen không có tác dụng với bạn.' },
  jueying:{ n: 'Tuyệt Ảnh', t: 'p', c: '馬', d: 'Ngựa +1: người khác tính khoảng cách đến bạn xa thêm 1.' },
  dilu:   { n: 'Đích Lư', t: 'p', c: '馬', d: 'Ngựa +1: người khác tính khoảng cách đến bạn xa thêm 1.' },
  zhuahuang:{ n: 'Trảo Hoàng Phi Điện', t: 'p', c: '馬', d: 'Ngựa +1: người khác tính khoảng cách đến bạn xa thêm 1.' },
  chitu:  { n: 'Xích Thố', t: 'm', c: '騎', d: 'Ngựa −1: bạn tính khoảng cách đến người khác gần hơn 1.' },
  dawan:  { n: 'Đại Uyển', t: 'm', c: '騎', d: 'Ngựa −1: bạn tính khoảng cách đến người khác gần hơn 1.' },
  zixing: { n: 'Tử Tinh', t: 'm', c: '騎', d: 'Ngựa −1: bạn tính khoảng cách đến người khác gần hơn 1.' },
};
const isEquip = k => ['w', 'a', 'p', 'm'].includes(KINDS[k].t);

// Bộ tiêu chuẩn + EX (108 lá). huosha/leisha là Sát có thuộc tính hỏa/lôi.
const DECK = {
  s: '1duel 1shandian 2bagua 2cixiong 2hanbing 3guohe 3shunshou 4guohe 4shunshou 5qinglong 5jueying 6lebu 6qinggang 7sha 7nanman 8sha 8sha 9sha 9sha 10sha 10sha 11wuxie 11shunshou 12guohe 12zhangba 13nanman 13dawan',
  h: '1taoyuan 1wanjian 2shan 2shan 3tao 3wugu 4tao 4wugu 5qilin 5chitu 6tao 6lebu 7tao 7wuzhong 8tao 8wuzhong 9tao 9wuzhong 10sha 10sha 11sha 11wuzhong 12tao 12guohe 12shandian 13shan 13zhuahuang',
  c: '1duel 1liannu 2sha 2bagua 2renwang 3sha 3guohe 4sha 4guohe 5sha 5dilu 6sha 6lebu 7sha 7nanman 8sha 8sha 9sha 9sha 10sha 10sha 11sha 11sha 12wuxie 12jiedao 13wuxie 13jiedao',
  d: '1duel 1liannu 2shan 2shan 3shan 3shunshou 4shan 4shunshou 5shan 5guanshi 6sha 6shan 7sha 7shan 8sha 8shan 9sha 9shan 10sha 10shan 11shan 11shan 12tao 12fangtian 12wuxie 13sha 13zixing',
};
// Mở rộng: Hỏa Sát, Lôi Sát, Hỏa Công, Thiểm, Đào, Vô Giải theo bộ Quân Tranh; Hỏa Thiêu Liên Doanh, Thủy Yêm Thất Quân theo Quốc Chiến.
const MORE = {
  s: '3huoshao 4leisha 5leisha 6leisha 7leisha 8leisha 13wuxie',
  h: '1wuxie 2huogong 3huogong 4huosha 5tao 6tao 7huosha 8shan 9shan 10huosha 11shan 12shan 12huoshao 13wuxie 13shuiyan',
  c: '5leisha 6leisha 7leisha 8leisha 11huoshao 12shuiyan',
  d: '2tao 3tao 4huosha 5huosha 6shan 7shan 8shan 10shan 11shan 12huogong',
};
const ELEM = { huosha: 'f', leisha: 't' };
function buildDeck() {
  const out = [];
  for (const D of [DECK, MORE]) for (const s of 'shcd') for (const x of D[s].split(' ')) {
    const m = /^(\d+)(\w+)$/.exec(x), el = ELEM[m[2]], c = { id: out.length, s, n: +m[1], k: el ? 'sha' : m[2] };
    if (el) c.el = el;
    out.push(c);
  }
  return out;
}
/** Tên, chữ và mô tả của một lá; Hỏa Sát và Lôi Sát vẫn là Sát trong mọi luật. */
const SHA_EL = { f: { n: 'Hỏa Sát', t: 'basic', c: '殺', d: 'Dùng như Sát, nhưng gây sát thương hỏa.' }, t: { n: 'Lôi Sát', t: 'basic', c: '殺', d: 'Dùng như Sát, nhưng gây sát thương lôi.' } };
const info = c => c.k === 'sha' && c.el ? SHA_EL[c.el] : KINDS[c.k];

const ROLE = { lord: 'Chủ công', loyal: 'Trung thần', rebel: 'Phản tặc', spy: 'Nội gián' };
const ROLESET = {
  2: ['lord', 'rebel'], 3: ['lord', 'rebel', 'spy'], 4: ['lord', 'loyal', 'rebel', 'spy'],
  5: ['lord', 'loyal', 'rebel', 'rebel', 'spy'], 6: ['lord', 'loyal', 'rebel', 'rebel', 'rebel', 'spy'],
  7: ['lord', 'loyal', 'loyal', 'rebel', 'rebel', 'rebel', 'spy'],
  8: ['lord', 'loyal', 'loyal', 'rebel', 'rebel', 'rebel', 'rebel', 'spy'],
};
// Song tướng: mỗi tướng góp nửa số máu gốc, phần dư 0,5 đổi thành dấu Âm Dương Ngư
const BLOOD = 'Huyết Chiến', BLOOD_TEXT = 'Từ khi bàn chỉ còn 3 người (ván bắt đầu từ 4 người trở lên), lá Đào chỉ được đánh như Sát hoặc Thiểm, không hồi máu hay cứu người được nữa. Các kỹ năng biến bài vẫn giữ nguyên, ví dụ Cấp Cứu vẫn dùng lá đỏ bất kỳ làm Đào.';
const FISH = 'Âm Dương Ngư', FISH_TEXT = 'Dùng một lần cả ván: bỏ dấu để rút 1 lá trong giai đoạn ra bài, hoặc giữ thêm 2 lá trong giai đoạn bỏ bài của lượt đó.';
const HARMFUL = new Set(['duel', 'nanman', 'wanjian', 'guohe', 'shunshou', 'jiedao', 'lebu', 'shandian', 'huogong', 'huoshao', 'shuiyan']);

class GameOver extends Error {}
class Stopped extends Error {}

const SECRET = ['guicai', 'liuli', 'ganglie', 'pickfrom'];

class Game {
  /** o: {players:[{name,bot}], dual (2 tướng), hidden (úp tướng), heroes (bảng tướng), ai, delay(ms), timeout(giây), onChange, rng} */
  constructor(o) {
    this.o = Object.assign({ delay: 900, timeout: 30, onChange() {}, rng: Math.random }, o);
    this.H = o.heroes || HEROES; // bảng tướng, có thể do chủ phòng chỉnh sửa
    this.cards = buildDeck();
    this.deck = this.shuffle([...this.cards]);
    this.discard = []; this.table = []; this.recent = []; this.logs = []; this.fx = [];
    this.seq = 0; this.rid = 0; this.turn = -1; this.turnNo = 0; this.phase = 'setup';
    this.pending = new Map(); this.result = null; this.stopped = false;
    this.players = o.players.map((p, i) => ({
      i, name: p.name, bot: !!p.bot, auto: false, role: null, hero: null, hero2: null, down: [false, false], half: false, fish: false, h: null, skills: new Set(), custom: [], hp: 0, max: 0,
      hand: [], eq: { w: null, a: null, p: null, m: null }, judge: [], act: null, alive: true, est: 0, f: {},
    }));
  }

  // ---------- tiện ích ----------
  rnd(n) { return Math.floor(this.o.rng() * n); }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /** Ghi nhận một hành động vừa diễn ra: mốc để giữ nhịp, và nhãn hiện trên tên tướng của p. */
  mark(p, text) {
    this.last = Date.now();
    if (!p) return;
    if (p === this.current()) for (const q of this.players) q.act = null; // người có lượt làm việc mới thì xóa nhãn cũ
    p.act = { text, q: ++this.seq };
  }
  /** Chờ cho đủ nhịp kể từ hành động trước, để người xem theo kịp. */
  beat() { return this.sleep(this.o.delay - (Date.now() - (this.last || 0))); }
  sleep(ms) { return ms > 0 ? new Promise(r => setTimeout(r, ms)) : Promise.resolve(); }
  changed() { this.o.onChange(this); }
  /** Tên công khai: tướng đã lật, hoặc tên người chơi nếu còn úp cả hai. */
  nm(p) { const u = this.sides(p).find(x => !x[1]); return u ? this.H[u[0]].n : p.name; }
  cn(c) { return `${info(c).n} ${RANK[c.n]}${SUIT[c.s]}`; }
  log(text, cls) { this.logs.push({ q: ++this.seq, text, cls: cls || '' }); if (this.logs.length > 200) this.logs.shift(); this.changed(); }
  effect(e) { this.fx.push(Object.assign({ q: ++this.seq }, e)); if (this.fx.length > 12) this.fx.shift(); }
  living() { return this.players.filter(p => p.alive); }
  /** Huyết Chiến: ván từ 4 người trở lên và chỉ còn tối đa 3 người sống. */
  get blood() { return this.players.length >= 4 && this.living().length <= 3; }
  others(p) { return this.living().filter(q => q !== p); }
  /** Người còn sống theo thứ tự ngồi, bắt đầu từ ghế from. */
  order(from) { const n = this.players.length, a = []; for (let k = 0; k < n; k++) { const q = this.players[(from + k) % n]; if (q.alive) a.push(q); } return a; }
  after(p) { return this.order(p.i).filter(q => q !== p); }
  current() { return this.players[this.turn]; }
  lord() { return this.players.find(p => p.role === 'lord'); }
  // ----- úp và lật tướng -----
  /** Các tướng của p: [mã, đang úp?] */
  sides(p) { return [p.hero, p.hero2].filter(Boolean).map((h, i) => [h, p.down[i], i]); }
  /** Kỹ năng đang có hiệu lực: chỉ tính tướng đã lật. */
  has(p, skill) { return p.skills.has(skill); }
  /** Có thể dùng: đã lật, hoặc còn úp nhưng lật ra là dùng được. */
  can(p, skill) { return this.has(p, skill) || this.sides(p).some(([h, d]) => d && this.H[h].ids.includes(skill)); }
  /** Tướng đang úp có kỹ năng mang tên này. */
  holder(p, name) {
    const own = this.sides(p).filter(([h]) => this.H[h].sk.some(x => x[0] === name));
    return own.some(x => !x[1]) ? null : own[0] || null;
  }
  /** Phe và giới tính công khai; null khi còn úp cả hai. */
  fac(p) { const u = this.sides(p).find(x => !x[1]); return u ? this.H[u[0]].f : null; }
  sex(p) { const u = this.sides(p).find(x => !x[1]); return u ? this.H[u[0]].g : null; }
  /** Tính lại kỹ năng theo các tướng đang lật. */
  refresh(p) {
    const up = this.sides(p).filter(x => !x[1]).map(x => this.H[x[0]]);
    p.skills = new Set(up.flatMap(h => h.ids)); p.custom = up.flatMap(h => h.cu);
  }
  flip(p, i) {
    if (!p.down[i]) return;
    const old = this.nm(p), h = this.H[i ? p.hero2 : p.hero];
    p.down[i] = false; this.refresh(p); this.mark(p, 'Lật tướng'); this.effect({ t: 'flip', p: p.i });
    this.log(`${old} lật tướng: ${h.n}.`, 'skill');
    if (p.half && !p.down[0] && !p.down[1]) { p.half = false; p.fish = true; this.log(`${this.nm(p)} nhận dấu ${FISH}.`, 'skill'); }
  }
  /** Dùng kỹ năng của tướng đang úp thì tướng đó phải lật ra. */
  expose(p, name) { const s = this.holder(p, name); if (s) this.flip(p, s[2]); }
  /** Kỹ năng tự kích hoạt: đã lật thì dùng luôn, còn úp thì hỏi có muốn lật không. */
  async may(p, skill) {
    if (this.has(p, skill)) return true;
    if (!p.alive || !this.can(p, skill)) return false;
    return this.offer(p, SKILLS[skill][0]);
  }
  async offer(p, name) {
    const s = this.holder(p, name); if (!s) return false;
    const a = await this.ask(p, { prompt: `Lật ${this.H[s[0]].n} để dùng ${name}?`, buttons: [{ v: 'y', label: 'Lật và dùng' }], cancel: 'Giữ úp', ctx: { t: 'expose', name } });
    if (a.cancel) return false;
    this.flip(p, s[2]); return true;
  }
  /** Tổng chỉ số cộng thêm từ kỹ năng tự tạo. */
  bonus(p, stat) { let n = 0; for (const c of p.custom) if (c.t === 'stat' && c.stat === stat) n += c.v; return n; }
  eqs(p) { return ['w', 'a', 'p', 'm'].map(z => p.eq[z]).filter(Boolean); }
  own(p) { return [...p.hand, ...this.eqs(p)]; }
  hasAny(p) { return p.hand.length || this.eqs(p).length || p.judge.length; }

  dist(a, b, without = []) {
    if (a === b) return 0;
    const L = this.living(), i = L.indexOf(a), j = L.indexOf(b), d = Math.abs(i - j);
    let r = Math.min(d, L.length - d);
    if (b.eq.p) r++;
    if (a.eq.m && !without.includes(a.eq.m.id)) r--;
    if (this.has(a, 'mashu')) r--;
    r += this.bonus(b, 'far') - this.bonus(a, 'near');
    return Math.max(1, r);
  }
  range(p, without = []) { return p.eq.w && !without.includes(p.eq.w.id) ? KINDS[p.eq.w.k].r + this.bonus(p, 'range') : 1 + this.bonus(p, 'range'); }
  canBeHit(t) { return !(this.has(t, 'kongcheng') && !t.hand.length); }
  shaTargets(p, without = []) {
    const r = this.range(p, without);
    return this.others(p).filter(t => this.canBeHit(t) && this.dist(p, t, without) <= r).map(t => t.i);
  }

  // ---------- hỏi người chơi ----------
  // req: {prompt, options:[{skill,k,src,cmin,cmax,tg,tmin,tmax,act}], picks, pmin, pmax, buttons, order, cancel, ctx}
  async ask(p, req) {
    if (this.stopped) throw new Stopped();
    req.id = ++this.rid; req.options = req.options || [];
    for (const o of req.options) { o.src = o.src || []; o.cmin = o.cmin || 0; o.cmax = o.cmax || 0; o.tg = o.tg || []; o.tmin = o.tmin || 0; o.tmax = o.tmax || 0; }
    if (p.bot || p.auto) {
      await this.beat();
      if (this.stopped) throw new Stopped();
      return this.auto(p, req);
    }
    const sec = req.time || this.o.timeout;
    return new Promise((resolve, reject) => {
      const e = { p, req, sec, deadline: Date.now() + sec * 1000, reject };
      e.done = v => { clearTimeout(e.timer); this.pending.delete(p.i); this.changed(); resolve(v); };
      e.timer = setTimeout(() => e.done(req.cancel ? { cancel: true } : this.auto(p, req)), sec * 1000);
      this.pending.set(p.i, e); this.changed();
    });
  }
  auto(p, req) {
    let v = null;
    try { v = this.check(req, this.o.ai(this, p, req)); } catch (e) { if (this.o.strict) throw e; }
    if (!v && this.o.strict) throw new Error('AI trả lời sai: ' + req.ctx.t);
    return v || this.fallback(req);
  }
  fallback(req) {
    if (req.cancel) return { cancel: true };
    if (req.buttons) return { btn: req.buttons[0].v };
    if (req.picks) return { picks: req.picks.slice(0, req.pmin).map(x => x.v) };
    if (req.order) return { order: { top: req.order, bottom: [] } };
    const o = req.options[0];
    return { o, cards: o.src.slice(0, o.cmin), targets: o.tg.slice(0, o.tmin) };
  }
  /** Kiểm tra câu trả lời; trả null nếu không hợp lệ. */
  check(req, a) {
    if (!a || typeof a !== 'object') return null;
    const list = x => Array.isArray(x) && new Set(x).size === x.length ? x : null;
    if (a.cancel) return req.cancel ? { cancel: true } : null;
    if ('btn' in a) return req.buttons && req.buttons.some(b => b.v === a.btn) ? { btn: a.btn } : null;
    if ('picks' in a) {
      const l = list(a.picks);
      return req.picks && l && l.length >= req.pmin && l.length <= req.pmax && l.every(v => req.picks.some(x => x.v === v)) && (!req.sameFaction || l.every(h => this.H[h].f === this.H[l[0]].f)) ? { picks: l } : null;
    }
    if (a.order) {
      const t = list(a.order.top), b = list(a.order.bottom);
      if (!req.order || !t || !b) return null;
      const all = [...t, ...b];
      return all.length === req.order.length && new Set(all).size === all.length && all.every(x => req.order.includes(x)) ? { order: { top: t, bottom: b } } : null;
    }
    const o = Number.isInteger(a.opt) ? req.options[a.opt] : null, c = list(a.cards || []), t = list(a.targets || []);
    if (!o || !c || !t || c.length < o.cmin || c.length > o.cmax || t.length < o.tmin || t.length > o.tmax) return null;
    if (!c.every(x => o.src.includes(x)) || !t.every(x => o.tg.includes(x))) return null;
    if (o.act === 'lijian' && !this.canBeHit(this.players[t[1]])) return null;
    return { o, cards: c, targets: t };
  }
  answer(i, rid, raw) {
    const e = this.pending.get(i);
    if (!e || e.req.id !== rid) return false;
    const v = this.check(e.req, raw);
    if (!v) return false;
    e.done(v); return true;
  }
  setAuto(i, on) {
    const p = this.players[i]; if (p.auto === on) return;
    p.auto = on;
    const e = this.pending.get(i);
    if (on && e) e.done(this.auto(p, e.req)); else this.changed();
  }
  stop() { this.stopped = true; for (const e of this.pending.values()) { clearTimeout(e.timer); e.reject(new Stopped()); } this.pending.clear(); }
  async confirm(p, prompt, ctx, yes = 'Có', no = 'Không') { return (await this.ask(p, { prompt, buttons: [{ v: 'y', label: yes }, { v: 'n', label: no }], ctx })).btn === 'y'; }

  // ---------- di chuyển bài ----------
  /** Bài nằm hết trên tay mọi người: thêm một bộ bài mới (id nối tiếp) để ván chơi tiếp. */
  addDeck() {
    const more = buildDeck(); for (const c of more) c.id += this.cards.length;
    this.cards.push(...more); this.discard.push(...more); this.log('Đã cạn bài, xào thêm một bộ mới.', 'turn');
  }
  top(n) {
    const out = [];
    while (out.length < n) {
      if (!this.deck.length) { if (!this.discard.length) this.addDeck(); this.deck = this.shuffle(this.discard); this.discard = []; }
      out.push(this.deck.shift());
    }
    return out;
  }
  draw(p, n, why) { if (!p.alive || n <= 0) return []; const c = this.top(n); p.hand.push(...c); this.log(`${this.nm(p)} rút ${c.length} lá${why ? ` (${why})` : ''}.`); return c; }
  /** Lấy bài khỏi tay/trang bị của p, đưa đến: 'table' | 'discard' | người chơi. */
  async lose(p, ids, to, noRefill) {
    let hand = 0, eq = 0; const got = [];
    for (const id of ids) {
      const i = p.hand.findIndex(c => c.id === id);
      if (i >= 0) { got.push(p.hand.splice(i, 1)[0]); hand++; continue; }
      for (const z in p.eq) if (p.eq[z] && p.eq[z].id === id) { got.push(p.eq[z]); p.eq[z] = null; eq++; }
    }
    if (to === 'table') this.table.push(...got); else if (to === 'discard') this.discard.push(...got); else to.hand.push(...got);
    if (p.alive) {
      if (hand && !p.hand.length && !noRefill && await this.may(p, 'lianying')) this.draw(p, 1, 'Liên Doanh');
      if (eq && await this.may(p, 'xiaoji')) this.draw(p, 2 * eq, 'Kiêu Cơ');
    }
    return got;
  }
  show(p, cards, label) { for (const c of cards) this.recent.push({ c, by: p ? p.i : -1, label }); while (this.recent.length > 12) this.recent.shift(); }
  flush() { this.discard.push(...this.table); this.table = []; }
  fromTable(cards) { const got = cards.filter(c => this.table.includes(c)); this.table = this.table.filter(c => !got.includes(c)); return got; }
  heal(p, n, why) {
    const h = Math.min(n, p.max - p.hp); if (!p.alive || h <= 0) return;
    p.hp += h; this.effect({ t: 'heal', p: p.i, n: h }); this.log(`${this.nm(p)} hồi ${h} máu${why ? ` (${why})` : ''}.`, 'heal');
  }

  // ---------- suy đoán phe công khai cho máy ----------
  lean(s, t, sign) { // sign −1: gây hại, +1: giúp
    if (!s || s === t || s.role === 'lord') return;
    const v = t.role === 'lord' ? 2 : Math.max(-1, Math.min(1, t.est)) * 0.7;
    s.est = Math.max(-4, Math.min(4, s.est + sign * v));
  }

  // ---------- các cách đánh ra một loại bài ----------
  /** Lá đơn nào của p có thể dùng làm `kind`? */
  conv(p, kind) {
    const blood = this.blood;
    const out = p.hand.filter(c => c.k === kind && !(blood && kind === 'tao')).map(c => ({ skill: '', id: c.id }));
    const add = (skill, cs) => { for (const c of cs) if (c.k !== kind || (blood && kind === 'tao')) out.push({ skill, id: c.id }); }; // Huyết Chiến: Đào thật vẫn làm nguyên liệu cho Cấp Cứu
    if (blood && (kind === 'sha' || kind === 'shan')) add(BLOOD, p.hand.filter(c => c.k === 'tao'));
    const hidden = this.sides(p).filter(x => x[1]).flatMap(x => this.H[x[0]].cu);
    for (const s of [...p.custom, ...hidden]) if (s.t === 'conv' && s.to === kind) add(s.n, this.own(p).filter(c => s.from === 'r' ? isRed(c.s) : s.from === 'b' ? isBlack(c.s) : c.s === s.from || c.k === s.from));
    if (kind === 'sha' && this.can(p, 'wusheng')) add('Võ Thánh', this.own(p).filter(c => isRed(c.s)));
    if (kind === 'sha' && this.can(p, 'longdan')) add('Long Đảm', p.hand.filter(c => c.k === 'shan'));
    if (kind === 'shan' && this.can(p, 'longdan')) add('Long Đảm', p.hand.filter(c => c.k === 'sha'));
    if (kind === 'shan' && this.can(p, 'qingguo')) add('Khuynh Quốc', p.hand.filter(c => isBlack(c.s)));
    if (kind === 'tao' && this.can(p, 'jijiu') && this.current() !== p) add('Cấp Cứu', this.own(p).filter(c => isRed(c.s)));
    if (kind === 'guohe' && this.can(p, 'qixi')) add('Kỳ Tập', this.own(p).filter(c => isBlack(c.s)));
    if (kind === 'lebu' && this.can(p, 'guose')) add('Quốc Sắc', this.own(p).filter(c => c.s === 'd'));
    return out;
  }
  respOpts(p, kind) {
    const o = this.conv(p, kind).map(x => ({ skill: x.skill, k: kind, src: [x.id], cmin: 1, cmax: 1 }));
    if (kind === 'sha' && p.eq.w && p.eq.w.k === 'zhangba' && p.hand.length >= 2) o.push({ skill: 'Trượng Bát Xà Mâu', k: 'sha', src: p.hand.map(c => c.id), cmin: 2, cmax: 2 });
    return o;
  }
  mkUse(p, k, cards, skill) {
    const cs = cards.map(id => this.cards[id]), red = cs.every(c => isRed(c.s)), black = cs.every(c => isBlack(c.s));
    return { by: p, k, cards: cs, skill, color: !cs.length ? '' : red ? 'r' : black ? 'b' : '', suit: cs.length === 1 ? cs[0].s : '', el: k === 'sha' && !skill && cs.length === 1 && cs[0].el || '' };
  }
  async play(p, k, cards, skill, targets) {
    if (skill) this.expose(p, skill);
    const use = this.mkUse(p, k, cards, skill);
    if (k === 'sha' && this.current() === p && this.phase === 'play') p.f.shaPlayed = true;
    const name = use.el ? SHA_EL[use.el].n : KINDS[k].n;
    this.show(p, use.cards, name); this.mark(p, name);
    const as = skill ? ` (${skill})` : '', what = use.cards.length ? `${name} ${use.cards.map(c => RANK[c.n] + SUIT[c.s]).join('+')}` : name;
    this.effect({ t: 'use', p: p.i, k, tg: (targets || []).map(t => t.i) });
    this.log(`${this.nm(p)} đánh ${what}${as}${targets && targets.length ? ` → ${targets.map(t => this.nm(t)).join(', ')}` : ''}.`);
    await this.lose(p, cards, 'table');
    return use;
  }
  /** Yêu cầu p đánh Sát/Thiểm để đáp trả. Trả về use hoặc null. */
  async respond(p, kind, prompt, ctx) {
    let bagua = false;
    while (p.alive) {
      const options = this.respOpts(p, kind);
      if (kind === 'shan' && !ctx.noArmor && !bagua && p.eq.a && p.eq.a.k === 'bagua') options.push({ skill: 'Bát Quái Trận', act: 'bagua' });
      if (!options.length) return null;
      const a = await this.ask(p, { prompt, options, cancel: 'Bỏ qua', ctx: Object.assign({ t: 'resp', kind }, ctx) });
      if (a.cancel) return null;
      if (a.o.act === 'bagua') {
        bagua = true;
        const c = await this.judge(p, 'Bát Quái Trận', x => isRed(x.s));
        if (isRed(c.s)) return this.mkUse(p, 'shan', [], 'Bát Quái Trận');
        continue;
      }
      return this.play(p, kind, a.cards, a.o.skill);
    }
    return null;
  }

  // ---------- phán xét ----------
  async judge(p, reason, good) {
    await this.beat();
    let c = this.top(1)[0];
    this.table.push(c); this.show(p, [c], 'Phán xét'); this.mark(p, 'Phán xét'); this.log(`${this.nm(p)} phán xét ${reason}: ${this.cn(c)}.`, 'judge');
    for (const q of this.order(this.turn < 0 ? 0 : this.turn)) if (this.can(q, 'guicai') && q.hand.length) {
      const selfLoop = q === p && reason === 'Lạc Thần'; // Tư Mã Ý + Chân Cơ: mỗi lượt đổi 1 lần, tránh rút vô hạn
      if (selfLoop && p.f.guicai) continue;
      const a = await this.ask(q, { prompt: `Quỷ Tài: ${this.nm(p)} phán xét ${reason} ra ${this.cn(c)}. Đổi lá phán xét?`, show: [c], options: [{ skill: 'Quỷ Tài', src: q.hand.map(x => x.id), cmin: 1, cmax: 1 }], cancel: 'Không đổi', ctx: { t: 'guicai', who: p, card: c, good } });
      if (!a.cancel) {
        if (selfLoop) p.f.guicai = true;
        this.expose(q, 'Quỷ Tài'); c = this.cards[a.cards[0]]; this.show(q, [c], 'Quỷ Tài'); this.mark(q, 'Quỷ Tài');
        this.log(`${this.nm(q)} dùng Quỷ Tài đổi thành ${this.cn(c)}.`, 'skill');
        await this.lose(q, a.cards, 'table');
      }
    }
    await this.beat();
    if (p.alive && await this.may(p, 'tiandu')) { p.hand.push(...this.fromTable([c])); this.log(`${this.nm(p)} nhận lá phán xét (Thiên Đố).`, 'skill'); }
    return c;
  }

  // ---------- sát thương, hấp hối, tử trận ----------
  async damage(src, t, n, use) {
    if (!t.alive) return;
    await this.beat(); this.mark();
    const el = use && use.el || ''; // '' thường, 'f' hỏa, 't' lôi
    t.hp -= n; this.effect({ t: 'dmg', p: t.i, n, el });
    this.log(`${this.nm(t)} mất ${n} máu${src ? ` do ${this.nm(src)}` : ''}${{ f: ' vì lửa', t: ' vì sét' }[el] || ''} (còn ${Math.max(0, t.hp)}).`, 'dmg');
    if (t.hp <= 0) await this.dying(t, src);
    if (src && src !== t) await this.trigger(src, 'hit', t);
    if (!t.alive) return;
    const s = src && src.alive ? src : null;
    if (s && s !== t) { await this.trigger(t, 'hurt', s); if (!t.alive) return; }
    if (use && use.cards.some(c => this.table.includes(c)) && await this.may(t, 'jianxiong')) { const g = this.fromTable(use.cards); if (g.length) { t.hand.push(...g); this.log(`${this.nm(t)} lấy ${g.map(c => this.cn(c)).join(', ')} (Gian Hùng).`, 'skill'); } }
    if (this.can(t, 'fankui') && s && s !== t && this.own(s).length) {
      const id = await this.pickFrom(t, s, `Phản Quỹ: lấy 1 lá của ${this.nm(s)}?`, { gain: true, cancel: 'Không' });
      if (id !== null) { this.expose(t, 'Phản Quỹ'); this.log(`${this.nm(t)} lấy 1 lá của ${this.nm(s)} (Phản Quỹ).`, 'skill'); await this.lose(s, [id], t); }
    }
    if (this.can(t, 'ganglie') && s && s !== t && await this.confirm(t, `Cương Liệt nhắm vào ${this.nm(s)}?`, { t: 'hurt', who: s })) {
      this.expose(t, 'Cương Liệt');
      const c = await this.judge(t, 'Cương Liệt', x => x.s !== 'h');
      if (c.s !== 'h' && s.alive) {
        let paid = false;
        if (s.hand.length >= 2) {
          const a = await this.ask(s, { prompt: 'Cương Liệt: bỏ 2 lá trên tay hoặc mất 1 máu.', options: [{ skill: '', src: s.hand.map(x => x.id), cmin: 2, cmax: 2 }], cancel: 'Mất 1 máu', ctx: { t: 'ganglie' } });
          if (!a.cancel) { paid = true; this.log(`${this.nm(s)} bỏ 2 lá.`); this.show(s, a.cards.map(i => this.cards[i]), 'Bỏ'); await this.lose(s, a.cards, 'discard'); }
        }
        if (!paid) await this.damage(t, s, 1, null);
      }
    }
    if (await this.may(t, 'yiji')) for (let k = 0; k < n && t.alive; k++) {
      let got = this.draw(t, 2, 'Di Kế').map(c => c.id);
      while (got.length && this.others(t).length) {
        const a = await this.ask(t, { prompt: 'Di Kế: chọn bài vừa rút để chia cho người khác.', options: [{ skill: 'Di Kế', src: got, cmin: 1, cmax: got.length, tg: this.others(t).map(q => q.i), tmin: 1, tmax: 1 }], cancel: 'Giữ lại', ctx: { t: 'yiji' } });
        if (a.cancel) break;
        const q = this.players[a.targets[0]];
        this.log(`${this.nm(t)} cho ${this.nm(q)} ${a.cards.length} lá.`); this.lean(t, q, 1);
        await this.lose(t, a.cards, q); got = got.filter(x => !a.cards.includes(x));
      }
    }
  }
  /** Kỹ năng tự tạo dạng "khi … thì …". other: người gây ra hoặc người bị tác động. */
  async trigger(p, when, other) {
    const hidden = this.sides(p).filter(x => x[1]).flatMap(x => this.H[x[0]].cu);
    for (const s of [...p.custom, ...hidden]) {
      if (s.t !== 'trig' || s.when !== when || !p.alive) continue;
      if (s.act !== 'draw' && s.act !== 'heal' && !(other && other !== p && other.alive)) continue;
      if (s.act === 'heal' && p.hp >= p.max) continue;
      if (hidden.includes(s) && this.holder(p, s.n) && !await this.offer(p, s.n)) continue;
      if (s.act === 'draw') this.draw(p, s.v, s.n);
      else if (s.act === 'heal') this.heal(p, s.v, s.n);
      else if (other && other !== p && other.alive) {
        if (['dmg', 'fire', 'thunder'].includes(s.act)) {
          if (!await this.confirm(p, `${s.n}: gây ${s.v} sát thương${{ fire: ' hỏa', thunder: ' lôi' }[s.act] || ''} cho ${this.nm(other)}?`, { t: 'hurt', who: other })) continue;
          this.log(`${this.nm(p)} dùng ${s.n}.`, 'skill'); await this.damage(p, other, s.v, { cards: [], el: { fire: 'f', thunder: 't' }[s.act] || '' });
        } else for (let k = 0; k < s.v && this.own(other).length; k++) {
          const gain = s.act === 'steal', id = await this.pickFrom(p, other, `${s.n}: ${gain ? 'lấy' : 'bỏ'} 1 lá của ${this.nm(other)}?`, { gain, cancel: 'Không' });
          if (id === null) break;
          if (!k) this.log(`${this.nm(p)} dùng ${s.n}.`, 'skill');
          await this.takeOne(p, other, id, gain);
        }
      }
    }
  }
  async loseHp(p, n) {
    this.last = Date.now(); p.hp -= n; this.effect({ t: 'dmg', p: p.i, n }); this.log(`${this.nm(p)} mất ${n} máu (còn ${Math.max(0, p.hp)}).`, 'dmg');
    if (p.hp <= 0) await this.dying(p, null);
  }
  async dying(t, killer) {
    this.log(`${this.nm(t)} đang hấp hối!`, 'dmg');
    for (const p of this.order(this.turn)) {
      while (t.hp <= 0 && p.alive) {
        const options = this.respOpts(p, 'tao');
        if (!options.length) break;
        const a = await this.ask(p, { prompt: p === t ? `Bạn đang hấp hối, cần ${1 - t.hp} lá Đào!` : `${this.nm(t)} đang hấp hối, cần ${1 - t.hp} lá Đào. Cứu không?`, options, cancel: 'Không cứu', ctx: { t: 'save', who: t } });
        if (a.cancel) break;
        await this.play(p, 'tao', a.cards, a.o.skill, [t]);
        this.lean(p, t, 1);
        this.heal(t, 1);
      }
      if (t.hp > 0) return;
    }
    await this.die(t, killer);
  }
  async die(t, killer) {
    const old = this.nm(t), hid = t.down.some(Boolean); t.alive = false; t.hp = 0; t.down = [false, false]; t.half = false;
    if (hid) this.log(`${old} lộ tướng: ${this.sides(t).map(x => this.H[x[0]].n).join(' + ')}.`, 'skill');
    this.discard.push(...t.hand, ...this.eqs(t), ...t.judge.map(j => j.c));
    t.hand = []; t.eq = { w: null, a: null, p: null, m: null }; t.judge = [];
    this.effect({ t: 'die', p: t.i }); this.log(`${this.nm(t)} tử trận. Vai: ${ROLE[t.role]}.`, 'die');
    const alive = this.living(), has = r => alive.some(p => p.role === r);
    if (t.role === 'lord') this.end(alive.length === 1 && alive[0].role === 'spy' ? 'spy' : 'rebel');
    if (!has('rebel') && !has('spy')) this.end('lord');
    if (this.blood && !this.bloodOn) { this.bloodOn = true; this.log(`${BLOOD}! Còn ${alive.length} người: lá Đào chỉ đánh được như Sát hoặc Thiểm.`, 'die'); }
    if (killer && killer.alive) {
      if (t.role === 'rebel') this.draw(killer, 3, 'thưởng hạ Phản tặc');
      else if (t.role === 'loyal' && killer.role === 'lord') { this.log('Chủ công giết nhầm Trung thần, mất toàn bộ bài.', 'die'); await this.lose(killer, this.own(killer).map(c => c.id), 'discard'); }
      if (killer !== t) await this.trigger(killer, 'kill', null);
    }
  }
  end(side) {
    const win = p => side === 'lord' ? p.role === 'lord' || p.role === 'loyal' : p.role === side;
    this.result = { side, winners: this.players.filter(win).map(p => p.i) };
    this.phase = 'over';
    this.log({ lord: 'Chủ công và Trung thần chiến thắng!', rebel: 'Phản tặc chiến thắng!', spy: 'Nội gián chiến thắng!' }[side], 'win');
    throw new GameOver();
  }

  // ---------- chọn bài của người khác ----------
  /** Trả về id lá bài (hoặc null nếu bỏ qua). zones có thể gồm vùng phán xét. */
  async pickFrom(p, t, prompt, { judge = false, gain = false, cancel = null } = {}) {
    const picks = [];
    if (t.hand.length) picks.push({ v: 'hand', label: `Bài trên tay (${t.hand.length})` });
    for (const c of this.eqs(t)) picks.push({ v: 'c' + c.id, card: c, label: 'Trang bị' });
    if (judge) for (const j of t.judge) picks.push({ v: 'c' + j.c.id, card: j.c, label: KINDS[j.k].n });
    if (!picks.length) return null;
    const a = picks.length === 1 && !cancel ? { picks: [picks[0].v] } : await this.ask(p, { prompt, picks, pmin: 1, pmax: 1, cancel, ctx: { t: 'pickfrom', who: t, gain } });
    if (a.cancel) return null;
    return a.picks[0] === 'hand' ? t.hand[this.rnd(t.hand.length)].id : +a.picks[0].slice(1);
  }
  async takeOne(p, t, id, gain) {
    const j = t.judge.findIndex(x => x.c.id === id), c = this.cards[id], wasHand = t.hand.some(x => x.id === id);
    this.log(gain ? `${this.nm(p)} lấy ${wasHand ? '1 lá trên tay' : this.cn(c)} của ${this.nm(t)}.` : `${this.nm(p)} bỏ ${this.cn(c)} của ${this.nm(t)}.`);
    if (!gain) this.show(t, [c], 'Bị bỏ');
    if (j >= 0) { t.judge.splice(j, 1); if (gain) p.hand.push(c); else this.discard.push(c); return; }
    await this.lose(t, [id], gain ? p : 'discard');
  }

  // ---------- Vô Giải Khả Kích ----------
  /** good: hiệu ứng này có lợi cho t không. Trả true nếu bị vô hiệu. */
  async nullified(k, src, t, good, depth = 0) {
    for (const p of this.order(this.turn)) while (p.alive) {
      const options = this.respOpts(p, 'wuxie');
      if (!options.length) break;
      const prompt = depth ? `${this.nm(src)} vừa dùng Vô Giải Khả Kích. Phá lại?` : `${KINDS[k].n}${src ? ` của ${this.nm(src)}` : ''} sắp tác động lên ${t === p ? 'bạn' : this.nm(t)}. Vô hiệu?`;
      const a = await this.ask(p, { prompt, options, cancel: 'Bỏ qua', time: Math.min(12, this.o.timeout), ctx: { t: 'null', who: t, good, k, src } });
      if (a.cancel) break;
      await this.play(p, 'wuxie', a.cards, a.o.skill);
      if (await this.may(p, 'jizhi')) this.draw(p, 1, 'Tập Trí');
      this.lean(p, t, good ? -0.5 : 0.5);
      if (!await this.nullified('wuxie', p, t, !good, depth + 1)) { if (!depth) this.log(`${KINDS[k].n} lên ${this.nm(t)} bị vô hiệu.`); return true; }
    }
    return false;
  }

  // ---------- Sát ----------
  async slash(p, use, targets) {
    const done = [];
    for (let t of targets) {
      if (!t.alive || !p.alive) continue;
      this.lean(p, t, -1);
      if (this.can(t, 'liuli')) {
        const options = [];
        for (const c of this.own(t)) {
          const tg = this.shaTargets(t, [c.id]).filter(i => i !== p.i && !targets.includes(this.players[i]) && !done.includes(i));
          if (tg.length) options.push({ skill: 'Lưu Ly', src: [c.id], cmin: 1, cmax: 1, tg, tmin: 1, tmax: 1 });
        }
        if (options.length) {
          const a = await this.ask(t, { prompt: `${this.nm(p)} Sát bạn. Lưu Ly: bỏ 1 lá để chuyển sang người khác?`, options, cancel: 'Không', ctx: { t: 'liuli' } });
          if (!a.cancel) {
            const q = this.players[a.targets[0]]; this.expose(t, 'Lưu Ly');
            this.log(`${this.nm(t)} dùng Lưu Ly chuyển Sát sang ${this.nm(q)}.`, 'skill'); this.show(t, [this.cards[a.cards[0]]], 'Lưu Ly');
            this.mark(t, 'Lưu Ly'); this.effect({ t: 'use', p: t.i, k: 'sha', tg: [q.i] });
            await this.lose(t, a.cards, 'discard'); this.lean(t, q, -1); t = q;
          }
        }
      }
      done.push(t.i);
      await this.slashOne(p, use, t);
    }
  }
  weapon(p, k) { return p.eq.w && p.eq.w.k === k; }
  async slashOne(p, use, t) {
    if (this.weapon(p, 'cixiong') && this.sex(p) && this.sex(t) && this.sex(p) !== this.sex(t)) {
      const a = t.hand.length ? await this.ask(t, { prompt: `Thư Hùng Song Cổ Kiếm: bỏ 1 lá trên tay hoặc để ${this.nm(p)} rút 1 lá.`, options: [{ skill: '', src: t.hand.map(c => c.id), cmin: 1, cmax: 1 }], cancel: 'Để họ rút', ctx: { t: 'cixiong' } }) : { cancel: true };
      if (a.cancel) this.draw(p, 1, 'Thư Hùng Song Cổ Kiếm'); else { this.log(`${this.nm(t)} bỏ 1 lá.`); this.show(t, [this.cards[a.cards[0]]], 'Bỏ'); await this.lose(t, a.cards, 'discard'); }
    }
    let locked = false;
    if (await this.may(p, 'tieqi')) { locked = isRed((await this.judge(p, 'Thiết Kỵ', c => isRed(c.s))).s); if (locked) this.log(`${this.nm(t)} không thể né.`, 'skill'); }
    const noArmor = !!this.weapon(p, 'qinggang');
    if (!noArmor && t.eq.a && t.eq.a.k === 'renwang' && use.color === 'b') { this.log(`Nhân Vương Thuẫn chặn Sát đen.`); return; }
    let dodged = false;
    if (!locked) {
      const need = this.has(p, 'wushuang') ? 2 : 1;
      let got = 0;
      while (got < need && await this.respond(t, 'shan', `${this.nm(p)} Sát bạn. Đánh Thiểm${need > 1 ? ` (${got + 1}/${need})` : ''}?`, { src: p, noArmor, need: need - got })) got++;
      dodged = got >= need;
    }
    if (!p.alive || !t.alive) return;
    if (dodged) {
      if (this.weapon(p, 'qinglong')) {
        const u = this.canBeHit(t) ? await this.respond(p, 'sha', `Thanh Long Yển Nguyệt Đao: Sát tiếp ${this.nm(t)}?`, { chase: t }) : null;
        if (u) await this.slash(p, u, [t]);
        return;
      }
      const cost = this.weapon(p, 'guanshi') ? this.own(p).filter(c => c !== p.eq.w).map(c => c.id) : [];
      if (cost.length < 2) return;
      const a = await this.ask(p, { prompt: `Quán Thạch Phủ: bỏ 2 lá để vẫn gây sát thương cho ${this.nm(t)}?`, options: [{ skill: '', src: cost, cmin: 2, cmax: 2 }], cancel: 'Không', ctx: { t: 'axe', who: t } });
      if (a.cancel) return;
      this.log(`${this.nm(p)} dùng Quán Thạch Phủ.`, 'skill'); this.show(p, a.cards.map(i => this.cards[i]), 'Bỏ'); await this.lose(p, a.cards, 'discard');
    }
    if (this.weapon(p, 'hanbing') && this.own(t).length && await this.confirm(p, `Hàn Băng Kiếm: bỏ 2 lá của ${this.nm(t)} thay vì gây sát thương?`, { t: 'ice', who: t }, 'Bỏ 2 lá', 'Gây sát thương')) {
      for (let k = 0; k < 2 && this.own(t).length; k++) await this.takeOne(p, t, await this.pickFrom(p, t, `Hàn Băng Kiếm: bỏ lá thứ ${k + 1}.`), false);
      return;
    }
    if (this.weapon(p, 'qilin') && (t.eq.p || t.eq.m)) {
      const picks = [t.eq.p, t.eq.m].filter(Boolean).map(c => ({ v: 'c' + c.id, card: c, label: 'Ngựa' }));
      const a = await this.ask(p, { prompt: `Kỳ Lân Cung: bỏ 1 ngựa của ${this.nm(t)}?`, picks, pmin: 1, pmax: 1, cancel: 'Không', ctx: { t: 'pickfrom', who: t, gain: false } });
      if (!a.cancel) await this.takeOne(p, t, +a.picks[0].slice(1), false);
    }
    await this.damage(p, t, 1 + this.bonus(p, 'dmg') + (p.f.luoyi && this.current() === p ? 1 : 0), use);
  }

  async duel(p, t, use) {
    let a = t, b = p; // a phải đánh trước
    while (a.alive && b.alive) {
      const need = this.has(b, 'wushuang') ? 2 : 1; let ok = true;
      for (let k = 0; k < need && ok; k++) ok = !!await this.respond(a, 'sha', `Quyết Đấu với ${this.nm(b)}: đánh Sát${need > 1 ? ` (${k + 1}/${need})` : ''}?`, { src: b, duel: true, need: need - k });
      if (!ok) break;
      [a, b] = [b, a];
    }
    if (a.alive) await this.damage(b.alive ? b : null, a, 1 + (b === p && p.f.luoyi && this.current() === p ? 1 : 0), use);
  }

  // ---------- giải quyết bài dùng trong lượt ----------
  async resolve(p, use, targets) {
    const k = use.k, T = KINDS[k].t;
    if (T === 'trick' && await this.may(p, 'jizhi')) this.draw(p, 1, 'Tập Trí');
    if (isEquip(k)) {
      const c = this.fromTable(use.cards)[0], old = p.eq[T];
      if (old) await this.lose(p, [old.id], 'discard');
      p.eq[T] = c; this.changed(); return;
    }
    const t = targets[0];
    switch (k) {
      case 'sha': return this.slash(p, use, targets);
      case 'tao': return this.heal(p, 1);
      case 'wuzhong': if (!await this.nullified(k, p, p, true)) this.draw(p, 2); return;
      case 'lebu': case 'shandian': {
        const c = this.fromTable(use.cards)[0];
        if (k === 'lebu') this.lean(p, t, -1);
        (k === 'lebu' ? t : p).judge.push({ c, k }); this.changed(); return;
      }
      case 'duel':
        this.lean(p, t, -1);
        if (!await this.nullified(k, p, t, false) && t.alive && p.alive) await this.duel(p, t, use);
        return;
      case 'guohe': case 'shunshou': {
        const gain = k === 'shunshou';
        if (!t.judge.length) this.lean(p, t, -0.5);
        if (await this.nullified(k, p, t, false) || !this.hasAny(t)) return;
        const id = await this.pickFrom(p, t, `${gain ? 'Lấy' : 'Bỏ'} 1 lá của ${this.nm(t)}.`, { judge: true, gain });
        if (id !== null) await this.takeOne(p, t, id, gain);
        return;
      }
      case 'jiedao': {
        const victims = this.shaTargets(t);
        if (!victims.length) return; // vd. mục tiêu duy nhất vừa hết bài (Không Thành)
        const v = this.players[victims.length === 1 ? victims[0] : (await this.ask(p, { prompt: `Chọn người mà ${this.nm(t)} phải Sát.`, options: [{ skill: '', tg: victims, tmin: 1, tmax: 1 }], ctx: { t: 'victim' } })).targets[0]];
        this.log(`${this.nm(p)} ép ${this.nm(t)} Sát ${this.nm(v)}.`);
        if (await this.nullified(k, p, t, false)) return;
        const u = v.alive && this.canBeHit(v) ? await this.respond(t, 'sha', `Tá Đao Sát Nhân: Sát ${this.nm(v)}, nếu không ${this.nm(p)} lấy vũ khí của bạn.`, { chase: v }) : null;
        if (u) await this.slash(t, u, [v]);
        else if (t.eq.w && p.alive) { this.log(`${this.nm(p)} lấy ${KINDS[t.eq.w.k].n}.`); await this.lose(t, [t.eq.w.id], p); }
        return;
      }
      case 'nanman': case 'wanjian': {
        const need = k === 'nanman' ? 'sha' : 'shan';
        for (const q of this.after(p)) {
          if (!q.alive || await this.nullified(k, p, q, false)) continue;
          if (!await this.respond(q, need, `${KINDS[k].n}: đánh ${KINDS[need].n} hoặc mất 1 máu.`, { src: p })) await this.damage(p.alive ? p : null, q, 1, use);
        }
        return;
      }
      case 'huogong': {
        this.lean(p, t, -0.5);
        if (await this.nullified(k, p, t, false) || !t.alive || !p.alive || !t.hand.length) return;
        const c = this.cards[(await this.ask(t, { prompt: `Hỏa Công của ${this.nm(p)}: chọn 1 lá trên tay để mở ra.`, options: [{ skill: '', src: t.hand.map(x => x.id), cmin: 1, cmax: 1 }], ctx: { t: 'reveal' } })).cards[0]];
        this.show(t, [c], 'Mở ra'); this.mark(t, 'Mở bài'); this.log(`${this.nm(t)} mở ra ${this.cn(c)}.`);
        const src = p.hand.filter(x => x.s === c.s).map(x => x.id);
        if (!src.length) { this.log(`${this.nm(p)} không có lá ${SUIT[c.s]} để đốt.`); return; }
        const a = await this.ask(p, { prompt: `Bỏ 1 lá ${SUIT[c.s]} để gây 1 sát thương hỏa cho ${t === p ? 'chính mình' : this.nm(t)}?`, show: [c], options: [{ skill: '', src, cmin: 1, cmax: 1 }], cancel: 'Không', ctx: { t: 'burn', who: t } });
        if (a.cancel) return;
        this.show(p, [this.cards[a.cards[0]]], 'Bỏ'); this.log(`${this.nm(p)} bỏ ${this.cn(this.cards[a.cards[0]])}.`);
        await this.lose(p, a.cards, 'discard');
        await this.damage(p, t, 1, Object.assign({}, use, { el: 'f' }));
        return;
      }
      case 'huoshao': {
        const line = this.burnLine(p); this.effect({ t: 'use', p: p.i, k, tg: line.map(q => q.i) });
        this.log(`Hỏa Thiêu Liên Doanh lan tới ${line.map(q => this.nm(q)).join(', ')}.`);
        for (const q of line) this.lean(p, q, -0.5);
        for (const q of line) if (q.alive && !await this.nullified(k, p, q, false)) await this.damage(p.alive ? p : null, q, 1, Object.assign({}, use, { el: 'f' }));
        return;
      }
      case 'shuiyan': {
        this.lean(p, t, -0.7);
        if (await this.nullified(k, p, t, false) || !t.alive || !this.eqs(t).length) return;
        if (await this.confirm(t, `Thủy Yêm Thất Quân của ${this.nm(p)}: bỏ toàn bộ trang bị hoặc nhận 1 sát thương lôi.`, { t: 'flood' }, 'Bỏ trang bị', 'Nhận sát thương')) {
          const es = this.eqs(t); this.show(t, es, 'Bỏ'); this.mark(t, 'Bỏ trang bị'); this.log(`${this.nm(t)} bỏ ${es.map(c => this.cn(c)).join(', ')}.`);
          await this.lose(t, es.map(c => c.id), 'discard');
        } else await this.damage(p.alive ? p : null, t, 1, Object.assign({}, use, { el: 't' }));
        return;
      }
      case 'taoyuan':
        for (const q of this.order(p.i)) if (q.alive && q.hp < q.max && !await this.nullified(k, p, q, true)) this.heal(q, 1);
        return;
      case 'wugu': {
        const pool = this.top(this.living().length); this.table.push(...pool); this.show(null, pool, 'Ngũ Cốc');
        this.log(`Ngũ Cốc lật ra: ${pool.map(c => this.cn(c)).join(', ')}.`);
        for (const q of this.order(p.i)) {
          const left = pool.filter(c => this.table.includes(c)); if (!left.length) break;
          if (!q.alive || await this.nullified(k, p, q, true)) continue;
          const c = left.length === 1 ? left[0] : this.cards[+(await this.ask(q, { prompt: 'Ngũ Cốc Phong Đăng: chọn 1 lá.', picks: left.map(c => ({ v: 'c' + c.id, card: c, label: '' })), pmin: 1, pmax: 1, ctx: { t: 'wugu' } })).picks[0].slice(1)];
          q.hand.push(...this.fromTable([c])); this.log(`${this.nm(q)} chọn ${this.cn(c)}.`);
        }
        return;
      }
    }
  }

  /** Mục tiêu của Hỏa Thiêu Liên Doanh: người kế tiếp và những người cùng phe ngồi liền nhau thành một hàng với họ. */
  burnLine(p) {
    const around = this.after(p), first = around[0], line = [first]; if (!first) return [];
    const ff = this.fac(first); // người còn úp tướng chưa có phe
    for (let i = 1; ff && i < around.length && this.fac(around[i]) === ff; i++) line.push(around[i]);
    if (ff && this.fac(p) === ff) for (let i = around.length - 1; i > 0 && ff && this.fac(around[i]) === ff && !line.includes(around[i]); i--) line.push(around[i]);
    return line;
  }

  // ---------- lựa chọn trong giai đoạn ra bài ----------
  playOpts(p) {
    const out = [], O = (o) => out.push(Object.assign({ skill: '', src: [], cmin: 0, cmax: 0, tg: [], tmin: 0, tmax: 0 }, o));
    const others = this.others(p), idx = a => a.map(q => q.i), far = this.has(p, 'qicai');
    const shaOK = ids => p.f.sha < 1 + this.bonus(p, 'sha') || this.has(p, 'paoxiao') || (this.weapon(p, 'liannu') && !ids.includes(p.eq.w.id));
    const sha = (x) => {
      if (!shaOK(x.src)) return;
      const without = x.cmax === 1 ? x.src : [], tg = this.shaTargets(p, without);
      const last = p.hand.length === x.cmax && x.src.every(id => p.hand.some(c => c.id === id)) && x.cmax > 0;
      if (tg.length) O(Object.assign(x, { tg, tmin: 1, tmax: this.weapon(p, 'fangtian') && last ? 3 : 1 }));
    };
    for (const x of this.respOpts(p, 'sha')) sha(x);
    const guohe = idx(others.filter(q => this.hasAny(q))), lebu = idx(others.filter(q => !this.has(q, 'qianxun') && !q.judge.some(j => j.k === 'lebu')));
    for (const x of this.conv(p, 'guohe')) if (guohe.length) O({ skill: x.skill, k: 'guohe', src: [x.id], cmin: 1, cmax: 1, tg: guohe, tmin: 1, tmax: 1 });
    for (const x of this.conv(p, 'lebu')) if (lebu.length) O({ skill: x.skill, k: 'lebu', src: [x.id], cmin: 1, cmax: 1, tg: lebu, tmin: 1, tmax: 1 });
    const each = (k, id, skill) => {
      const one = tg => { if (!tg) O({ skill, k, src: [id], cmin: 1, cmax: 1 }); else if (tg.length) O({ skill, k, src: [id], cmin: 1, cmax: 1, tg: idx(tg), tmin: 1, tmax: 1 }); };
      if (isEquip(k) || ['wuzhong', 'nanman', 'wanjian', 'taoyuan', 'wugu'].includes(k)) one();
      else if (k === 'tao') { if (p.hp < p.max && (skill || !this.blood)) one(); }
      else if (k === 'huoshao') one();
      else if (k === 'huogong') one(this.living().filter(q => q.hand.some(c => c.id !== id)));
      else if (k === 'shuiyan') one(others.filter(q => this.eqs(q).length));
      else if (k === 'shandian') { if (!p.judge.some(j => j.k === 'shandian')) one(); }
      else if (k === 'duel') one(others.filter(q => this.canBeHit(q)));
      else if (k === 'shunshou') one(others.filter(q => this.hasAny(q) && !this.has(q, 'qianxun') && (far || this.dist(p, q, [id]) <= 1)));
      else if (k === 'jiedao') one(others.filter(q => q.eq.w && this.shaTargets(q).length));
    };
    for (const c of p.hand) each(c.k, c.id, '');
    for (const k of ['tao', 'duel', 'shunshou', 'nanman', 'wanjian', 'huogong', 'huoshao', 'shuiyan']) for (const x of this.conv(p, k)) if (x.skill) each(k, x.id, x.skill);
    for (const [h, d, i] of this.sides(p)) if (d) O({ skill: `Lật ${this.H[h].n}`, act: 'flip' + i });
    if (p.fish) O({ skill: FISH, act: 'fish' });
    const hand = p.hand.map(c => c.id), all = this.own(p).map(c => c.id), males = others.filter(q => this.sex(q) === 'm');
    if (this.can(p, 'rende') && hand.length) O({ skill: 'Nhân Đức', act: 'rende', src: hand, cmin: 1, cmax: hand.length, tg: idx(others), tmin: 1, tmax: 1 });
    if (this.can(p, 'zhiheng') && !p.f.zhiheng && all.length) O({ skill: 'Chế Hành', act: 'zhiheng', src: all, cmin: 1, cmax: all.length });
    if (this.can(p, 'kurou')) O({ skill: 'Khổ Nhục', act: 'kurou' });
    if (this.can(p, 'fanjian') && !p.f.fanjian && hand.length) O({ skill: 'Phản Gián', act: 'fanjian', tg: idx(others), tmin: 1, tmax: 1 });
    if (this.can(p, 'jieyin') && !p.f.jieyin && hand.length >= 2) { const tg = idx(males.filter(q => q.hp < q.max)); if (tg.length) O({ skill: 'Kết Nhân', act: 'jieyin', src: hand, cmin: 2, cmax: 2, tg, tmin: 1, tmax: 1 }); }
    if (this.can(p, 'qingnang') && !p.f.qingnang && hand.length) { const tg = idx(this.living().filter(q => q.hp < q.max)); if (tg.length) O({ skill: 'Thanh Nang', act: 'qingnang', src: hand, cmin: 1, cmax: 1, tg, tmin: 1, tmax: 1 }); }
    if (this.can(p, 'lijian') && !p.f.lijian && all.length && males.length >= 2) O({ skill: 'Ly Gián', act: 'lijian', src: all, cmin: 1, cmax: 1, tg: idx(males), tmin: 2, tmax: 2, hint: 'Người chọn trước sẽ khiêu chiến người chọn sau.' });
    return out;
  }
  async skillAct(p, a) {
    const T = a.targets.map(i => this.players[i]), t = T[0], sk = a.o.skill, act = a.o.act;
    if (act === 'flip0' || act === 'flip1') return this.flip(p, +act[4]);
    this.expose(p, sk);
    this.log(`${this.nm(p)} dùng ${sk}${T.length ? ` → ${T.map(q => this.nm(q)).join(', ')}` : ''}.`, 'skill');
    this.mark(p, sk); this.effect({ t: 'use', p: p.i, k: '', skill: sk, tg: a.targets });
    if (act !== 'rende' && a.cards.length) this.show(p, a.cards.map(i => this.cards[i]), sk);
    switch (act) {
      case 'rende': {
        this.lean(p, t, 0.5); await this.lose(p, a.cards, t, true); // không kích hoạt Liên Doanh, tránh cho bài vô hạn nếu một tướng có cả hai kỹ năng
        const b = p.f.rende || 0; p.f.rende = b + a.cards.length; if (b < 2 && p.f.rende >= 2) this.heal(p, 1, 'Nhân Đức'); return;
      }
      case 'fish': p.fish = false; this.draw(p, 1); return;
      case 'zhiheng': p.f.zhiheng = true; await this.lose(p, a.cards, 'discard'); this.draw(p, a.cards.length); return;
      case 'kurou': await this.loseHp(p, 1); if (p.alive) this.draw(p, 2); return;
      case 'fanjian': {
        p.f.fanjian = true; this.lean(p, t, -1);
        const s = (await this.ask(t, { prompt: `Phản Gián của ${this.nm(p)}: đoán chất lá bài bạn sắp lấy.`, buttons: Object.keys(SUIT).map(v => ({ v, label: SUIT[v] })), ctx: { t: 'suit' } })).btn;
        const c = p.hand[this.rnd(p.hand.length)];
        this.show(p, [c], sk); this.log(`${this.nm(t)} đoán ${SUIT[s]}, lấy được ${this.cn(c)}.`);
        await this.lose(p, [c.id], t);
        if (c.s !== s) await this.damage(p, t, 1, null);
        return;
      }
      case 'jieyin': p.f.jieyin = true; this.lean(p, t, 1); await this.lose(p, a.cards, 'discard'); this.heal(p, 1); this.heal(t, 1); return;
      case 'qingnang': p.f.qingnang = true; this.lean(p, t, 1); await this.lose(p, a.cards, 'discard'); this.heal(t, 1); return;
      case 'lijian': p.f.lijian = true; this.lean(p, t, -0.5); this.lean(p, T[1], -0.5); await this.lose(p, a.cards, 'discard'); await this.duel(t, T[1], null); return;
    }
  }

  // ---------- một lượt ----------
  async takeTurn(p) {
    await this.beat();
    for (const q of this.players) q.act = null;
    this.turn = p.i; this.turnNo++; this.recent = [];
    p.f = { sha: 0 };
    this.phase = 'start'; this.log(`— Lượt của ${this.nm(p)} —`, 'turn');
    const down = this.sides(p).filter(x => x[1]);
    if (down.length) {
      const buttons = down.map(([h, , i]) => ({ v: String(i), label: `Lật ${this.H[h].n}` })); if (down.length > 1) buttons.push({ v: 'all', label: 'Lật cả hai' });
      const r = await this.ask(p, { prompt: 'Đầu lượt: lật tướng?', buttons, cancel: 'Giữ úp', ctx: { t: 'flip' } });
      if (!r.cancel) for (const [, , i] of down) if (r.btn === 'all' || +r.btn === i) this.flip(p, i);
    }
    if (this.has(p, 'guanxing')) {
      const cs = this.top(Math.min(5, this.living().length));
      if (cs.length) {
        // Để tạm trên bàn trong lúc xếp, tránh thất lạc bài nếu ván bị dừng.
        this.table.push(...cs);
        const a = await this.ask(p, { prompt: 'Quan Tinh: chạm lần lượt các lá muốn đặt lên đầu chồng bài. Lá không chọn sẽ xuống đáy.', order: cs.map(c => c.id), show: cs, ctx: { t: 'guanxing', cards: cs } });
        this.fromTable(cs);
        this.deck.unshift(...a.order.top.map(i => this.cards[i])); this.deck.push(...a.order.bottom.map(i => this.cards[i]));
        this.mark(p, 'Quan Tinh');
        this.log(`${this.nm(p)} dùng Quan Tinh: ${a.order.top.length} lá trên, ${a.order.bottom.length} lá dưới.`, 'skill');
      }
    }
    if (this.has(p, 'luoshen')) for (;;) {
      const c = await this.judge(p, 'Lạc Thần', x => isBlack(x.s));
      if (!isBlack(c.s)) break;
      p.hand.push(...this.fromTable([c]));
    }
    await this.trigger(p, 'start', null);
    this.flush();

    this.phase = 'judge';
    let skip = false;
    for (const j of [...p.judge].reverse()) { // lá đặt sau phán xét trước
      if (!p.alive) break;
      if (!p.judge.includes(j)) continue;
      p.judge.splice(p.judge.indexOf(j), 1); this.table.push(j.c);
      if (j.k === 'lebu') {
        if (!await this.nullified('lebu', null, p, false) && (await this.judge(p, 'Lạc Bất Tư Thục', c => c.s === 'h')).s !== 'h') { skip = true; this.log(`${this.nm(p)} mất giai đoạn ra bài.`); }
      } else {
        const boom = c => c.s === 's' && c.n >= 2 && c.n <= 9;
        const hit = !await this.nullified('shandian', null, p, false) && boom(await this.judge(p, 'Thiểm Điện', c => !boom(c)));
        if (hit) await this.damage(null, p, 3, { cards: [j.c], el: 't' });
        else {
          const next = [...this.after(p), p].find(q => !q.judge.some(x => x.k === 'shandian'));
          (next || p).judge.unshift({ c: this.fromTable([j.c])[0], k: 'shandian' }); this.log(`Thiểm Điện chuyển sang ${this.nm(next || p)}.`);
        }
      }
      this.flush();
    }
    this.flush();
    if (!p.alive) return;

    this.phase = 'draw'; await this.drawPhase(p);

    if (!skip) {
      this.phase = 'play';
      for (let acts = 0; p.alive; acts++) {
        if (acts > 150 && (p.bot || p.auto)) break; // chặn máy lặp mãi với kỹ năng tự tạo
        const options = this.playOpts(p);
        const a = await this.ask(p, { prompt: 'Lượt của bạn: chọn bài hoặc kỹ năng.', options, cancel: 'Kết thúc lượt', time: this.o.timeout * 2, ctx: { t: 'play' } });
        if (a.cancel) break;
        this.recent = [];
        if (a.o.act) await this.skillAct(p, a);
        else {
          const T = a.targets.map(i => this.players[i]);
          if (a.o.k === 'sha') p.f.sha++;
          const use = await this.play(p, a.o.k, a.cards, a.o.skill, T);
          await (p.bot || p.auto ? this.beat() : this.sleep(this.o.delay * 0.4));
          await this.resolve(p, use, T);
        }
        this.flush(); this.changed();
      }
    }
    if (!p.alive) return;

    this.phase = 'discard';
    const MAX_HAND = 40; // trần kỹ thuật, vì bài không bao giờ cạn
    let over = p.hand.length - p.hp - this.bonus(p, 'hand');
    if (over > 0 && !p.f.shaPlayed && await this.may(p, 'keji')) { this.log(`${this.nm(p)} không phải bỏ bài (Khắc Kỷ).`, 'skill'); over = 0; }
    else if (over > 0 && p.fish && await this.confirm(p, `Bạn phải bỏ ${over} lá. Dùng ${FISH} để giữ thêm 2 lá?`, { t: 'fish', over }, 'Dùng', 'Không dùng')) {
      p.fish = false; over -= 2; this.log(`${this.nm(p)} dùng ${FISH}, giữ thêm 2 lá.`, 'skill');
    }
    over = Math.max(over, p.hand.length - MAX_HAND);
    if (over > 0) {
      const a = await this.ask(p, { prompt: `Bỏ ${over} lá để còn ${p.hand.length - over} lá.`, options: [{ skill: '', src: p.hand.map(c => c.id), cmin: over, cmax: over }], ctx: { t: 'discard' } });
      this.mark(p, 'Bỏ bài'); this.show(p, a.cards.map(i => this.cards[i]), 'Bỏ'); this.log(`${this.nm(p)} bỏ ${over} lá.`); await this.lose(p, a.cards, 'discard');
    }
    this.phase = 'end';
    await this.trigger(p, 'end', null);
    if (await this.may(p, 'biyue')) this.draw(p, 1, 'Bế Nguyệt');
  }
  async drawPhase(p) {
    let n = 2 + this.bonus(p, 'draw');
    if (this.has(p, 'yingzi')) n++;
    if (this.has(p, 'tuxi')) {
      const tg = this.others(p).filter(q => q.hand.length).map(q => q.i);
      if (tg.length) {
        const a = await this.ask(p, { prompt: 'Đột Kích: chọn 1–2 người để lấy bài thay vì rút.', options: [{ skill: 'Đột Kích', tg, tmin: 1, tmax: Math.min(2, tg.length) }], cancel: 'Rút bài', ctx: { t: 'tuxi' } });
        if (!a.cancel) {
          this.mark(p, 'Đột Kích'); this.effect({ t: 'use', p: p.i, k: '', skill: 'Đột Kích', tg: a.targets });
          this.log(`${this.nm(p)} dùng Đột Kích → ${a.targets.map(i => this.nm(this.players[i])).join(', ')}.`, 'skill');
          for (const i of a.targets) { const t = this.players[i]; this.lean(p, t, -0.5); if (t.hand.length) await this.lose(t, [t.hand[this.rnd(t.hand.length)].id], p); }
          this.changed(); return;
        }
      }
    }
    if (this.has(p, 'luoyi') && await this.confirm(p, 'Lõa Y: rút ít đi 1 lá, lượt này Sát và Quyết Đấu gây thêm 1 sát thương?', { t: 'luoyi' })) { p.f.luoyi = true; n--; this.log(`${this.nm(p)} dùng Lõa Y.`, 'skill'); }
    this.mark(p, p.f.luoyi ? 'Lõa Y' : 'Rút bài'); this.draw(p, n);
  }

  // ---------- cả ván ----------
  /** key: chủ tướng (giới tính); key2: phó tướng cùng phe nếu chơi 2 tướng. */
  setHero(p, key, key2) {
    const a = this.H[key], b = key2 && this.H[key2];
    p.hero = key; p.hero2 = key2 || null; p.h = a;
    p.down = this.o.hidden ? [true, !!b] : [false, false]; this.refresh(p);
    const hp = b ? (a.hp + b.hp) / 2 : a.hp;
    p.half = hp % 1 > 0 && !!this.o.hidden; p.fish = hp % 1 > 0 && !p.half; // úp tướng: lật đủ hai tướng mới nhận dấu
    p.max = Math.max(1, Math.floor(hp)); p.hp = p.max;
  }
  /** Chia tối đa 7 tướng mỗi người (bàn đông thì ít hơn). Ai cũng có ít nhất một cặp cùng phe. */
  dealPairs(pool, n, each) {
    const f = h => this.H[h].f;
    const hands = Array.from({ length: n }, () => {
      const a = pool.find(h => pool.some(x => x !== h && f(x) === f(h))), b = pool.find(x => x !== a && f(x) === f(a));
      for (const h of [a, b]) pool.splice(pool.indexOf(h), 1);
      return [a, b];
    });
    for (const h of hands) h.push(...pool.splice(0, each - 2));
    return hands.map(h => h.sort((a, b) => f(a).localeCompare(f(b)))); // cùng phe nằm cạnh nhau
  }
  async setup() {
    const n = this.players.length, k = this.o.dual ? 2 : 1, roles = this.shuffle([...ROLESET[n]]), why = problem(this.H, n, k);
    if (why) throw new Error(why);
    this.players.forEach((p, i) => { p.role = roles[i]; });
    const lord = this.lord(); this.log(`${lord.name} là Chủ công.`, 'turn');
    const pool = this.shuffle(Object.keys(this.H).filter(h => !this.H[h].off)), each = Math.min(k > 1 ? 7 : 5, Math.floor(pool.length / n));
    const pick = (p, list) => this.ask(p, { prompt: `Bạn là ${ROLE[p.role]}. ${k > 1 ? 'Chọn 2 tướng cùng phe' : 'Chọn tướng'}.`, picks: list.map(h => ({ v: h, hero: h })), pmin: k, pmax: k, sameFaction: k > 1, time: k * 60, ctx: { t: 'hero' } });
    const hands = k > 1 ? this.dealPairs(pool, n, each) : this.players.map(() => pool.splice(0, each));
    const chosen = await Promise.all(this.players.map(async (p, i) => [p, (await pick(p, hands[i])).picks]));
    for (const [p, h] of chosen) this.setHero(p, ...h);
    if (this.o.hidden) this.log('Mọi người úp tướng.', 'turn');
    for (const p of this.players) p.hand.push(...this.top(4));
    this.log('Mỗi người nhận 4 lá. Bắt đầu!', 'turn');
  }
  async run() {
    try {
      await this.setup();
      let p = this.lord();
      for (;;) {
        await this.takeTurn(p);
        this.flush();
        p = this.after(p)[0] || p;
        if (this.o.maxTurns && this.turnNo >= this.o.maxTurns) { this.phase = 'over'; return null; }
      }
    } catch (e) {
      if (e instanceof GameOver) { this.flush(); this.changed(); return this.result; }
      if (e instanceof Stopped) return null;
      throw e;
    }
  }

  // ---------- góc nhìn của từng người (không lộ bài và vai người khác) ----------
  view(me) {
    const over = this.phase === 'over', e = this.pending.get(me);
    const v = {
      me, phase: this.phase, turn: this.turn, turnNo: this.turnNo, deck: this.deck.length, discard: this.discard.length,
      recent: this.recent, logs: this.logs.slice(-60), fx: this.fx, result: this.result, blood: this.blood,
      // Hỏi người còn úp tướng ngoài lượt mà hiện tên họ thì lộ kỹ năng, nên không báo
      wait: [...this.pending.values()].filter(x => x.p.i === me || !(x.req.ctx.t === 'expose' || (SECRET.includes(x.req.ctx.t) && x.p.down.some(Boolean)))).map(x => ({ p: x.p.i, left: x.deadline - Date.now(), sec: x.sec })),
      players: this.players.map(p => ({
        i: p.i, name: p.name, bot: p.bot, auto: p.auto, hero: over || p.i === me || !p.down[0] ? p.hero : null, hero2: over || p.i === me || !p.down[1] ? p.hero2 : null, two: !!p.hero2, down: over ? [false, false] : p.down, fish: p.fish, hp: p.hp, max: p.max, alive: p.alive, n: p.hand.length,
        eq: p.eq, judge: p.judge, act: p.act, role: over || !p.alive || p.role === 'lord' || p.i === me ? p.role : null,
        dist: this.players[me] && this.players[me].alive && p.alive && p.i !== me && p.hero ? this.dist(this.players[me], p) : null,
      })),
      hand: this.players[me] ? this.players[me].hand : [],
      range: this.players[me] ? this.range(this.players[me]) : 1,
    };
    if (e) {
      const r = e.req;
      v.req = { id: r.id, prompt: r.prompt, heroes: r.ctx.t === 'hero', cancel: r.cancel || null, buttons: r.buttons, picks: r.picks, pmin: r.pmin, pmax: r.pmax, order: r.order, show: r.show, play: r.ctx.t === 'play', left: e.deadline - Date.now(), sec: e.sec,
        options: r.options.map(o => ({ skill: o.skill || '', k: o.k || '', src: o.src, cmin: o.cmin, cmax: o.cmax, tg: o.tg, tmin: o.tmin, tmax: o.tmax, hint: o.hint || '' })) };
    }
    return v;
  }
}

const api = { Game, KINDS, info, ROLE, ROLESET, BLOOD, BLOOD_TEXT, FISH, FISH_TEXT, SUIT, RANK, HARMFUL, isRed, isBlack, isEquip, buildDeck };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.QS = api;
})(typeof self !== 'undefined' ? self : this);
