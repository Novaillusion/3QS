// 3QS – giao diện. Nói chuyện với phòng theo một trong ba cách:
//  - chơi với máy: phòng nằm ngay trong trang
//  - GitHub Pages: phòng nằm trong trình duyệt của chủ phòng, khách nối thẳng tới bằng WebRTC (PeerJS)
//  - chạy server.js: phòng nằm trên máy chủ, nối bằng WebSocket
{
const { KINDS, info, ROLE, ROLESET, BLOOD, BLOOD_TEXT, FISH, FISH_TEXT, SUIT, RANK, isRed, isEquip } = QS;
const { FACTION } = QSH;
let R = QSBook.heroes(), sent = false, inBook = false; // R: bảng tướng của ván hoặc phòng đang mở
const useRoster = H => { R = H; QSBook.paint(R); cache.clear(); };
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = (area, k, v) => { try { if (v === undefined) return area().getItem(k); if (v === null) area().removeItem(k); else area().setItem(k, v); } catch { return null; } };
const LS = () => localStorage, SS = () => sessionStorage;
const server = document.body.dataset.online === '1';
const framed = window.self !== window.top; // bản xem trong Claude không được phép nối mạng
const online = server || (!framed && 'RTCPeerConnection' in window);

let link = null, S = null, sel = null, lastFx = 0, order = [], deadlines = {}, lastRid = 0, over = false;
const cache = new Map();
/** Chỉ vẽ lại khi nội dung đổi, giữ nguyên tiêu điểm bàn phím và vị trí cuộn. */
function put(el, html) {
  if (cache.get(el) === html) return false;
  cache.set(el, html);
  const key = el.contains(document.activeElement) ? document.activeElement.dataset.k : null, x = el.scrollLeft, y = el.scrollTop;
  el.innerHTML = html; el.scrollLeft = x; el.scrollTop = y;
  if (key) { const n = [...el.querySelectorAll('[data-k]')].find(e => e.dataset.k === key); if (n) n.focus({ preventScroll: true }); }
  return true;
}
const screen = id => { for (const s of ['home', 'lobby', 'game']) $(s).hidden = s !== id; layout(); };
/** Điện thoại luôn chơi ở bố cục ngang; đang cầm dọc thì xoay cả bàn 90°. */
let land = false, rot = false, slim = false;
function layout() {
  const w = innerWidth, h = innerHeight, typing = document.activeElement && document.activeElement.id === 'chat';
  if (typing && land) return; // bàn phím đang mở làm đổi kích thước, giữ nguyên bố cục
  land = matchMedia('(pointer:coarse)').matches && Math.min(w, h) <= 500; rot = land && h > w; slim = !land && w <= 700;
  const g = $('game'), on = !g.hidden;
  g.classList.toggle('land', land); g.classList.toggle('low', land && Math.min(w, h) < 385); g.classList.toggle('slim', slim); g.classList.toggle('rot', rot); document.body.classList.toggle('rot', rot && on);
  $('gFull').hidden = !land || !document.fullscreenEnabled || !!document.fullscreenElement;
}
addEventListener('resize', () => { layout(); if (S && S.t === 'game') draw(); });
document.addEventListener('fullscreenchange', layout);

// ---------- kết nối ----------
function token() { let t = store(SS, '3qs-token'); if (!t) { t = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); store(SS, '3qs-token', t); } return t; }
const myName = () => $('name').value.trim() || 'Khách';
const send = m => link && link.send(m);

/** Xử lý tin từ phòng ở xa; trả về false nếu đã bị mời ra. */
function fromRoom(m) {
  if (['err', 'kicked', 'replaced', 'closed'].includes(m.t)) {
    quit(m.text || { kicked: 'Chủ phòng đã mời bạn ra.', replaced: 'Bạn đã mở phòng này ở một tab khác.', closed: 'Chủ phòng đã đóng phòng.' }[m.t]);
    return false;
  }
  if (m.t !== 'roster') store(SS, '3qs-code', m.code);
  receive(m); return true;
}
function goOnline(code) {
  if (link) link.close();
  link = null; $('homeErr').textContent = '';
  if (server) goServer(code); else loadPeer(() => code ? goGuest(code) : goHost());
}

// Cách 1: máy chủ riêng (server.js)
function goServer(code) {
  let ws, dead = false, entered = code || null;
  const tok = token(), me = {
    send: m => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); },
    close: () => { dead = true; ws.close(); $('net').hidden = true; },
  };
  const open = () => {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onopen = () => { $('net').hidden = true; me.send({ t: 'enter', token: tok, name: myName(), code: entered }); };
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.code) entered = m.code; fromRoom(m); };
    ws.onclose = () => { if (dead) return; $('net').hidden = false; setTimeout(() => { if (!dead) open(); }, 1500); };
  };
  link = me; open();
}

// Cách 2: nối thẳng giữa các trình duyệt. Dịch vụ PeerJS chỉ giúp hai bên tìm thấy nhau.
const PREFIX = '3qs-room-', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PEER = window.QS_PEER || {};
const newCode = () => [...crypto.getRandomValues(new Uint32Array(5))].map(n => ABC[n % ABC.length]).join('');
const busy = on => { for (const id of ['create', 'join', 'solo']) $(id).disabled = on; };
function loadPeer(then) {
  if (window.Peer) return then();
  busy(true); $('homeErr').textContent = 'Đang kết nối…';
  const s = document.createElement('script'); s.src = 'peerjs.min.js';
  s.onload = () => { busy(false); then(); }; s.onerror = () => { busy(false); s.remove(); $('homeErr').textContent = 'Không tải được phần chơi online. Hãy thử lại.'; };
  document.body.append(s);
}
function goHost(tries = 0) {
  const code = newCode(), peer = new Peer(PREFIX + code, PEER), conns = new Set();
  let room = null, seat = null, beat = null, on = true;
  busy(true); $('homeErr').textContent = 'Đang tạo phòng…';
  const me = {
    host: true,
    send: m => { if (room) room.handle(seat, m); },
    close: () => { on = false; busy(false); clearInterval(beat); for (const c of conns) c.tell({ t: 'closed' }); setTimeout(() => peer.destroy(), 300); if (room) room.close(); },
  };
  link = me;
  peer.on('open', () => {
    if (room || !on) return;
    busy(false); $('homeErr').textContent = '';
    room = new QSRoom(code);
    seat = room.join(token(), myName(), m => { if (on) receive(JSON.parse(JSON.stringify(m))); });
    beat = setInterval(() => { for (const c of conns) { c.count = 0; if (Date.now() - c.seen > 15000) c.drop(); } }, 1000);
  });
  peer.on('connection', conn => {
    const c = { seat: null, seen: Date.now(), count: 0, tell: m => { try { if (conn.open) conn.send(JSON.stringify(m)); } catch { /* đang đóng */ } } };
    const send = m => { c.tell(m); if (m.t === 'replaced' || m.t === 'kicked') { c.seat = null; setTimeout(c.drop, 500); } };
    c.drop = () => { if (!conns.delete(c)) return; if (c.seat && room) room.leave(c.seat, send); c.seat = null; conn.close(); };
    conns.add(c);
    conn.on('close', c.drop); conn.on('error', c.drop);
    conn.on('data', raw => { // dữ liệu từ máy khác: kiểm tra trước khi dùng
      c.seen = Date.now();
      if (!room || !on || typeof raw !== 'string' || raw.length > 4000 || ++c.count > 25) return;
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (m.t === 'ping') return c.tell({ t: 'pong' });
      if (m.t === 'enter') {
        if (c.seat || typeof m.token !== 'string' || m.token.length < 16 || m.token.length > 64 || m.token === token()) return;
        const s = room.join(m.token, m.name, send);
        if (typeof s === 'string') c.tell({ t: 'err', text: s }); else c.seat = s;
      } else if (m.t === 'leave') c.drop();
      else if (c.seat) room.handle(c.seat, m);
    });
  });
  peer.on('disconnected', () => { if (on && !peer.destroyed) setTimeout(() => { if (on && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); }); // ván vẫn chạy, chỉ cần nối lại để nhận khách mới
  peer.on('error', e => {
    if (!on || room) return;
    peer.destroy(); on = false;
    if (e.type === 'unavailable-id' && tries < 3) return goHost(tries + 1);
    busy(false); link = null; $('homeErr').textContent = 'Không tạo được phòng. Kiểm tra mạng rồi thử lại.';
  });
}
function goGuest(code) {
  let peer, conn, dead = false, joined = false, seen = 0, lostAt = 0, timer = null;
  const tok = token();
  busy(true); $('homeErr').textContent = 'Đang vào phòng…';
  const me = {
    send: m => { try { if (conn && conn.open) conn.send(JSON.stringify(m)); } catch { /* đang nối lại */ } },
    close: () => { dead = true; busy(false); clearInterval(beat); clearTimeout(timer); $('net').hidden = true; const p = peer; setTimeout(() => p && p.destroy(), 300); },
  };
  link = me;
  const retry = why => {
    if (dead || timer) return;
    if (!joined && why) return quit(why);
    lostAt = lostAt || Date.now();
    if (Date.now() - lostAt > 60000) return quit(joined ? 'Mất liên lạc với chủ phòng.' : 'Không nối được tới chủ phòng. Có thể mạng của một trong hai bên chặn kết nối trực tiếp, hãy thử mạng khác.');
    if (joined) $('net').hidden = false;
    timer = setTimeout(() => { timer = null; if (!dead) open(); }, 2000);
  };
  const open = () => {
    if (peer) peer.destroy();
    const p = peer = new Peer(PEER); let c;
    const started = Date.now(), wait = setInterval(() => { if (dead || p !== peer || (c && c.open)) clearInterval(wait); else if (Date.now() - started > 15000) { clearInterval(wait); retry(); } }, 500);
    p.on('open', () => {
      if (dead || p !== peer) return;
      c = conn = p.connect(PREFIX + code, { reliable: true });
      c.on('open', () => { seen = Date.now(); me.send({ t: 'enter', token: tok, name: myName(), code }); });
      c.on('data', raw => {
        if (dead || p !== peer) return;
        seen = Date.now(); const m = JSON.parse(raw); if (m.t === 'pong') return;
        busy(false); $('homeErr').textContent = '';
        if (fromRoom(m)) { joined = true; lostAt = 0; $('net').hidden = true; }
      });
      c.on('close', () => { if (p === peer) retry(); });
    });
    p.on('error', e => { if (p === peer) retry(e.type === 'peer-unavailable' ? 'Không tìm thấy phòng này. Chủ phòng phải đang mở trang.' : ''); });
  };
  const beat = setInterval(() => { if (conn && conn.open) { me.send({ t: 'ping' }); if (Date.now() - seen > 15000) { conn.close(); retry(); } } }, 4000);
  open();
}
addEventListener('beforeunload', e => { if (link && link.host && S && (S.t === 'lobby' ? S.seats.length > 1 : S.v.phase !== 'over')) e.preventDefault(); });

// Cách 3: chơi với máy
function goSolo(n, heroes, hidden) {
  if (link) link.close();
  const room = new QSRoom('', { solo: true }); let on = true;
  const recv = m => { if (on) receive(JSON.parse(JSON.stringify(m))); };
  room.time = 600; room.heroes = heroes; room.hidden = hidden; room.speed = store(LS, '3qs-pace') || 'vua';
  const seat = room.join('solo', myName(), recv);
  for (let i = 1; i < n; i++) room.addBot();
  if (QSBook.changed()) room.handle(seat, { t: 'roster', data: QSBook.data() });
  const why = QSH.problem(QSBook.heroes(), n, heroes);
  if (why) { room.close(); $('homeErr').textContent = why + ' Mở Bách khoa tướng để bật thêm.'; return; }
  room.start();
  link = { solo: true, send: m => { room.handle(seat, m); if (m.t === 'again') room.start(); }, close: () => { on = false; room.close(); } };
}
function quit(msg) {
  if (link) { link.send({ t: 'leave' }); link.close(); }
  link = S = sel = null; store(SS, '3qs-code', null); if (location.hash) history.replaceState(null, '', location.pathname);
  sent = false; QSBook.close(); useRoster(QSBook.heroes());
  $('homeErr').textContent = msg || ''; $('side').classList.remove('open'); if ($('dlg').open) $('dlg').close(); screen('home');
}

function receive(m) {
  if (m.t === 'roster') { // bộ tướng của phòng, đến từ máy khác nên lọc lại
    const l = m.data && QSH.cleanRoster(m.data); useRoster(l ? QSH.build(l) : QSH.HEROES); return;
  }
  const fresh = !S || S.t !== m.t; S = m;
  if (m.t === 'lobby') return lobby(m);
  const v = m.v, now = Date.now();
  if (fresh || v.turnNo === 0) { if (fresh) lastFx = v.fx.length ? v.fx[v.fx.length - 1].q : 0; }
  deadlines = {}; for (const w of v.wait) deadlines[w.p] = { end: now + w.left, sec: w.sec };
  if (!v.req) { sel = null; order = []; }
  else if (v.req.id !== lastRid) {
    lastRid = v.req.id; order = [];
    const o = v.req.options, sk = new Set(o.map(x => x.skill));
    sel = { skill: sk.size === 1 ? o[0].skill : '', cards: [], targets: [] };
    // chỉ có đúng một cách trả lời thì chọn sẵn
    if (!v.req.play && o.length === 1 && o[0].src.length === 1 && o[0].cmin === 1) sel.cards = [...o[0].src];
    autoTarget();
    if (document.hidden) document.title = '● Đến bạn – 3QS';
  }
  if (v.phase === 'over' && !over && $('dlg').open) $('dlg').close(); // đừng che kết quả
  over = v.phase === 'over';
  if (inBook) QSBook.close();
  screen('game'); draw(); effects(v);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = '3QS'; });

// ---------- phòng chờ ----------
function lobby(m) {
  // chủ phòng gửi bộ tướng đã sửa của mình lên phòng
  if (m.host && !sent) { sent = true; if (m.rv || QSBook.changed()) send({ t: 'roster', data: QSBook.data() }); }
  if (!m.host) sent = false;
  if (!inBook) screen('lobby');
  $('lobWarn').textContent = m.problem || '';
  $('lobCode').textContent = m.code;
  $('share').value = location.origin + location.pathname + '#' + m.code;
  $('shareNote').textContent = link && link.host ? 'Phòng nằm trên trình duyệt của bạn: giữ tab này mở cho đến hết ván. Nên tạo phòng bằng máy tính.' : !server ? '' : ['localhost', '127.0.0.1'].includes(location.hostname) ? 'Link localhost chỉ mở được trên máy này. Hãy dùng địa chỉ cùng Wi-Fi hoặc địa chỉ công khai, xem README.' : '';
  put($('seats'), m.seats.map((s, i) => `<li><span>${esc(s.name)}</span>${i === m.me ? '<em>bạn</em>' : ''}${s.host ? '<em>chủ phòng</em>' : ''}${m.host && i !== m.me ? `<button data-k="kick${i}" data-kick="${i}">Mời ra</button>` : ''}</li>`).join(''));
  const set = ROLESET[m.seats.length], n = r => set.filter(x => x === r).length;
  $('roles').textContent = set ? `${m.seats.length} người: ` + Object.keys(ROLE).filter(n).map(r => `${n(r)} ${ROLE[r]}`).join(', ') + `. Mỗi người ${m.heroes} tướng, ${m.hidden ? 'úp lúc đầu' : 'lật sẵn'}.` : 'Cần ít nhất 2 người. Có thể thêm máy cho đủ bàn.';
  $('hostBox').hidden = !m.host; $('guestNote').hidden = m.host;
  $('start').disabled = m.seats.length < 2 || !!m.problem; $('addbot').disabled = m.seats.length >= 8;
  $('time').value = m.time; $('heroes').value = m.heroes; $('hidden').value = m.hidden ? '1' : '0'; $('speed').value = m.speed;
}

// ---------- vẽ bàn ----------
const cardHTML = (c, cls = '', attr = '', tag = 'div') => {
  const K = info(c);
  return `<${tag} class="c ${c.el ? 'el-' + c.el : ''} ${isRed(c.s) ? 'red' : ''} ${K.t === 'basic' ? 'tb' : isEquip(c.k) ? 'te' : 'tk'} ${cls}" ${attr} title="${esc(K.n + ': ' + K.d)}"><span class="r">${RANK[c.n]}${SUIT[c.s]}</span>${QSArt(c)}<span class="t">${K.n}</span></${tag}>`;
};
/** Các ô tướng: [tướng hoặc null nếu mình không được thấy, đang úp?] */
const slots = p => !p.hero && !p.hero2 && !p.max ? [] : [[p.hero, p.down[0]], ...(p.two ? [[p.hero2, p.down[1]]] : [])].map(([h, d]) => [h ? R[h] : null, d]);
/** Tên công khai: tướng đã lật, hoặc tên người chơi nếu còn úp hết. */
const heroName = p => { const u = slots(p).find(x => !x[1] && x[0]); return u ? u[0].n : p.name; };
const heroesOf = p => [p.hero, p.hero2].filter(Boolean).map(h => R[h]);
const fullName = p => heroesOf(p).length ? heroesOf(p).map(h => h.n).join(' + ') : p.name;
function hpHTML(p) {
  if (!p.max) return '';
  const lv = p.hp <= 1 ? 'r' : p.hp <= p.max / 2 ? 'y' : 'g';
  return `<div class="hp ${lv}" role="img" aria-label="${p.hp}/${p.max} máu">${Array.from({ length: p.max }, (_, i) => `<i class="${i < p.hp ? 'f' : ''}"></i>`).join('')}</div>`;
}
const eqName = c => { const K = KINDS[c.k]; return K.t === 'w' ? `${K.n} (${K.r})` : K.t === 'p' ? `${K.n} +1` : K.t === 'm' ? `${K.n} −1` : K.n; };
const eqLine = (c, tag, cls, attr) => `<${tag} class="eq ${cls}" ${attr} title="${esc(KINDS[c.k].n + ' ' + RANK[c.n] + SUIT[c.s] + ': ' + KINDS[c.k].d)}"><span class="han">${KINDS[c.k].c}</span><b>${eqName(c)}${tag === 'button' ? ` ${RANK[c.n]}${SUIT[c.s]}` : ''}</b></${tag}>`;
/** Thứ tự đánh, Chủ công là 1; giữ nguyên cả khi có người tử trận. */
function seatNo(p, v) { const l = v.players.findIndex(q => q.role === 'lord'), n = v.players.length; return l < 0 ? 0 : (p.i - l + n) % n + 1; }
function playerHTML(p, v, mine) {
  const o = option(), can = o && o.tg.includes(p.i), on = sel && sel.targets.includes(p.i), Z = slots(p), H = Z.length === 1 && Z[0][0], seen = Z.some(x => x[0]);
  const src = mine && v.req && cardSet();
  const eq = ['w', 'a', 'p', 'm'].map(z => p.eq[z]).filter(Boolean).map(c => mine ? eqLine(c, 'button', (sel && sel.cards.includes(c.id) ? 'on' : src && src.has(c.id) ? 'can' : ''), `data-k="c${c.id}" data-card="${c.id}"`) : eqLine(c, 'div', '', '')).join('');
  const jd = p.judge.map(j => `<div class="eq jd" title="${esc(KINDS[j.k].d)}"><span class="han">${KINDS[j.k].c}</span><b>${KINDS[j.k].n}</b></div>`).join('');
  return `<div class="p ${v.turn === p.i ? 'turn' : ''} ${p.alive ? '' : 'dead'} ${on ? 'on' : can ? 'can' : ''} ${o && o.tg.length && !can && p.alive && !mine ? 'off' : ''}" data-p="${p.i}" ${can ? `role="button" tabindex="0" data-k="p${p.i}" aria-pressed="${on}"` : ''}>
<div class="face ${Z.length > 1 ? 'two' : H ? QSBook.art(H).cls : 'none'}">${Z.length > 1 ? Z.map(([h, d]) => `<span class="han ${h ? QSBook.art(h).cls : 'none'} ${h && d ? 'down' : ''}">${h ? QSBook.art(h).ch : '？'}</span>`).join('') : `<span class="han ${H && Z[0][1] ? 'down' : ''}">${H ? QSBook.art(H).ch : '？'}</span>`}${p.alive && !mine && p.max ? `<span class="cnt" title="Số lá trên tay">${p.n} lá</span>` : ''}${p.dist ? `<span class="far" title="Khoảng cách từ bạn">⟷${p.dist}</span>` : ''}</div>${p.role && !mine ? `<span class="role ${p.role}">${slim || land ? { lord: 'Chúa', loyal: 'Trung', rebel: 'Phản', spy: 'Nội' }[p.role] : ROLE[p.role]}</span>` : ''}${seatNo(p, v) ? `<span class="no" title="Thứ tự đánh" aria-label="Thứ tự đánh ${seatNo(p, v)}">${seatNo(p, v)}</span>` : ''}
<div class="info"><div class="act">${p.act ? `<span data-q="${p.act.q}">${esc(p.act.text)}</span>` : ''}</div><button class="nm" data-k="i${p.i}" data-info="${p.i}">${seen ? Z.map(([h, d]) => h ? (d ? `<span class="dn">${h.n} (úp)</span>` : h.n) : '？').join('<br>') : esc(p.name)}</button><div class="who">${seen || !Z.length ? esc(p.name) : 'Đang úp tướng'}${p.auto ? ' (máy chơi hộ)' : ''}</div>${mine && p.role ? `<div class="my">Vai: ${ROLE[p.role]}</div>` : ''}${hpHTML(p)}<div class="eqs">${eq}${jd}${p.fish ? `<div class="eq" title="${FISH}: ${FISH_TEXT}"><span class="han">☯</span><b>${FISH}</b></div>` : ''}</div></div>
${v.wait.some(w => w.p === p.i) && !mine ? `<div class="tm"><i data-t="${p.i}"></i></div>` : ''}</div>`;
}

// ----- chọn bài / mục tiêu -----
const req = () => S && S.t === 'game' && S.v.req;
const inMode = () => (req() ? req().options.filter(o => o.skill === sel.skill) : []);
/** Phương án khớp với lựa chọn hiện tại. */
function option() {
  if (!sel || !req()) return null;
  return inMode().find(o => sel.cards.length >= o.cmin && sel.cards.length <= o.cmax && sel.cards.every(c => o.src.includes(c))) || null;
}
const ready = () => { const o = option(); return !!o && sel.targets.length >= o.tmin && sel.targets.length <= o.tmax; };
function cardSet() { const s = new Set(); for (const o of req().options) for (const c of o.src) s.add(c); return s; }
const modeSet = () => { const s = new Set(); for (const o of sel.skill ? inMode() : req().options) for (const c of o.src) s.add(c); return s; };
function autoTarget() { const o = sel && option(); sel && (sel.targets = o ? sel.targets.filter(t => o.tg.includes(t)).slice(0, o.tmax) : []); if (o && o.tmin === 1 && o.tg.length === 1 && !sel.targets.length) sel.targets = [o.tg[0]]; }
function tapCard(id) {
  if (!sel || !req()) return;
  if (sel.cards.includes(id)) sel.cards = sel.cards.filter(c => c !== id);
  else {
    const M = inMode(), next = [...sel.cards, id];
    if (M.some(o => next.length <= o.cmax && next.every(c => o.src.includes(c)))) sel.cards = next;
    else if (M.some(o => o.src.includes(id))) { const o = M.find(x => x.src.includes(id)); sel.cards = o.cmax > 1 && sel.cards.length >= o.cmax ? [...sel.cards.slice(1), id] : [id]; }
    else {
      const all = req().options.filter(o => o.src.includes(id)), o = all.find(x => !x.skill) || all.find(x => x.cmax === 1) || all[0];
      if (!o) return;
      sel.skill = o.skill; sel.cards = [id];
    }
  }
  autoTarget(); draw();
}
function tapTarget(i) {
  const o = option(); if (!o || !o.tg.includes(i)) return false;
  if (sel.targets.includes(i)) sel.targets = sel.targets.filter(t => t !== i);
  else if (sel.targets.length < o.tmax) sel.targets.push(i);
  else sel.targets = o.tmax === 1 ? [i] : [...sel.targets.slice(1), i];
  draw(); return true;
}
function reply(a) { const r = req(); if (!r) return; send({ t: 'answer', rid: r.id, a }); }
function go() { if (ready()) reply({ opt: req().options.indexOf(option()), cards: sel.cards, targets: sel.targets }); }

function askHTML(v) {
  const r = v.req;
  if (!r) {
    if (v.phase === 'over') return '';
    const w = v.wait.map(x => heroName(v.players[x.p])), me = v.players[v.me];
    return `<div class="q">${me.auto ? 'Máy đang chơi hộ bạn.' : !me.alive ? 'Bạn đã tử trận và đang xem tiếp.' : w.length ? `Đang chờ ${esc(w.join(', '))}…` : v.turn >= 0 ? `Lượt của ${esc(heroName(v.players[v.turn]))}.` : 'Đang chuẩn bị…'}</div>${me.alive ? `<div class="acts"><button data-k="auto" data-auto="${me.auto ? 0 : 1}">${me.auto ? 'Tự chơi lại' : 'Nhờ máy chơi hộ'}</button></div>` : ''}`;
  }
  const o = option(), skills = [...new Set(r.options.map(x => x.skill).filter(Boolean))];
  let help = '';
  if (sel.cards.length === 1 && !sel.skill) { const c = findCard(sel.cards[0]); help = info(c).n + ': ' + info(c).d; }
  else if (sel.skill) { const s = skillText(sel.skill); help = s ? `${sel.skill}: ${s}` : ''; const w = slots(v.players[v.me]).find(([h, d]) => d && h && h.sk.some(x => x[0] === sel.skill)); if (w) help += ` Dùng thì ${w[0].n} lật ra.`; }
  const any = o || inMode()[0];
  if (any && any.hint) help = any.hint;
  if (o && o.tmin && !ready()) help = `Chọn ${o.tmin === o.tmax ? o.tmin : `${o.tmin}–${o.tmax}`} mục tiêu. ` + help;
  else if (!o && any && any.cmin > 1) help = `Đã chọn ${sel.cards.length}/${any.cmin === any.cmax ? any.cmin : any.cmin + '+'} lá. ` + help;
  let b = '';
  if (r.options.length) {
    b += skills.map(s => `<button class="sk" data-k="s${esc(s)}" data-skill="${esc(s)}" aria-pressed="${sel.skill === s}">${esc(s)}</button>`).join('');
    b += `<button class="go" data-k="go" data-go ${ready() ? '' : 'disabled'}>${o && o.k ? (isEquip(o.k) ? 'Trang bị' : 'Đánh') + (land ? '' : ' ' + KINDS[o.k].n) : 'Xác nhận'}</button>`;
  }
  if (r.buttons) b += r.buttons.map(x => SUIT[x.v] === x.label && x.label ? `<button class="suit ${isRed(x.v) ? 'red' : ''}" data-k="b${x.v}" data-btn="${esc(x.v)}">${x.label}</button>` : `<button data-k="b${esc(x.v)}" data-btn="${esc(x.v)}">${esc(x.label)}</button>`).join('');
  if (r.heroes && r.pmax > 1) {
    const hp = order.reduce((s, h) => s + R[h].hp / 2, 0);
    if (order.length === 2) help = `${Math.floor(hp)} máu${hp % 1 ? ` và dấu ${FISH}` : ''}. Phe ${FACTION[R[order[0]].f]}.`;
    else help = order.length ? `Chọn thêm 1 tướng phe ${FACTION[R[order[0]].f]}.` : 'Tướng chọn trước là chủ tướng, quyết định giới tính.';
    b += `<button class="go" data-k="heroes" data-heroes ${order.length === 2 ? '' : 'disabled'}>Xác nhận</button>`;
  }
  if (r.order) b += `<button data-k="ordall" data-ordall>Giữ nguyên</button><button class="go" data-k="ord" data-ord>Xếp xong (${order.length} trên, ${r.order.length - order.length} dưới)</button>`;
  if (r.cancel) b += `<button data-k="cancel" data-cancel>${esc(r.cancel)}</button>`;
  return `<div class="tm"><i data-t="${v.me}"></i></div><div class="q"><b>${esc(r.prompt)}</b><small>${esc(help)}</small></div><div class="acts">${b}</div>`;
}
const skillText = s => { if (s.startsWith('Lật ')) return 'lật tướng này ngay bây giờ. Đã lật thì không úp lại được.'; if (s === FISH) return FISH_TEXT; if (s === BLOOD) return 'lá Đào được đánh như Sát hoặc Thiểm.'; for (const h of Object.values(R)) for (const x of h.sk) if (x[0] === s) return x[1]; for (const k of Object.values(KINDS)) if (k.n === s) return k.d; return ''; };
const findCard = id => { const v = S.v, me = v.players[v.me]; return [...v.hand, ...Object.values(me.eq).filter(Boolean)].find(c => c.id === id); };
/** Trong các tướng được chia có ai cùng phe để ghép không? */
const mates = h => req().picks.some(x => x.v !== h && R[x.v].f === R[h].f);
const heroHTML = (h, attr, tag) => { const H = R[h]; return `<button class="hero" ${attr}><span class="big han ${QSBook.art(H).cls}">${QSBook.art(H).ch}</span><span class="tx"><h3>${H.n}</h3>${tag ? `<span class="tag">${tag}</span>` : ''}<span class="note">${FACTION[H.f]}, ${S.heroes === 2 ? String(H.hp / 2).replace('.', ',') : H.hp} máu</span>${H.sk.map(s => `<br><b>${s[0]}</b>: ${s[1]}`).join('')}</span></button>`; };

function tableHTML(v) {
  const r = v.req;
  if (v.phase === 'over' && v.result) {
    const w = v.result.winners, t = { lord: 'Chủ công và Trung thần thắng', rebel: 'Phản tặc thắng', spy: 'Nội gián thắng' }[v.result.side];
    return `<div class="over"><h2>${w.includes(v.me) ? 'Bạn thắng! ' : 'Bạn thua. '}${t}</h2><ul>${v.players.map(p => `<li class="${w.includes(p.i) ? 'w' : 'l'}"><b>${esc(fullName(p))} (${esc(p.name)})</b><span>${ROLE[p.role]}</span></li>`).join('')}</ul>${S.host ? `<button class="primary" data-again>${link && link.solo ? 'Ván mới' : 'Về phòng chờ'}</button>` : '<p class="note">Chờ chủ phòng mở ván mới.</p>'}</div>`;
  }
  if (r && r.picks) return `<div class="picks">${r.picks.map(x => x.hero ? heroHTML(x.hero, `data-k="k${x.v}" ${r.pmax > 1 ? `data-hero="${x.v}" aria-pressed="${order.includes(x.v)}" ${mates(x.v) ? '' : 'disabled'} ${order.length && R[order[0]].f !== R[x.v].f ? 'data-off' : ''}` : `data-pick="${x.v}"`}`, order.includes(x.v) ? ['Chủ tướng', 'Phó tướng'][order.indexOf(x.v)] : '') : `<button data-k="k${x.v}" data-pick="${x.v}">${x.card ? cardHTML(x.card) : `<div class="c back">Bài úp</div>`}<span>${esc(x.label)}</span></button>`).join('')}</div>`;
  if (r && r.order) return `<div class="picks">${r.show.map(c => `<button data-k="o${c.id}" data-order="${c.id}" aria-pressed="${order.includes(c.id)}">${cardHTML(c, '', '').replace('</div>', `${order.includes(c.id) ? `<span class="num">${order.indexOf(c.id) + 1}</span>` : ''}</div>`)}</button>`).join('')}</div>`;
  const last = v.logs.length ? v.logs[v.logs.length - 1].text : '';
  return v.recent.slice(-8).map(x => `<div class="pl">${cardHTML(x.c, 'sm')}<span>${x.by >= 0 ? `<b>${esc(heroName(v.players[x.by]))}</b> ` : ''}${x.label === info(x.c).n ? '' : esc(x.label)}</span></div>`).join('') + `<p class="last">${esc(last)}</p>`;
}

function draw() {
  const v = S.v, me = v.players[v.me], n = v.players.length;
  $('gTitle').textContent = (link && link.solo ? 'Chơi với máy' : 'Phòng ' + S.code) + (v.turnNo ? `, lượt ${v.turnNo}` : '');
  const r = v.req, G = $('game').classList;
  G.toggle('focus', !!(v.phase === 'over' || (r && r.heroes))); G.toggle('peek', !!(r && !r.heroes && (r.picks || r.order)));
  $('gBlood').hidden = !v.blood;
  $('gDeck').textContent = `Còn ${v.deck} lá, đã bỏ ${v.discard}`;
  $('gSpeed').hidden = !S.host; $('gSpeed').value = S.speed; $('chatForm').hidden = !!(link && link.solo);
  put($('foes'), Array.from({ length: n - 1 }, (_, k) => playerHTML(v.players[(v.me + 1 + k) % n], v)).join(''));
  put($('me'), playerHTML(me, v, true));
  const can = v.req && v.req.options.length ? modeSet() : null;
  put($('hand'), v.hand.map(c => `<div class="slot">${cardHTML(c, `${sel && sel.cards.includes(c.id) ? 'on' : can && !can.has(c.id) ? 'dim' : ''}`, `data-k="c${c.id}" data-card="${c.id}" aria-pressed="${!!(sel && sel.cards.includes(c.id))}"`, 'button')}</div>`).join('') || (me.hero && me.alive ? '<p class="empty">Bạn không còn bài trên tay.</p>' : ''));
  put($('table'), tableHTML(v)); put($('ask'), askHTML(v));
  const log = $('log'), end = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
  if (put(log, v.logs.map(l => `<p class="${l.cls}">${esc(l.text)}</p>`).join('') + S.chat.slice(-15).map(c => `<p class="say"><b>${esc(c.n)}</b>: ${esc(c.text)}</p>`).join('')) && end) log.scrollTop = log.scrollHeight;
  tick(); shake();
}
function tick() { for (const i of document.querySelectorAll('[data-t]')) { const d = deadlines[i.dataset.t]; if (d) i.style.width = Math.max(0, Math.min(100, (d.end - Date.now()) / d.sec / 10)) + '%'; } }
setInterval(tick, 250);

// ---------- hiệu ứng ----------
/** Khung của phần tử e theo toạ độ bàn chơi, kể cả khi bàn đang xoay 90°. */
function area(e) { const o = $('game').getBoundingClientRect(), r = e.getBoundingClientRect(); return rot ? { x: r.top - o.top, y: o.right - r.right, w: r.height, h: r.width } : { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; }
/** Khung người chơi rung nhẹ một cái khi mất máu. Bàn có thể vẽ lại giữa chừng nên khung mới được rung tiếp từ chỗ đang dở. */
const shaking = new Map(), SHAKE = 380;
function shake() {
  if (QSFx.calm.matches) return shaking.clear();
  for (const [i, t] of shaking) {
    const past = performance.now() - t, e = document.querySelector(`#game [data-p="${i}"]`);
    if (past >= SHAKE) { shaking.delete(i); continue; }
    if (!e || e.shook === t) continue;
    e.shook = t; e.animate([0, -5, 5, -3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: SHAKE, easing: 'ease-out' }).currentTime = past;
  }
}
function effects(v) {
  const box = $('game').getBoundingClientRect(), el = i => document.querySelector(`#game [data-p="${i}"]`);
  const mid = i => { const e = el(i); if (!e) return null; const r = e.querySelector('.face').getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; return rot ? [y - box.top, box.right - x] : [x - box.left, y - box.top]; };
  for (const f of v.fx) {
    if (f.q <= lastFx) continue; lastFx = f.q;
    const a = mid(f.p); if (!a) continue;
    if (f.t === 'flip' && !matchMedia('(prefers-reduced-motion:reduce)').matches) el(f.p).querySelector('.face').animate([{ transform: 'rotateY(90deg)' }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
    if (f.t === 'use') for (const t of f.tg) { const b = mid(t); if (!b || t === f.p) continue; const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]); $('fx').append(l); setTimeout(() => l.remove(), 1000); }
    else if (f.t === 'dmg' || f.t === 'heal') {
      const d = document.createElement('div'); d.className = 'pop' + (f.t === 'heal' ? ' up' : ''); d.textContent = (f.t === 'heal' ? '+' : '−') + f.n; d.style.left = a[0] + 'px'; d.style.top = a[1] - 24 + 'px'; $('game').append(d); setTimeout(() => d.remove(), 1100);
      if (f.t === 'dmg') {
        if (f.el === 'f' || f.el === 't') { d.classList.add(f.el === 'f' ? 'hot' : 'zap'); const b = area(el(f.p)); if (b.w) QSFx[f.el === 'f' ? 'fire' : 'thunder']($('game'), b); }
        shaking.set(f.p, performance.now()); shake();
      }
    }
  }
}

// ---------- hộp thông tin ----------
function dialog(html) { $('dlgBody').innerHTML = html; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; }
function heroInfo(p) {
  if (!p.max) return; const Z = slots(p), H = heroesOf(p)[0], items = [...['w', 'a', 'p', 'm'].map(z => p.eq[z]).filter(Boolean), ...p.judge.map(j => ({ k: j.k }))];
  dialog(`<h2>${Z.some(x => x[0]) ? Z.map(([h, d]) => h ? h.n + (d ? ' (úp)' : '') : '？').join(' + ') : 'Đang úp tướng'}</h2><p class="note">${H ? FACTION[H.f] + ', ' : ''}${Math.max(0, p.hp)}/${p.max} máu, ${p.n} lá trên tay${p.dist ? `, cách bạn ${p.dist}` : ''}. Người chơi: ${esc(p.name)}</p><dl>${heroesOf(p).flatMap(h => h.sk).map(s => `<dt>${s[0]}</dt><dd>${s[1]}</dd>`).join('')}${p.fish ? `<dt>${FISH}</dt><dd>${FISH_TEXT}</dd>` : ''}${items.map(c => `<dt>${KINDS[c.k].n}</dt><dd>${KINDS[c.k].d}</dd>`).join('')}</dl>`);
}
function rules() {
  const all = Object.entries(KINDS).flatMap(([k, K]) => [{ k }, ...(k === 'sha' ? [{ k, el: 'f' }, { k, el: 't' }] : [])].map(c => [c, info(c)]));
  const list = f => `<div class="cards">${all.filter(x => f(x[1])).map(([c, K]) => `<div class="cardinfo">${QSArt(c)}<div><b>${K.n}</b><p>${K.d}</p></div></div>`).join('')}</div>`;
  dialog(`<h2>Luật chơi</h2>
<h3>Mục tiêu</h3><ul><li><b>Chủ công</b> và <b>Trung thần</b>: hạ hết Phản tặc và Nội gián.</li><li><b>Phản tặc</b>: hạ Chủ công.</li><li><b>Nội gián</b>: hạ hết mọi người, Chủ công sau cùng.</li></ul><p>Chỉ Chủ công lộ vai từ đầu, và không được cộng máu hay có kỹ năng riêng. Hạ được Phản tặc thì rút 3 lá. Chủ công giết nhầm Trung thần thì mất hết bài.</p>
<h3>Một lượt</h3><p>Phán xét các lá trước mặt, rút 2 lá, ra bài tùy ý (Sát chỉ 1 lần), rồi bỏ bớt cho đến khi số lá trên tay bằng số máu.</p>
<h3>Chơi 2 tướng</h3><p>Hai tướng phải cùng phe. Chọn chủ tướng trước, phó tướng sau, và dùng kỹ năng của cả hai. Giới tính theo chủ tướng; nếu chủ tướng còn úp thì theo phó tướng. Mỗi tướng góp nửa số máu gốc (1,5 hoặc 2), tổng 3–4 máu. Dư nửa máu thì nhận dấu <b>${FISH}</b>: ${FISH_TEXT.toLowerCase()}</p>
<h3>Úp tướng</h3><p>Khi bật, mọi người đều úp tướng lúc đầu ván, kể cả Chủ công. Tướng còn úp thì chưa có kỹ năng; úp cả hai thì chưa có phe và giới tính. Lật ở đầu lượt mình, trong lúc ra bài, hoặc ngay khi muốn dùng một kỹ năng, kể cả ngoài lượt. Đã lật thì không úp lại; tử trận thì lộ hết. Dấu ${FISH} chỉ nhận khi đã lật đủ hai tướng.</p>
<h3>${BLOOD}</h3><p>${BLOOD_TEXT} Đào Viên Kết Nghĩa và các kỹ năng hồi máu vẫn dùng được.</p>
<p>Số tròn ở góc mỗi người là thứ tự đánh, bắt đầu từ Chủ công.</p>
<h3>Khoảng cách</h3><p>Hai người ngồi cạnh nhau cách nhau 1. Không có vũ khí thì chỉ Sát được người ở khoảng cách 1; vũ khí tăng tầm đánh. Người tử trận không còn được tính.</p>
<h3>Thao tác</h3><p>Chạm lá bài, chạm mục tiêu có viền vàng, rồi bấm nút vàng. Kỹ năng là các nút cạnh đó. Chạm tên tướng để xem kỹ năng của họ.</p>
<h3>Sát thương hỏa và lôi</h3><p>Hỏa Sát và Lôi Sát dùng như Sát, tính chung giới hạn 1 lần mỗi lượt. Hỏa Công, Hỏa Thiêu Liên Doanh gây sát thương hỏa; Thiểm Điện, Thủy Yêm Thất Quân gây sát thương lôi. Người nhận sát thương hỏa bị lửa cháy quanh khung, sát thương lôi thì bị sét đánh.</p>
<details><summary>Bài cơ bản và cẩm nang</summary>${list(k => ['basic', 'trick', 'delay'].includes(k.t))}</details><details><summary>Trang bị</summary>${list(k => ['w', 'a', 'p', 'm'].includes(k.t))}</details>
<details><summary>Tướng trong bộ đang dùng</summary><dl>${Object.values(R).filter(H => !H.off).map(H => `<dt>${H.n} (${FACTION[H.f]}, ${H.hp} máu)</dt><dd>${H.sk.map(s => `<b>${s[0]}</b>: ${s[1]}`).join('<br>')}</dd>`).join('')}</dl></details>`);
}

// ---------- sự kiện ----------
$('game').addEventListener('click', e => {
  const t = e.target.closest('button,[data-p]'); if (!t || !S || S.t !== 'game') return; const d = t.dataset;
  if (d.card !== undefined) { const c = findCard(+d.card); if (req() && req().options.length && c && cardSet().has(c.id)) tapCard(c.id); else if (c) dialog(`<div class="cardinfo">${QSArt(c)}<div><h2>${info(c).n}</h2><p>${info(c).d}</p></div></div>`); }
  else if (d.info !== undefined) { if (!land || !tapTarget(+d.info)) heroInfo(S.v.players[+d.info]); }
  else if (d.p !== undefined) { if (!tapTarget(+d.p)) heroInfo(S.v.players[+d.p]); }
  else if (d.skill !== undefined) { sel.skill = sel.skill === d.skill ? '' : d.skill; const c = sel.cards; sel.cards = inMode().some(o => c.length <= o.cmax && c.every(x => o.src.includes(x))) ? c : []; autoTarget(); draw(); }
  else if (d.go !== undefined) go();
  else if (d.cancel !== undefined) reply({ cancel: true });
  else if (d.btn !== undefined) reply({ btn: d.btn });
  else if (d.pick !== undefined) reply({ picks: [d.pick] });
  else if (d.hero !== undefined) { order = order.includes(d.hero) ? order.filter(x => x !== d.hero) : order.length && R[order[0]].f === R[d.hero].f ? [order[0], d.hero] : [d.hero]; draw(); }
  else if (d.heroes !== undefined) reply({ picks: order });
  else if (d.order !== undefined) { const id = +d.order; order = order.includes(id) ? order.filter(x => x !== id) : [...order, id]; draw(); }
  else if (d.ord !== undefined) reply({ order: { top: order, bottom: req().order.filter(x => !order.includes(x)) } });
  else if (d.ordall !== undefined) reply({ order: { top: req().order, bottom: [] } });
  else if (d.auto !== undefined) send({ t: 'auto', on: d.auto === '1' });
  else if (d.again !== undefined) send({ t: 'again' });
});
$('game').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-p]')) { e.preventDefault(); tapTarget(+e.target.dataset.p); } });
$('hand').addEventListener('dblclick', e => { const t = e.target.closest('[data-card]'); if (t && sel && req()) { const id = +t.dataset.card; if (!sel.cards.includes(id)) tapCard(id); go(); } });
$('gLog').onclick = () => { const on = $('side').classList.toggle('open'); $('gLog').setAttribute('aria-expanded', on); $('log').scrollTop = 1e9; };
// Toàn màn hình rồi khóa hướng ngang nếu trình duyệt cho phép (Android); iPhone vẫn dùng cách xoay bằng CSS
$('gFull').onclick = async () => { try { await document.documentElement.requestFullscreen(); await screenLock(); } catch { /* không hỗ trợ */ } layout(); };
const screenLock = () => window.screen.orientation && window.screen.orientation.lock ? window.screen.orientation.lock('landscape') : null;
$('gBlood').onclick = () => dialog(`<h2>${BLOOD}</h2><p>${BLOOD_TEXT}</p>`);
$('gRules').onclick = $('homeRules').onclick = rules;
$('dlgClose').onclick = () => $('dlg').close();
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });
let sure = 0;
$('gLeave').onclick = () => { if (S && S.v.phase !== 'over' && Date.now() - sure > 3000) { sure = Date.now(); $('gLeave').textContent = 'Chắc chưa?'; setTimeout(() => { $('gLeave').textContent = 'Rời ván'; }, 3000); return; } quit(); };
$('lobLeave').onclick = () => quit();
$('gSpeed').onchange = e => { store(LS, '3qs-pace', e.target.value); send({ t: 'speed', v: e.target.value }); };
$('speed').onchange = e => send({ t: 'speed', v: e.target.value });
$('hidden').onchange = e => send({ t: 'hidden', v: e.target.value === '1' });
$('heroes').onchange = e => send({ t: 'heroes', v: +e.target.value });
$('time').onchange = e => send({ t: 'time', v: +e.target.value });
const book = o => { inBook = true; QSBook.open(Object.assign({ onClose() { inBook = false; if (!S) { useRoster(QSBook.heroes()); mosaic(); screen('home'); } else { QSBook.paint(R); screen(S.t); if (S.t === 'lobby') lobby(S); } } }, o)); };
$('homeBook').onclick = () => book({});
$('lobView').onclick = () => book({ heroes: R });
$('lobBook').onclick = () => book({ onChange: () => send({ t: 'roster', data: QSBook.data() }) });
$('addbot').onclick = () => send({ t: 'addbot' });
$('start').onclick = () => send({ t: 'start' });
$('seats').onclick = e => { const b = e.target.closest('[data-kick]'); if (b) send({ t: 'kick', seat: +b.dataset.kick }); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('share').value); $('copy').textContent = 'Đã chép'; } catch { $('share').select(); $('copy').textContent = 'Nhấn Ctrl+C'; } setTimeout(() => { $('copy').textContent = 'Sao chép'; }, 2000); };
$('chatForm').onsubmit = e => { e.preventDefault(); const x = $('chat').value.trim(); if (x) send({ t: 'chat', text: x }); $('chat').value = ''; };
$('chat').onblur = () => setTimeout(layout, 300);
$('create').onclick = () => goOnline(null);
$('joinForm').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); if (c) goOnline(c); else $('code').focus(); };
$('solo').onclick = () => goSolo(+$('size').value, +$('soloHeroes').value, $('soloHidden').value === '1');
$('name').oninput = e => store(LS, '3qs-name', e.target.value);

// ---------- khởi động ----------
$('name').value = store(LS, '3qs-name') || '';
$('size').innerHTML = [2, 3, 4, 5, 6, 7, 8].map(n => `<option value="${n}" ${n === 5 ? 'selected' : ''}>${n} người (${n - 1} máy)</option>`).join('');
function mosaic() { // 25 ô ở trang đầu
  const l = Object.values(R).filter(h => !h.off), pick = l.length ? Array.from({ length: 25 }, (_, i) => l[(i * 7 + (l.length % 7 ? 0 : Math.floor(i / l.length * 7))) % l.length]) : [];
  $('mosaic').innerHTML = pick.map(h => { const a = QSBook.art(h); return `<div class="han ${a.cls}">${a.ch}</div>`; }).join('');
}
QSBook.paint(R); mosaic();
$('onlineBox').hidden = !online; $('previewNote').hidden = !framed;
if (!online) $('solo').className = 'primary';
if (online) {
  const h = location.hash.slice(1).toUpperCase(), old = store(SS, '3qs-code');
  if (/^[A-Z0-9]{5}$/.test(h)) $('code').value = h;
  if (old && (!h || h === old)) goOnline(old); // tải lại trang giữa ván: vào lại đúng ghế
}
}
