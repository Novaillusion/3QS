# 3QS

Game thẻ bài Tam Quốc chơi trên web, 2–8 người, vai ẩn. Thiếu người thì thêm máy.

**Chơi:** https://novaillusion.github.io/3QS/

## Chơi với bạn bè

1. Một người mở trang, bấm **Tạo phòng** rồi gửi link cho cả nhóm.
2. Mọi người mở link, nhập tên, bấm **Vào phòng**.
3. Chủ phòng thêm máy cho đủ bàn rồi bắt đầu.

Phòng nằm trong trình duyệt của chủ phòng, nên:

- Chủ phòng phải giữ tab mở đến hết ván. Đóng hoặc tải lại tab là mất phòng. Nên dùng máy tính.
- Khách rớt mạng hoặc tải lại trang trong cùng tab vẫn về đúng ghế. Vắng quá 15 giây thì máy chơi hộ.
- Các trình duyệt nối thẳng với nhau, dịch vụ công cộng [PeerJS](https://peerjs.com) giúp tìm thấy nhau. Người trong phòng có thể biết địa chỉ IP của nhau, và chủ phòng rành kỹ thuật có thể xem được bài của mọi người. Hãy chơi với người quen.
- Một số mạng công ty hoặc 4G chặn kiểu nối này. Khi đó hãy đổi mạng, hoặc dùng máy chủ riêng ở dưới.

## Chơi 2 tướng

Chọn **2 tướng** ở phòng chờ hoặc ở mục Chơi với máy.

- Hai tướng phải cùng phe. Tướng chọn trước là chủ tướng, quyết định giới tính.
- Mỗi người được chia tối đa 7 tướng, luôn có ít nhất một cặp cùng phe. Vì chỉ có 25 tướng nên bàn đông được chia ít hơn: 5 người thì 5 tướng, 6 người thì 4, 7–8 người thì 3. Dùng được kỹ năng của cả hai tướng.
- Mỗi tướng góp nửa số máu gốc: tướng 4 máu tính 2, tướng 3 máu tính 1,5. Tổng là 3–4 máu.
- Dư nửa máu thì nhận dấu **Âm Dương Ngư**, dùng một lần cả ván: rút 1 lá trong giai đoạn ra bài, hoặc giữ thêm 2 lá trong giai đoạn bỏ bài của lượt đó.
- Ghép Tư Mã Ý với Chân Cơ: mỗi lượt chỉ được dùng Quỷ Tài một lần cho Lạc Thần của mình, để tránh rút bài vô hạn.

## Úp tướng

Bật hoặc tắt ở phòng chờ và mục Chơi với máy, dùng được cho cả 1 lẫn 2 tướng. Mặc định bật.

- Mọi người úp tướng lúc đầu ván, kể cả Chủ công. Người khác chỉ thấy số máu, số bài và trang bị.
- Tướng còn úp thì kỹ năng chưa có tác dụng. Úp hết thì chưa có phe và giới tính, nên không bị chọn bởi Kết Nhân, Ly Gián và không nối đội hình của Hỏa Thiêu Liên Doanh.
- Lật ở đầu lượt mình, trong giai đoạn ra bài, hoặc ngay lúc muốn dùng kỹ năng, kể cả ngoài lượt. Đã lật thì không úp lại. Tử trận thì lộ hết.
- Âm Dương Ngư chỉ nhận khi đã lật đủ hai tướng.

## Bách khoa tướng

Bấm **Bách khoa tướng** ở trang đầu, hoặc **Sửa bộ tướng** trong phòng chờ nếu là chủ phòng.

- Sửa tên, phe, giới tính, máu, chân dung và kỹ năng của từng tướng; tắt tướng không muốn dùng; thêm hoặc xóa tướng.
- Kỹ năng lấy từ 37 kỹ năng có sẵn, hoặc tự tạo theo ba dạng: dùng lá này làm lá khác, tăng chỉ số, và "khi … thì …". Mỗi tướng tối đa 5 kỹ năng. Cơ chế nằm ngoài các dạng này phải viết thêm trong `docs/engine.js`.
- Thay đổi lưu trong trình duyệt đang dùng. Trong phòng online, cả phòng chơi theo bộ tướng của chủ phòng, kể cả ảnh.
- **Xuất / Nhập** để chuyển sang máy khác. Muốn đổi bản gốc cho mọi người thì sửa bảng `DEFAULT` trong `docs/heroes.js`.

## Cập nhật trang

GitHub Pages phát nhánh `main`. Game nằm trong `docs/`; `index.html` ở thư mục gốc chỉ chuyển hướng vào đó. Đẩy thay đổi lên `main` là trang tự cập nhật sau khoảng một, hai phút. Trước khi đẩy, chạy `npm test`.

## Trên điện thoại

Bàn chơi luôn nằm ngang. Cầm dọc thì cả bàn tự xoay 90°, chỉ cần nghiêng máy sang; bật tự động xoay thì trình duyệt tự chuyển. Trên Android có thêm nút **Toàn màn hình**, vừa ẩn thanh địa chỉ vừa khóa hướng ngang.

## Máy chủ riêng (không bắt buộc)

`npm install` rồi `npm start`, mở `http://localhost:3000`. Khi đó máy chủ giữ bài và ván chơi, không phụ thuộc chủ phòng. Cần nơi chạy được Node.js 18+ và WebSocket; GitHub Pages không chạy được phần này.

## Huyết Chiến

Ván bắt đầu từ 4 người trở lên: khi chỉ còn 3 người sống, lá Đào chỉ được đánh như Sát hoặc Thiểm đến hết ván. Các kỹ năng biến bài giữ nguyên, ví dụ Cấp Cứu vẫn dùng lá đỏ bất kỳ làm Đào, kể cả chính lá Đào. Đào Viên Kết Nghĩa và các kỹ năng hồi máu vẫn dùng được.

## Bộ bài

146 lá: bộ tiêu chuẩn 108 lá, thêm Hỏa Sát (5), Lôi Sát (9), Hỏa Công (3), Thiểm (9), Đào (4), Vô Giải Khả Kích (3) theo bộ Quân Tranh, và Hỏa Thiêu Liên Doanh (3), Thủy Yêm Thất Quân (2) theo Quốc Chiến. Chất, số và chức năng đối chiếu với [Wikia Tam Quốc Sát](https://tam-quoc-sat.fandom.com/vi/wiki/Danh_s%C3%A1ch_b%C3%A0i_%C4%91%C3%A1nh_Qu%C3%A2n_Tranh).

Hỏa Thiêu Liên Doanh vốn dùng "đội hình" của Quốc Chiến. Ở đây đội hình là những người có tướng cùng phe (Ngụy, Thục, Ngô, Quần) ngồi liền nhau.

## Khác với luật giấy

- Hết chồng rút thì xào lại chồng bỏ. Nếu cả hai đều cạn thì thêm một bộ bài mới, ván không bao giờ hòa. Cuối lượt mỗi người giữ tối đa 40 lá.
- Các kỹ năng gần như luôn có lợi tự kích hoạt: Gian Hùng, Thiên Đố, Lạc Thần, Thiết Kỵ, Tập Trí, Anh Tư, Khắc Kỷ, Liên Doanh, Kiêu Cơ, Bế Nguyệt.
- Không có luật riêng cho Chủ công: không cộng máu, không có Chủ công kỹ, chọn tướng cùng lúc với mọi người.
- Vô Giải Khả Kích chỉ hỏi người đang có lá này, theo thứ tự lượt.
- Hai người chơi: một Chủ công, một Phản tặc.

## Cấu trúc

| Tệp | Việc |
|---|---|
| `docs/engine.js` | Bài và toàn bộ luật |
| `docs/heroes.js` | Tướng, kỹ năng và các khối tạo kỹ năng |
| `docs/book.js` | Bách khoa tướng |
| `docs/art.js` | Tranh các lá bài, vẽ riêng cho 3QS bằng code |
| `docs/fx.js` | Hiệu ứng lửa và sét |
| `docs/ai.js` | Cách máy ra quyết định |
| `docs/room.js` | Phòng, ghế, trò chuyện |
| `docs/client.js`, `style.css`, `index.html` | Giao diện và kết nối |
| `docs/peerjs.min.js` | Thư viện PeerJS 1.5.4 (giấy phép MIT) |
| `server.js` | Máy chủ riêng, không bắt buộc |
| `test/` | `npm test` kiểm tra luật và cho máy tự chơi hàng nghìn ván |
