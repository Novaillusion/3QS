// 3QS – bách khoa tướng: xem, sửa, thêm bớt tướng và kỹ năng, đổi chân dung.
// Bộ tướng đã sửa lưu trong trình duyệt này, chỉ ghi phần khác với bản gốc.
(function () {
'use strict';
const { FACTION, SKILLS, DEFAULT, FROM, TO, STAT, WHEN, ACT, ALLOW, customText, cleanSkill, cleanHero, cleanRoster, build } = QSH;
const $ = id => document.getElementById(id), KEY = '3qs-roster', framed = window.self !== window.top;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const copy = x => JSON.parse(JSON.stringify(x)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const base = cleanRoster(DEFAULT), baseOf = id => base.find(h => h.id === id);
const vi = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

// ---------- lưu và khôi phục ----------
const diff = list => ({ v: 1, set: list.filter(h => !same(h, baseOf(h.id))), del: base.filter(b => !list.some(h => h.id === b.id)).map(b => b.id) });
/** Ghép phần đã sửa vào bản gốc; null nếu dữ liệu không đúng dạng. */
function merge(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.set) || !Array.isArray(d.del)) return null;
  const set = cleanRoster(d.set), list = base.filter(b => !d.del.includes(b.id)).map(b => set.find(h => h.id === b.id) || copy(b));
  return cleanRoster([...list, ...set.filter(h => !baseOf(h.id))]);
}
let mine = copy(base);
try { mine = merge(JSON.parse(localStorage.getItem(KEY))) || mine; } catch { /* chưa có hoặc không đọc được */ }
let map = build(mine), onChange = () => {}, onClose = () => {}, view = null, fac = '';
function save(list) {
  let ok = true; const next = cleanRoster(list);
  try { if (same(next, base)) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(diff(next))); } catch { ok = false; }
  mine = next; map = build(mine); onChange(); draw();
  note(ok ? '' : 'Trình duyệt không còn chỗ lưu. Thay đổi chỉ giữ đến khi đóng trang; hãy bỏ bớt ảnh hoặc xuất ra tệp.');
}
const note = t => { $('bookNote').textContent = t; };

/** Ảnh chân dung nạp thành lớp CSS để khung vẽ lại không phải chép ảnh mỗi lần. */
function paint(H) {
  let st = $('faces'); if (!st) { st = document.createElement('style'); st.id = 'faces'; document.head.append(st); }
  st.textContent = Object.values(H).filter(h => h.img).map(h => `.im-${h.id}{background-image:url(${h.img})}`).join('\n');
}
const art = h => ({ cls: h.f + (h.img ? ` im im-${h.id}` : ''), ch: h.img ? '' : esc(h.c) });

// ---------- danh sách ----------
const hpText = n => String(n).replace('.', ',');
function draw() {
  const H = view || map, q = vi($('bookFind').value.trim()), all = Object.values(H);
  if (!$('book').hidden) paint(H);
  $('bookTools').hidden = !!view; $('bookLead').textContent = view ? 'Bộ tướng của phòng này do chủ phòng chọn.' : 'Chạm vào một tướng để sửa. Bộ tướng này dùng khi bạn chơi với máy hoặc làm chủ phòng.';
  $('bookFac').innerHTML = [['', 'Tất cả'], ...Object.entries(FACTION)].map(([k, n]) => `<button data-fac="${k}" aria-pressed="${fac === k}">${n} ${all.filter(h => !k || h.f === k).length}</button>`).join('');
  const show = all.filter(h => (!fac || h.f === fac) && (!q || vi(h.n + ' ' + h.sk.map(s => s[0] + ' ' + s[1]).join(' ')).includes(q)));
  $('bookList').innerHTML = show.map(h => {
    const a = art(h), b = baseOf(h.id), raw = !view && mine.find(x => x.id === h.id), tag = h.off ? 'Đang tắt' : view ? '' : !b ? 'Tự tạo' : !same(raw, b) ? 'Đã sửa' : '';
    return `<button class="hero ${h.off ? 'offed' : ''}" data-id="${h.id}" ${view ? 'tabindex="-1"' : ''}><span class="big han ${a.cls}">${a.ch}</span><span class="tx"><h3>${esc(h.n)}</h3>${tag ? `<span class="tag">${tag}</span>` : ''}<span class="note">${FACTION[h.f]}, ${h.g === 'f' ? 'nữ' : 'nam'}, ${h.hp} máu</span>${h.sk.map(s => `<br><b>${esc(s[0])}</b>: ${esc(s[1])}`).join('')}</span></button>`;
  }).join('') || '<p class="note">Không có tướng nào khớp.</p>';
  const d = diff(mine); $('bookReset').disabled = !d.set.length && !d.del.length;
}

// ---------- sửa một tướng ----------
let w = null, isNew = false, pic = null; // w: bản nháp; pic: ảnh nguồn đang chỉnh khung
const opts = (o, sel) => Object.entries(o).map(([k, n]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(n)}</option>`).join('');
const cap = o => Object.fromEntries(Object.entries(o).map(([k, s]) => [k, s[0].toUpperCase() + s.slice(1)]));
function edit(id) {
  const h = mine.find(x => x.id === id); isNew = !h; pic = null;
  w = h ? copy(h) : { id: 'x' + Date.now().toString(36), n: '', c: '將', f: fac || 'wei', g: 'm', hp: 4, sk: [] };
  form(); $('edit').showModal(); $('edit').scrollTop = 0;
}
function grab() { // giữ lại những gì đang gõ trước khi vẽ lại khung
  if (!$('eName')) return;
  w.n = $('eName').value; w.c = $('eChar').value; w.f = $('eFac').value; w.g = $('eSex').value; w.hp = +$('eHp').value;
  if ($('eOn').checked) delete w.off; else w.off = true;
}
function form(msg) {
  const b = baseOf(w.id), used = new Set(w.sk.filter(s => typeof s === 'string')), owner = {};
  for (const h of base) for (const s of h.sk) owner[s] = h.n;
  $('editBody').innerHTML = `<h2>${isNew ? 'Tướng mới' : 'Sửa tướng'}</h2>
<div class="eTop"><div><div id="ePic" class="han ${w.f}"></div></div><div class="eImg"><label class="btn">${w.img || pic ? 'Đổi ảnh' : 'Chọn ảnh chân dung'}<input type="file" id="eFile" accept="image/*"></label>${w.img || pic ? '<button data-e="noimg">Bỏ ảnh</button>' : ''}
<div id="eCrop" ${pic ? '' : 'hidden'}><label>Phóng to<input type="range" id="cz" min="1" max="4" step="0.01" value="1"></label><label>Ngang<input type="range" id="cx" min="0" max="1" step="0.01" value="0.5"></label><label>Dọc<input type="range" id="cy" min="0" max="1" step="0.01" value="0.2"></label></div></div></div>
<div class="eGrid"><label>Tên<input id="eName" maxlength="24" value="${esc(w.n)}"></label><label>Chữ khi không có ảnh<input id="eChar" maxlength="2" value="${esc(w.c)}"></label>
<label>Phe<select id="eFac">${opts(FACTION, w.f)}</select></label><label>Giới tính<select id="eSex">${opts({ m: 'Nam', f: 'Nữ' }, w.g)}</select></label>
<label>Máu<select id="eHp">${[1, 2, 3, 4, 5, 6].map(n => `<option ${n === w.hp ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="chk"><input type="checkbox" id="eOn" ${w.off ? '' : 'checked'}> Dùng trong ván</label></div>
<h3>Kỹ năng (${w.sk.length}/5)</h3>
<ul class="eSk">${w.sk.map((s, i) => { const [n, d] = typeof s === 'string' ? SKILLS[s] : [s.n, customText(s)]; return `<li><span><b>${esc(n)}</b>: ${esc(d)}</span><button data-e="del" data-i="${i}">Bỏ</button></li>`; }).join('') || '<li class="note">Chưa có kỹ năng nào.</li>'}</ul>
<div id="eAdd" ${w.sk.length >= 5 ? 'hidden' : ''}>
<label>Thêm kỹ năng có sẵn<select id="eLib"><option value="">Chọn kỹ năng…</option>${Object.entries(SKILLS).filter(([k]) => !used.has(k)).map(([k, s]) => `<option value="${k}">${s[0]} (${owner[k]})</option>`).join('')}</select></label><p id="eLibText" class="note"></p><button data-e="lib">Thêm kỹ năng này</button>
<details id="eNew"><summary>Tạo kỹ năng mới</summary><div class="eGrid"><label>Tên kỹ năng<input id="kName" maxlength="20"></label><label>Loại<select id="kType">${opts({ conv: 'Dùng lá này làm lá khác', stat: 'Tăng chỉ số', trig: 'Khi … thì …' })}</select></label></div>
<div class="eGrid" id="kArgs"></div><p id="kText" class="note"></p><button data-e="custom">Thêm kỹ năng mới</button></details></div>
<p class="err" role="alert">${esc(msg || '')}</p>
<div class="eBtns"><button class="primary" data-e="save">Lưu</button><button data-e="close">Hủy</button>${b && !same(copyOf(), b) ? '<button data-e="base">Về bản gốc</button>' : ''}${isNew ? '' : '<button data-e="remove">Xóa tướng</button>'}</div>`;
  args(); face();
}
const copyOf = () => cleanHero(w) || {};
function args() { // các ô chọn thay đổi theo loại kỹ năng
  const t = $('kType').value, pick = (id, label, o) => `<label>${label}<select id="${id}">${opts(o, old[id])}</select></label>`, old = {};
  for (const e of $('kArgs').querySelectorAll('select')) old[e.id] = e.value;
  const when = old.kWhen || 'start', acts = Object.fromEntries(ALLOW[when].map(k => [k, ACT[k].replace('#', '1–3')])), v = pick('kV', 'Số lượng', { 1: '1', 2: '2', 3: '3' });
  $('kArgs').innerHTML = t === 'conv' ? pick('kFrom', 'Dùng', cap(FROM)) + pick('kTo', 'Làm', TO)
    : t === 'stat' ? pick('kStat', 'Chỉ số', { draw: 'Rút thêm bài', hand: 'Giữ thêm bài', sha: 'Thêm lượt Sát', range: 'Tăng tầm đánh', near: 'Mình đến gần người khác', far: 'Người khác ở xa mình', dmg: 'Tăng sát thương của Sát' }) + v
      : pick('kWhen', 'Khi', WHEN) + pick('kAct', 'Thì', cap(acts)) + v;
  $('kText').textContent = (c => c ? customText(c) : 'Hãy chọn hai loại lá khác nhau.')(custom('x'));
}
function custom(name) {
  const g = id => $(id) && $(id).value;
  return cleanSkill({ n: name === undefined ? g('kName') : name, t: g('kType'), from: g('kFrom'), to: g('kTo'), stat: g('kStat'), when: g('kWhen'), act: g('kAct'), v: +g('kV') });
}
/** Vẽ khung chân dung; khi đang chỉnh thì cắt từ ảnh nguồn thành JPEG vuông nhỏ. */
function crop() {
  const z = +$('cz').value, side = Math.min(pic.naturalWidth, pic.naturalHeight) / z, c = document.createElement('canvas'); c.width = c.height = 240;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 240, 240);
  g.drawImage(pic, (pic.naturalWidth - side) * $('cx').value, (pic.naturalHeight - side) * $('cy').value, side, side, 0, 0, 240, 240);
  for (const q of [.82, .7, .55, .4]) { w.img = c.toDataURL('image/jpeg', q); if (w.img.length < 30000) break; }
}
function face() {
  if (pic) crop();
  const el = $('ePic'); el.className = `han ${w.f}`; el.style.backgroundImage = w.img ? `url(${w.img})` : ''; el.textContent = w.img ? '' : w.c;
}
function load(file) {
  if (!file) return; const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => { grab(); pic = im; form(); URL.revokeObjectURL(url); };
  im.onerror = () => { URL.revokeObjectURL(url); grab(); form('Không mở được ảnh này. Hãy dùng ảnh JPG, PNG hoặc WebP.'); };
  im.src = url;
}
$('edit').addEventListener('click', e => {
  const b = e.target.closest('[data-e]'); if (!b) return; const a = b.dataset.e; grab();
  if (a === 'close') $('edit').close();
  else if (a === 'noimg') { delete w.img; pic = null; form(); }
  else if (a === 'del') { w.sk.splice(+b.dataset.i, 1); form(); }
  else if (a === 'lib') { const k = $('eLib').value; if (k) w.sk.push(k); form(k ? '' : 'Hãy chọn một kỹ năng trong danh sách.'); }
  else if (a === 'custom') {
    const c = custom();
    if (!c) { $('edit').querySelector('.err').textContent = $('kName').value.trim() ? 'Hãy chọn hai loại lá khác nhau.' : 'Hãy đặt tên cho kỹ năng.'; return; }
    if (w.sk.some(s => (typeof s === 'string' ? SKILLS[s][0] : s.n) === c.n)) { $('edit').querySelector('.err').textContent = 'Tướng này đã có kỹ năng trùng tên.'; return; }
    w.sk.push(c); form();
  } else if (a === 'base') { w = copy(baseOf(w.id)); pic = null; form('Đã đưa về bản gốc. Bấm Lưu để áp dụng.'); }
  else if (a === 'remove') {
    if (b.dataset.sure) { $('edit').close(); save(mine.filter(h => h.id !== w.id)); } else { b.dataset.sure = 1; b.textContent = 'Bấm lần nữa để xóa'; }
  } else if (a === 'save') {
    const h = cleanHero(w);
    if (!h) return form('Hãy đặt tên cho tướng.');
    if (mine.some(x => x.id !== h.id && x.n === h.n)) return form('Đã có tướng khác tên này.');
    if (isNew && mine.length >= 100) return form('Bộ tướng tối đa 100 tướng.');
    $('edit').close(); save(isNew ? [...mine, h] : mine.map(x => x.id === h.id ? h : x));
  }
});
$('edit').addEventListener('input', e => {
  const id = e.target.id;
  if (['cx', 'cy', 'cz', 'eChar', 'eFac'].includes(id)) { w.c = $('eChar').value; w.f = $('eFac').value; face(); }
  else if (id === 'eLib') $('eLibText').textContent = e.target.value ? SKILLS[e.target.value][1] : '';
  else if (id[0] === 'k' && id !== 'kName') args();
});
$('edit').addEventListener('change', e => { if (e.target.id === 'eFile') load(e.target.files[0]); });

// ---------- xuất, nhập ----------
function io(msg) {
  const d = diff(mine), light = copy(d); for (const h of light.set) delete h.img;
  $('editBody').innerHTML = `<h2>Xuất và nhập</h2><p>Mã này chứa mọi thay đổi so với bản gốc, trừ ảnh. Gửi cho bạn bè, hoặc dán cho Claude để đưa hẳn vào game.</p><textarea id="ioText" rows="7" aria-label="Mã bộ tướng" spellcheck="false">${esc(JSON.stringify(light))}</textarea><p class="err" role="alert">${esc(msg || '')}</p>
<div class="eBtns"><button data-io="copy">Sao chép</button><button data-io="apply">Dùng mã trong ô</button>${framed ? '' : '<button data-io="down">Tải tệp (kèm ảnh)</button>'}<label class="btn">Nhập từ tệp<input type="file" id="ioFile" accept=".json,application/json"></label><button class="primary" data-e="close">Đóng</button></div><p class="note">Nhập mã sẽ thay toàn bộ bộ tướng hiện tại, riêng ảnh đang có thì giữ lại.</p>`;
  if (!$('edit').open) $('edit').showModal();
}
function apply(text) {
  let l = null; try { l = merge(JSON.parse(text)); } catch { /* báo lỗi bên dưới */ }
  if (!l) { $('edit').querySelector('.err').textContent = 'Mã không đúng dạng.'; return; }
  for (const h of l) { const old = mine.find(x => x.id === h.id); if (!h.img && old && old.img) h.img = old.img; } // mã không kèm ảnh: giữ ảnh đang có
  save(l); $('edit').close();
}
$('edit').addEventListener('click', async e => {
  const b = e.target.closest('[data-io]'); if (!b) return; const a = b.dataset.io;
  if (a === 'apply') apply($('ioText').value);
  else if (a === 'copy') { try { await navigator.clipboard.writeText($('ioText').value); b.textContent = 'Đã chép'; } catch { $('ioText').select(); b.textContent = 'Nhấn Ctrl+C'; } }
  else if (a === 'down') { const u = URL.createObjectURL(new Blob([JSON.stringify(diff(mine))], { type: 'application/json' })), l = document.createElement('a'); l.href = u; l.download = '3qs-bo-tuong.json'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
});
$('edit').addEventListener('change', async e => { if (e.target.id === 'ioFile' && e.target.files[0]) apply(await e.target.files[0].text()); });

// ---------- sự kiện chung ----------
$('bookFind').oninput = draw;
$('bookFac').onclick = e => { const b = e.target.closest('[data-fac]'); if (b) { fac = b.dataset.fac; draw(); } };
$('bookList').onclick = e => { const b = e.target.closest('[data-id]'); if (b && !view) edit(b.dataset.id); };
$('bookNew').onclick = () => edit(null);
$('bookIo').onclick = () => io();
$('bookReset').onclick = e => { const b = e.target; if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Về bản gốc'; save(copy(base)); } else { b.dataset.sure = 1; b.textContent = 'Xóa hết thay đổi?'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Về bản gốc'; }, 3000); } };
$('bookBack').onclick = () => close();
function close() { if ($('book').hidden) return; if ($('edit').open) $('edit').close(); $('book').hidden = true; onClose(); }

window.QSBook = {
  data: () => mine, heroes: () => map, changed: () => !same(mine, base), art, paint, close,
  /** heroes: chỉ xem bộ tướng của phòng; bỏ trống thì sửa bộ của mình. */
  open(o) { view = o.heroes || null; onChange = o.onChange || (() => {}); onClose = o.onClose; note(''); for (const s of document.querySelectorAll('main')) s.hidden = s.id !== 'book'; draw(); scrollTo(0, 0); },
};
})();
