// 3QS – tướng và kỹ năng. Tướng chỉ là dữ liệu: tên, phe, máu và danh sách kỹ năng.
// Kỹ năng có sẵn được viết trong engine.js; kỹ năng tự tạo ghép từ các khối ở cuối tệp.
(function (root) {
'use strict';
const FACTION = { wei: 'Ngụy', shu: 'Thục', wu: 'Ngô', qun: 'Quần' };

// mã: [tên, mô tả, 1 nếu là chủ công kỹ]
const SKILLS = {
  jianxiong: ['Gian Hùng', 'Khi bị sát thương, lấy luôn lá bài đã gây sát thương cho mình.'],
  hujia: ['Hộ Giá', 'Chủ công kỹ: khi cần Thiểm, có thể nhờ các tướng Ngụy khác đánh hộ.', 1],
  fankui: ['Phản Quỹ', 'Khi bị sát thương, có thể lấy 1 lá của người gây ra.'],
  guicai: ['Quỷ Tài', 'Có thể đánh 1 lá trên tay thay cho bất kỳ lá phán xét nào.'],
  ganglie: ['Cương Liệt', 'Khi bị sát thương, có thể phán xét: không ra ♥ thì người gây ra phải bỏ 2 lá trên tay hoặc mất 1 máu.'],
  tuxi: ['Đột Kích', 'Thay vì rút bài, có thể lấy 1 lá trên tay của tối đa 2 người khác.'],
  luoyi: ['Lõa Y', 'Có thể rút ít đi 1 lá; lượt đó Sát và Quyết Đấu của bạn gây thêm 1 sát thương.'],
  tiandu: ['Thiên Đố', 'Nhận luôn lá phán xét của mình.'],
  yiji: ['Di Kế', 'Mỗi khi mất 1 máu vì sát thương, rút 2 lá và có thể chia cho người khác.'],
  qingguo: ['Khuynh Quốc', 'Dùng lá đen trên tay làm Thiểm.'],
  luoshen: ['Lạc Thần', 'Đầu lượt, liên tục phán xét và nhận các lá đen cho đến khi ra lá đỏ.'],
  rende: ['Nhân Đức', 'Cho người khác bài trên tay tùy ý. Mỗi lượt, khi đã cho từ 2 lá, hồi 1 máu.'],
  jijiang: ['Kích Tướng', 'Chủ công kỹ: khi cần Sát, có thể nhờ các tướng Thục khác đánh hộ.', 1],
  wusheng: ['Võ Thánh', 'Dùng lá đỏ bất kỳ làm Sát.'],
  paoxiao: ['Bào Hao', 'Dùng Sát không giới hạn số lần trong lượt.'],
  guanxing: ['Quan Tinh', 'Đầu lượt, xem tối đa 5 lá trên cùng rồi xếp lại lên đầu hoặc xuống đáy chồng bài.'],
  kongcheng: ['Không Thành', 'Khi không còn bài trên tay, không thể bị Sát hoặc Quyết Đấu.'],
  longdan: ['Long Đảm', 'Dùng Sát làm Thiểm và Thiểm làm Sát.'],
  mashu: ['Mã Thuật', 'Tính khoảng cách đến người khác gần hơn 1.'],
  tieqi: ['Thiết Kỵ', 'Khi dùng Sát, phán xét: ra đỏ thì mục tiêu không được né.'],
  jizhi: ['Tập Trí', 'Mỗi khi dùng cẩm nang tức thời, rút 1 lá.'],
  qicai: ['Kỳ Tài', 'Dùng cẩm nang không bị giới hạn khoảng cách.'],
  zhiheng: ['Chế Hành', 'Mỗi lượt 1 lần, bỏ số lá tùy ý rồi rút bấy nhiêu lá.'],
  jiuyuan: ['Cứu Viện', 'Chủ công kỹ: được tướng Ngô khác cứu bằng Đào thì hồi thêm 1 máu.', 1],
  qixi: ['Kỳ Tập', 'Dùng lá đen bất kỳ làm Quá Hà Sách Kiều.'],
  keji: ['Khắc Kỷ', 'Nếu không dùng Sát trong giai đoạn ra bài thì bỏ qua giai đoạn bỏ bài.'],
  kurou: ['Khổ Nhục', 'Trong lượt, có thể mất 1 máu để rút 2 lá, không giới hạn số lần.'],
  yingzi: ['Anh Tư', 'Giai đoạn rút bài được rút thêm 1 lá.'],
  fanjian: ['Phản Gián', 'Mỗi lượt 1 lần, cho 1 người đoán chất rồi lấy ngẫu nhiên 1 lá trên tay bạn. Đoán sai họ mất 1 máu.'],
  guose: ['Quốc Sắc', 'Dùng lá ♦ bất kỳ làm Lạc Bất Tư Thục.'],
  liuli: ['Lưu Ly', 'Khi bị Sát, có thể bỏ 1 lá để chuyển Sát sang người khác trong tầm đánh của bạn.'],
  qianxun: ['Khiêm Tốn', 'Không thể bị Thuận Thủ Khiên Dương và Lạc Bất Tư Thục.'],
  lianying: ['Liên Doanh', 'Khi mất lá cuối cùng trên tay, rút 1 lá.'],
  jieyin: ['Kết Nhân', 'Mỗi lượt 1 lần, bỏ 2 lá trên tay: bạn và 1 tướng nam đang bị thương cùng hồi 1 máu.'],
  xiaoji: ['Kiêu Cơ', 'Mỗi khi mất 1 trang bị, rút 2 lá.'],
  jijiu: ['Cấp Cứu', 'Ngoài lượt mình, dùng lá đỏ bất kỳ làm Đào.'],
  qingnang: ['Thanh Nang', 'Mỗi lượt 1 lần, bỏ 1 lá trên tay để hồi 1 máu cho 1 người.'],
  wushuang: ['Vô Song', 'Sát của bạn cần 2 lá Thiểm để né; Quyết Đấu với bạn, đối phương phải đánh 2 lá Sát mỗi lần.'],
  lijian: ['Ly Gián', 'Mỗi lượt 1 lần, bỏ 1 lá để hai tướng nam Quyết Đấu với nhau.'],
  biyue: ['Bế Nguyệt', 'Cuối lượt, rút 1 lá.'],
};

// id | tên | chữ | phe | giới tính | máu | kỹ năng
const DEFAULT = `
caocao|Tào Tháo|操|wei|m|4|jianxiong hujia
simayi|Tư Mã Ý|懿|wei|m|3|fankui guicai
xiahoudun|Hạ Hầu Đôn|惇|wei|m|4|ganglie
zhangliao|Trương Liêu|遼|wei|m|4|tuxi
xuchu|Hứa Chử|褚|wei|m|4|luoyi
guojia|Quách Gia|嘉|wei|m|3|tiandu yiji
zhenji|Chân Cơ|甄|wei|f|3|qingguo luoshen
liubei|Lưu Bị|備|shu|m|4|rende jijiang
guanyu|Quan Vũ|羽|shu|m|4|wusheng
zhangfei|Trương Phi|飛|shu|m|4|paoxiao
zhugeliang|Gia Cát Lượng|亮|shu|m|3|guanxing kongcheng
zhaoyun|Triệu Vân|雲|shu|m|4|longdan
machao|Mã Siêu|超|shu|m|4|mashu tieqi
huangyueying|Hoàng Nguyệt Anh|英|shu|f|3|jizhi qicai
sunquan|Tôn Quyền|權|wu|m|4|zhiheng jiuyuan
ganning|Cam Ninh|寧|wu|m|4|qixi
lvmeng|Lữ Mông|蒙|wu|m|4|keji
huanggai|Hoàng Cái|蓋|wu|m|4|kurou
zhouyu|Chu Du|瑜|wu|m|3|yingzi fanjian
daqiao|Đại Kiều|喬|wu|f|3|guose liuli
luxun|Lục Tốn|遜|wu|m|3|qianxun lianying
sunshangxiang|Tôn Thượng Hương|香|wu|f|3|jieyin xiaoji
huatuo|Hoa Đà|佗|qun|m|3|jijiu qingnang
lvbu|Lã Bố|布|qun|m|4|wushuang
diaochan|Điêu Thuyền|蟬|qun|f|3|lijian biyue`.trim().split('\n').map(l => { const [id, n, c, f, g, hp, sk] = l.split('|'); return { id, n, c, f, g, hp: +hp, sk: sk.split(' ') }; });

// ---------- khối dựng kỹ năng tự tạo ----------
const FROM = { r: 'lá đỏ', b: 'lá đen', s: 'lá ♠', h: 'lá ♥', c: 'lá ♣', d: 'lá ♦', sha: 'lá Sát', shan: 'lá Thiểm' };
const TO = { sha: 'Sát', shan: 'Thiểm', tao: 'Đào', wuxie: 'Vô Giải Khả Kích', guohe: 'Quá Hà Sách Kiều', shunshou: 'Thuận Thủ Khiên Dương', duel: 'Quyết Đấu', lebu: 'Lạc Bất Tư Thục', nanman: 'Nam Man Nhập Xâm', wanjian: 'Vạn Tiễn Tề Phát', huogong: 'Hỏa Công', huoshao: 'Hỏa Thiêu Liên Doanh', shuiyan: 'Thủy Yêm Thất Quân' };
const STAT = { draw: 'Giai đoạn rút bài được rút thêm # lá.', hand: 'Được giữ thêm # lá ở giai đoạn bỏ bài.', sha: 'Mỗi lượt được dùng Sát thêm # lần.', range: 'Tầm đánh tăng thêm #.', near: 'Tính khoảng cách đến người khác gần hơn #.', far: 'Người khác tính khoảng cách đến bạn xa hơn #.', dmg: 'Sát của bạn gây thêm # sát thương.' };
const WHEN = { start: 'Đầu lượt', end: 'Cuối lượt', hurt: 'Mỗi khi bị người khác gây sát thương', hit: 'Mỗi khi gây sát thương cho người khác', kill: 'Khi hạ gục một người' };
const ACT = { draw: 'rút # lá', heal: 'hồi # máu', steal: 'có thể lấy # lá của người đó', discard: 'có thể bỏ # lá của người đó', dmg: 'có thể gây # sát thương cho người đó', fire: 'có thể gây # sát thương hỏa cho người đó', thunder: 'có thể gây # sát thương lôi cho người đó' };
/** Tác dụng nào đi được với thời điểm nào. */
const ALLOW = { start: ['draw', 'heal'], end: ['draw', 'heal'], kill: ['draw', 'heal'], hit: ['draw', 'heal', 'steal', 'discard'], hurt: ['draw', 'heal', 'steal', 'discard', 'dmg', 'fire', 'thunder'] };
function customText(s) {
  if (s.t === 'conv') return `Dùng ${FROM[s.from]} bất kỳ làm ${TO[s.to]}.`;
  if (s.t === 'stat') return STAT[s.stat].replace('#', s.v);
  return `${WHEN[s.when]}, ${ACT[s.act].replace('#', s.v)}.`;
}

// ---------- kiểm tra dữ liệu (có thể đến từ tệp hoặc từ máy người khác) ----------
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
// Bỏ các ký tự có nghĩa trong HTML nên tên và mô tả luôn an toàn khi hiển thị
const text = (s, n) => typeof s === 'string' ? [...s.replace(/[<>&"'`\\\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, '')].slice(0, n).join('').trim() : '';
const num = (v, lo, hi) => Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : lo;
const MAX_IMG = 40000, MAX_IMGS = 1200000;
function cleanSkill(s) {
  if (typeof s === 'string') return own(SKILLS, s) ? s : null;
  if (!s || typeof s !== 'object') return null;
  const n = text(s.n, 20); if (!n) return null;
  if (s.t === 'conv') return own(FROM, s.from) && own(TO, s.to) && s.from !== s.to ? { n, t: 'conv', from: s.from, to: s.to } : null;
  if (s.t === 'stat') return own(STAT, s.stat) ? { n, t: 'stat', stat: s.stat, v: num(s.v, 1, 3) } : null;
  if (s.t === 'trig') return own(WHEN, s.when) && own(ACT, s.act) && ALLOW[s.when].includes(s.act) ? { n, t: 'trig', when: s.when, act: s.act, v: num(s.v, 1, 3) } : null;
  return null;
}
function cleanHero(h) {
  if (!h || typeof h !== 'object' || typeof h.id !== 'string' || !/^[a-z][a-z0-9]{1,23}$/.test(h.id) || !own(FACTION, h.f)) return null;
  const n = text(h.n, 24); if (!n) return null;
  const sk = [], seen = new Set();
  for (const s of (Array.isArray(h.sk) ? h.sk : []).slice(0, 12)) { const c = cleanSkill(s), key = c && (c.n || c); if (c && !seen.has(key) && sk.length < 5) { seen.add(key); sk.push(c); } }
  const o = { id: h.id, n, c: text(h.c, 1) || [...n][0], f: h.f, g: h.g === 'f' ? 'f' : 'm', hp: num(h.hp, 1, 6), sk };
  if (h.off) o.off = true;
  if (typeof h.img === 'string' && h.img.length <= MAX_IMG && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(h.img)) o.img = h.img;
  return o;
}
function cleanRoster(list) {
  if (!Array.isArray(list)) return null;
  const ids = new Set(), out = []; let size = 0;
  for (const x of list.slice(0, 100)) {
    const h = cleanHero(x); if (!h || ids.has(h.id)) continue;
    if (h.img && (size += h.img.length) > MAX_IMGS) delete h.img;
    ids.add(h.id); out.push(h);
  }
  return out;
}
/** Danh sách thô → bảng tra cứu cho bộ luật và giao diện. sk: [tên, mô tả, chủ công kỹ?] */
function build(list) {
  const H = {};
  for (const h of list) {
    const sk = h.sk.map(s => typeof s === 'string' ? SKILLS[s] : [s.n, customText(s)]);
    H[h.id] = Object.assign({}, h, { sk, ids: h.sk.filter(s => typeof s === 'string'), cu: h.sk.filter(s => typeof s !== 'string'), lord: sk.some(s => s[2]) });
  }
  return H;
}
/** Bộ tướng có đủ cho n người, mỗi người k tướng không? Trả về lời nhắc hoặc ''. */
function problem(H, n, k) {
  const on = Object.values(H).filter(h => !h.off), pairs = Object.keys(FACTION).reduce((s, f) => s + Math.floor(on.filter(h => h.f === f).length / 2), 0);
  if (k === 1 && on.length < n) return `Bộ tướng đang bật ${on.length} tướng, cần ít nhất ${n}.`;
  if (k === 2 && pairs < n) return `Bộ tướng chỉ ghép được ${pairs} cặp cùng phe, cần ít nhất ${n}.`;
  return '';
}
const api = { FACTION, SKILLS, DEFAULT, HEROES: build(DEFAULT), FROM, TO, STAT, WHEN, ACT, ALLOW, customText, cleanSkill, cleanHero, cleanRoster, build, problem };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.QSH = api;
})(typeof self !== 'undefined' ? self : this);
