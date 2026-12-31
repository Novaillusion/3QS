// 3QS – phòng chơi: ghế, chủ phòng, máy chơi, trò chuyện. Dùng chung cho máy chủ và chế độ chơi với máy.
(function (root) {
'use strict';
const node = typeof module !== 'undefined' && module.exports;
const { Game } = node ? require('./engine.js') : root.QS;
const { HEROES, cleanRoster, build, problem } = node ? require('./heroes.js') : root.QSH;
const ai = node ? require('./ai.js') : root.QSAI;
const BOTS = ['Mây', 'Gió', 'Núi', 'Sông', 'Trăng', 'Sấm', 'Tuyết', 'Sương'];
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, ' ').trim().slice(0, n);
const SPEED = { cham: 2000, vua: 1000, nhanh: 500 }; // nghỉ giữa hai hành động (ms)

class Room {
  constructor(code, opt = {}) {
    this.code = code; this.opt = opt; this.seats = []; this.host = null; this.game = null; this.chat = [];
    this.speed = 'vua'; this.time = 30; this.heroes = 1; this.hidden = true;
    this.H = HEROES; this.roster = null; this.rv = 0; // bộ tướng do chủ phòng chỉnh; rv tăng mỗi lần đổi this.touched = Date.now(); this.timer = null;
  }
  get online() { return this.seats.filter(s => s.send).length; }
  seatOf(token) { return this.seats.find(s => !s.bot && s.token === token); }
  /** Vào phòng hoặc nối lại. Trả về ghế, hoặc chuỗi báo lỗi. */
  join(token, name, send) {
    name = clean(name, 16) || 'Khách';
    let s = this.seatOf(token);
    if (s && s.send) s.send({ t: 'replaced' });
    if (!s) {
      if (this.game) return 'Ván đang diễn ra, hãy chờ ván sau.';
      if (this.seats.length >= 8) { const b = this.seats.findIndex(x => x.bot); if (b < 0) return 'Phòng đã đủ 8 người.'; this.seats.splice(b, 1); }
      s = { token, name, bot: false, send: null }; this.seats.push(s);
    }
    s.send = send; s.rv = 0; clearTimeout(s.grace);
    if (!this.host || !this.host.send) this.host = s;
    if (this.game && s.i !== undefined) this.game.setAuto(s.i, false);
    this.push(); return s;
  }
  leave(s, send) {
    if (send && s.send !== send) return; // kết nối cũ đã được thay bằng kết nối mới
    s.send = null; this.touched = Date.now();
    if (!this.game) this.seats = this.seats.filter(x => x !== s);
    else s.grace = setTimeout(() => { if (this.game && !s.send) this.game.setAuto(s.i, true); }, this.opt.grace === undefined ? 15000 : this.opt.grace);
    if (this.host === s) this.host = this.seats.find(x => x.send) || (this.game ? s : null);
    this.push();
  }
  addBot() {
    if (this.game || this.seats.length >= 8) return;
    const used = this.seats.map(s => s.name), name = BOTS.map(b => `Máy ${b}`).find(b => !used.includes(b)) || 'Máy';
    this.seats.push({ token: null, name, bot: true, send: null });
  }
  handle(s, m) {
    if (!m || typeof m !== 'object') return;
    this.touched = Date.now();
    const host = this.host === s, g = this.game;
    switch (m.t) {
      case 'answer': if (g) g.answer(s.i, m.rid, m.a); return;
      case 'auto': if (g) g.setAuto(s.i, !!m.on); return;
      case 'chat': { const text = clean(m.text, 120); if (text) { this.chat.push({ n: s.name, text, q: (this.cq = (this.cq || 0) + 1) }); if (this.chat.length > 40) this.chat.shift(); } break; }
      case 'addbot': if (host) this.addBot(); break;
      case 'kick': if (host && !g && this.seats[m.seat] && this.seats[m.seat] !== s) { const [x] = this.seats.splice(m.seat, 1); if (x.send) { x.send({ t: 'kicked' }); x.send = null; } } break;
      case 'speed': if (host && SPEED[m.v]) { this.speed = m.v; if (g) g.o.delay = SPEED[m.v]; } break;
      case 'time': if (host && !g && [15, 30, 60, 600].includes(m.v)) this.time = m.v; break;
      case 'heroes': if (host && !g && [1, 2].includes(m.v)) this.heroes = m.v; break;
      case 'hidden': if (host && !g) this.hidden = !!m.v; break;
      case 'roster': { const r = host && !g && cleanRoster(m.data); if (r) { this.roster = r; this.H = build(r); this.rv++; } break; }
      case 'start': if (host && !g && this.seats.length >= 2 && !problem(this.H, this.seats.length, this.heroes)) this.start(); break;
      case 'again': if (host && g && (g.phase === 'over' || this.opt.solo)) this.reset(); break;
    }
    this.push();
  }
  start() {
    for (let i = this.seats.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.seats[i], this.seats[j]] = [this.seats[j], this.seats[i]]; }
    this.seats.forEach((s, i) => { s.i = i; });
    const g = this.game = new Game({ players: this.seats, dual: this.heroes === 2, hidden: this.hidden, heroes: this.H, ai, delay: SPEED[this.speed], timeout: this.time, onChange: () => this.push(), rng: this.opt.rng || Math.random });
    g.run().catch(e => { console.error('Lỗi trong ván', this.code, e); if (this.game === g) { this.reset(); this.chat.push({ n: 'Hệ thống', text: 'Ván bị lỗi và đã dừng. Hãy bắt đầu ván mới.', q: (this.cq = (this.cq || 0) + 1) }); this.push(); } });
  }
  reset() {
    if (this.game) this.game.stop();
    this.game = null;
    for (const s of this.seats) { clearTimeout(s.grace); s.i = undefined; }
    this.seats = this.seats.filter(s => s.bot || s.send);
  }
  close() { this.reset(); clearTimeout(this.timer); }
  /** Gộp các thay đổi sát nhau thành một lần gửi. */
  push() { if (!this.timer) this.timer = setTimeout(() => { this.timer = null; this.flush(); }, 25); }
  flush() {
    this.seats.forEach((s, i) => {
      if (!s.send) return;
      if (s.rv !== this.rv) { s.rv = this.rv; s.send({ t: 'roster', code: this.code, data: this.roster }); }
      const base = { code: this.code, host: this.host === s, chat: this.chat, speed: this.speed, time: this.time, heroes: this.heroes, hidden: this.hidden, rv: this.rv };
      s.send(this.game ? Object.assign(base, { t: 'game', v: this.game.view(s.i) })
        : Object.assign(base, { t: 'lobby', me: i, problem: this.seats.length >= 2 ? problem(this.H, this.seats.length, this.heroes) : '', seats: this.seats.map(x => ({ name: x.name, bot: x.bot, host: this.host === x })) }));
    });
  }
}
if (node) module.exports = { Room }; else root.QSRoom = Room;
})(typeof self !== 'undefined' ? self : this);
