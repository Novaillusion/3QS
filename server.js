// 3QS – máy chủ: phục vụ trang web và giữ các phòng chơi. Chạy: npm install && npm start
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const { Room } = require('./docs/room.js');

const PORT = +process.env.PORT || 3000, MAX_ROOMS = 200;
const PUB = path.join(__dirname, 'docs');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
// Chỉ phục vụ đúng các tệp có sẵn trong docs/
const files = new Map(fs.readdirSync(PUB).filter(f => TYPES[path.extname(f)]).map(f => ['/' + f, f]));
files.set('/', 'index.html');

const server = http.createServer((req, res) => {
  const f = files.get(req.url.split('?')[0]);
  if (!f) { res.writeHead(404); return res.end('404'); }
  let body = fs.readFileSync(path.join(PUB, f));
  if (f === 'index.html') body = body.toString().replace('data-online="0"', 'data-online="1"');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] + '; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
});

const rooms = new Map();
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newCode() { let c; do c = Array.from({ length: 5 }, () => ABC[crypto.randomInt(ABC.length)]).join(''); while (rooms.has(c)); return c; }

const wss = new WebSocketServer({ server, maxPayload: 1500000 });
wss.on('connection', ws => {
  let room = null, seat = null, count = 0;
  const send = m => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
  const reset = setInterval(() => { count = 0; }, 1000);
  ws.alive = true; ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('message', data => {
    if (++count > 25 || (data.length > 8192 && !(room && room.host === seat))) return; // chỉ chủ phòng gửi bộ tướng (kèm ảnh)
    let m; try { m = JSON.parse(data); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'enter') {
      if (typeof m.token !== 'string' || m.token.length < 16 || m.token.length > 64) return;
      if (room) { room.leave(seat, send); room = seat = null; }
      let r;
      if (m.code) { r = rooms.get(String(m.code).toUpperCase()); if (!r) return send({ t: 'err', text: 'Không tìm thấy phòng này.' }); }
      else { if (rooms.size >= MAX_ROOMS) return send({ t: 'err', text: 'Máy chủ đang đầy phòng.' }); r = new Room(newCode()); rooms.set(r.code, r); }
      const s = r.join(m.token, m.name, send);
      if (typeof s === 'string') return send({ t: 'err', text: s });
      room = r; seat = s; return;
    }
    if (m.t === 'leave') { if (room) room.leave(seat, send); room = seat = null; return; }
    if (room && seat.send === send) room.handle(seat, m);
  });
  ws.on('close', () => { clearInterval(reset); if (room) room.leave(seat, send); });
});
setInterval(() => {
  for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); }
  for (const [c, r] of rooms) if (!r.online && Date.now() - r.touched > 10 * 60e3) { r.close(); rooms.delete(c); }
}, 30000);

server.listen(PORT, () => {
  console.log(`3QS đang chạy:\n  Máy này:      http://localhost:${PORT}`);
  for (const l of Object.values(os.networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log(`  Cùng Wi-Fi:   http://${l.address}:${PORT}`);
});
