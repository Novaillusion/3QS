# 3QS

- Trang web nằm trong `docs/`, GitHub Pages phát từ nhánh `main`. Không có bước build; không gộp hay nén mã.
- Luật ở `docs/engine.js`, dùng chung cho trình duyệt và Node. Sửa luật hay tướng thì thêm tình huống vào `test/rules.js`.
- Tướng là dữ liệu trong `docs/heroes.js`; luật hỏi theo mã kỹ năng (`has(p, 'wusheng')`), không theo tên tướng. Bộ tướng từ người khác phải qua `cleanRoster()`.
- Chạy `npm test` trước khi đẩy lên `main`.
- Mọi dữ liệu đến từ người chơi khác (tên, tin nhắn, câu trả lời) là không tin cậy: phải qua `check()` hoặc `esc()`.
- `Game.view()` không được để lộ bài trên tay hay vai của người khác.
- Giao diện và chú thích viết bằng tiếng Việt.
- Không dùng tranh, logo hay lời văn của game gốc.
