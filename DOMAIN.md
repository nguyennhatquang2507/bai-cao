# Domain — Bài Cào

Cập nhật lần cuối: 2026-12-06.

Đây là bản đang chạy, và là domain của cả project. Sửa code mà đổi cách chơi thì sửa file này cùng lúc. Không ghi việc chưa làm trong file này.

Nguyên tắc cao nhất, không được quên: không viết unit test. Người dùng tự commit và tự push. Người viết code không chạy `git add`, `git commit`, hay `git push`. Việc chưa rõ thì hỏi lại, không tự ý quyết định.

Bản chơi chạy trên trình duyệt. HTML, CSS, JavaScript thuần, không framework, không bước build. Không tài khoản. Không chip, không tiền. GitHub Pages phục vụ thư mục gốc nhánh `main`.

### Vỏ

Vỏ dùng chung nằm trong repo này: `css/shell.css`, `js/shell.js`, và khối `.shell` trong `index.html` / `404.html`. Game sau copy các phần đó sang repo riêng; mỗi game khóa một bản, sửa vỏ game mới không đổi game cũ.

Mọi màn có header và footer. Header ghi **BÀI CÀO** cùng font UI chung, chữ vàng gold neon. Hai bên tiêu đề có bốn chất bài neon: trái ♠ ♥, phải ♦ ♣. Bên trái header có một nút **square white**: ở trang chủ là hình ngôi nhà, bấm chưa chuyển trang. Ở địa chỉ phòng `/{mã}` nút đổi thành mũi tên back; bấm thì hiện popup **Thoát phòng?** với **Ở lại** và **Thoát**. Bấm **Thoát** thì rời phòng về trang chủ. Footer ghi **© 2026 Made with ❤️ by nguyennhatquang2507.**

Cả trang một font, kể cả lá bài, mã phòng và chữ **BÀI CÀO** trên header. Nút dùng `styleButton` trong `js/shell.js`. Màu class tiếng Anh: **white**, **green**, **red**, **yellow**. Hình: **square** hoặc **wide**. Nút mặc định nền đen, viền neon theo màu. Nút mã phòng là **wide yellow**, chiều ngang cố định, ghi **Mã phòng:** rồi đúng mã. Bấm vào thì nút mờ, hiện **Đã copy**, không bấm được, sau 2 giây trở lại đúng mã. Không có nút **Copy link**.

Popup có ô nhập nằm cao hơn giữa màn hình. Khi bàn phím điện thoại mở, popup neo theo `visualViewport` để không bị che.

### Luật

- 52 lá trong code. A = 1, 2–9 = đúng số, 10/J/Q/K = 0. Nút = tổng 3 lá chia 10 lấy dư. 9 cao nhất, 0 thấp nhất. Khi hiện ra, 0 nút viết là **Bù**.
- **Ba cào**: cả 3 lá đều là hình J/Q/K, tổ hợp nào cũng được (JQK, JJK, QQJ, KKK, …). Có ba cào thì thắng ngay, không so nút; trên bàn và popup ghi **Ba cào** thay cho số nút. Từ hai người cùng ba cào thì những người đó hòa, còn lại thua. Không ai ba cào thì mới so nút. Không sáp, không liêng. Chất không phân thắng thua.
- 2 đến 8 người, mỗi người 3 lá.
- Không có ba cào: một người nút cao nhất thì thắng. Từ hai người cùng nút cao nhất thì những người đó hòa. Cả bàn cùng nút thì cả bàn hòa.

### Vào phòng

- Trang chủ có một form: ô tên, rồi hai nút ngang nhau **Tạo phòng** và **Đã có phòng**. Chưa nhập tên thì cả hai không bấm được. **Tạo phòng** vào bàn ngay. **Đã có phòng** mở popup để nhập mã và bấm **Vào phòng**. Chưa nhập mã thì nút đó không bấm được.
- Tên được nhớ trên trình duyệt của trang này. Lần sau ô tên đã có sẵn, không phải gõ lại. Xóa hết tên thì lần sau hỏi lại.
- Chưa có tên thì một popup bắt nhập tên, không bấm ra ngoài để tắt. Ở trang chủ nút là **Xong**. Ở link phòng nút là **Vào phòng**.
- Địa chỉ phòng là `/{mã}`, ví dụ `/abcde`. Không dùng `?phong=`. Tạo phòng hoặc vào phòng từ trang chủ thì trình duyệt chuyển sang địa chỉ đó. Bấm Back thì về trang chủ và rời phòng.
- Mở sẵn `/{mã}` khi đã có tên và phòng còn mở thì vào bàn ngay. Phòng không còn thì về trang chủ. Chưa có tên thì popup xin tên, rồi vào phòng.
- Tên từ 1 đến 16 ký tự. Trùng tên vẫn vào được. Mỗi máy có id nội bộ, không hiện trên bàn.
- Trước hiệp đầu, mọi người kể cả chủ phòng bấm **Sẵn sàng**. Nút đó đổi thành **Đã sẵn sàng**, và viền ô người đó sáng trắng neon. Chủ phòng còn có nút **Chia bài**, hiện sẵn và chưa bấm được. Khi mọi người đã sẵn sàng, kể cả chủ phòng, nút **Chia bài** mới bấm được. Bấm nút đó thì mới xào và chia. Người vào giữa hiệp thì chờ hiệp sau.
- Ai rớt mạng giữa hiệp thì hủy hiệp, không cộng thống kê.

### Một hiệp đang chạy

1. Xào bài úp. Không hiện mặt 52 lá.
2. Chia chậm, khoảng 0,6 giây một lá, theo vòng, mỗi người một lá, đủ 3 lá. Lúc xào, chia, xem bài và lật bài, viền ô là đen mỏng như lúc chưa sẵn sàng. Lúc xào và chia không có nút bấm. Mọi lá úp.
3. Chia xong có **Xem bài**. Chỉ hàng bài lớn của máy mình: bấm từng lá úp để xem mặt lá đó (có hiệu ứng lật), hoặc bấm **Xem bài** để mở cả 3. Ô trên bàn chung vẫn úp; người khác không thấy mặt. Đã mở đủ 3 lá thì nút **Xem bài** tắt và đổi thành **Lật bài**.
4. **Lật bài** thì 3 lá ngửa trong ô trên bàn chung, cả phòng đều thấy.
5. Người cuối lật xong thì xử kết quả: ưu tiên ba cào, không thì so nút. Ô người thắng và người hòa cùng viền xanh neon. Người thua giữ viền đen mỏng như lúc bình thường. Trong ô ghi **Ba cào** hoặc số nút / **Bù**. Không ghi chữ Thắng, Thua hay Hòa. Mọi người, kể cả chủ phòng, thấy lại nút **Sẵn sàng**. Chủ phòng còn thấy nút **Chia bài**, chưa bấm được. Lá ngửa vẫn nằm trong ô.
6. Ai bấm **Sẵn sàng** thì nút đổi thành **Đã sẵn sàng**, viền ô sáng trắng neon, lá và chữ **Ba cào** / số nút trong ô biến mất. Chủ phòng bấm nút này để xóa bài cũ của mình. Nút **Chia bài** chỉ bấm được khi mọi người đã sẵn sàng, kể cả chủ phòng. Bấm nút đó thì mới xào hiệp mới.

### Bài và mạng

- Chủ phòng giữ bộ bài. Xào bằng Fisher–Yates và `crypto.getRandomValues`. Bộ đã xào khóa AES-GCM trong `sessionStorage`. Khóa chỉ nằm trong bộ nhớ tab. Tên không dùng làm khóa.
- Máy khách chỉ nhận 3 lá của mình sau khi bấm **Xem bài** hoặc bấm một lá lớn để xem. Lúc lật chỉ gửi “tôi lật”. Mặt lá do chủ phòng công bố.
- WebRTC hình sao qua PeerJS (`0.peerjs.com`). STUN: năm máy Google và `stun.cloudflare.com`. Không gọi tiếng, không gọi video.
- Tối đa 8 người. Điện thoại làm chủ phòng được. Màn hình chủ phòng nên để mở, nên dùng Wi-Fi. Không có TURN nên một số mạng điện thoại không vào được. Tắt tab chủ phòng là phòng mất.

### File

Không build. `index.html` mở qua một trang web nhỏ trên máy, không mở thẳng file. PeerJS tải từ CDN. Bộ bài kín chỉ ở `js/deck-box.js`. Phần vẽ không nhận bộ bài đó.

Chơi thử trước khi đẩy code: chạy `./play.sh`, mở http://127.0.0.1:8765/. Hai tab trên cùng máy chơi được với nhau. Điện thoại cùng Wi-Fi dùng địa chỉ máy mà script in ra. Tắt bằng Ctrl+C thì server tắt và nhả cổng 8765. Vẫn cần mạng vì máy bắt tay là PeerJS.

```
bai-cao/
├── index.html
├── 404.html
├── play.sh
├── css/
│   ├── shell.css
│   ├── base.css
│   ├── home.css
│   ├── table.css
│   └── card.css
└── js/
    ├── main.js
    ├── shell.js
    ├── cards.js
    ├── round.js
    ├── visible.js
    ├── deck-box.js
    ├── messages.js
    ├── net.js
    ├── host.js
    ├── guest.js
    ├── view-home.js
    └── view-table.js
```

Tin chủ phòng gửi có số thứ tự: `join`, `seats`, `ready`, `shuffle`, `deal`, `look`, `your-cards`, `flip`, `show`, `result`, `replay`, `cancel`.

### Git

Repo https://github.com/nguyennhatquang2507/bai-cao.git. Nhánh `develop` để sửa. Nhánh `main` là bản chơi trên GitHub Pages. Pages đã bật từ nhánh `main`, thư mục gốc. Link chơi https://nguyennhatquang2507.github.io/bai-cao/ đã mở được.

Đưa bản chơi: merge `--no-ff` từ `develop` vào `main`, đẩy `main`, gắn tag `v0.1.0`, `v0.2.0`, … Tag không làm Pages chạy. Bản lỗi thì `git revert` trên `main`, không force push.

Người viết code không tự commit, không tự push. Không viết unit test. Việc chưa rõ thì hỏi lại, không tự ý quyết định.

### Giao diện bàn

Bàn là lưới 3×3. Ô giữa là bộ bài. Tám ô quanh đánh số cố định, góc trên-trái đi chiều kim đồng hồ:

```
1  2  3
8     4
7  6  5
```

Mỗi người có một số ô. Số đó là chỗ ngồi và là thứ tự chia. Chia từ ô 1 đến ô 8, bỏ ô trống. Người mới ngồi ô trống có số nhỏ nhất. Bài nằm trong ô của từng người, bản nhỏ. Ô thấp hơn hình vuông để còn chỗ cho bài của người cầm máy. Chín ô vẫn cùng một cỡ.

Mỗi người trong hiệp có một trạng thái bài: khởi tạo, xem bài, hoặc lật bài. Bàn chung chỉ nhìn trạng thái đó. Khởi tạo và xem bài thì ô úp. Lật bài thì ô ngửa. Xem bài chỉ mở mặt trên hàng bài lớn của máy mình (từng lá hoặc cả 3); bàn chung vẫn úp. Lá trong từng ô hiện nhỏ. Ba lá của người cầm máy còn hiện thêm một hàng lớn giữa bàn và nút bên dưới; lá úp trên hàng đó bấm được để xem riêng. Tên nằm trên cùng ô, căn giữa. Bài trong ô cũng căn giữa. Người đang cầm máy tên sáng trắng neon, không ghi thêm chữ. Ô chủ phòng có vương miện nhỏ vàng neon nằm trong góc trên-trái của ô. Tên dài xuống một hàng, vẫn không vừa thì hiện ba chấm. Dưới tên ghi **Thắng: N**. Bấm một ô thì popup giữa màn hình hiện tên, **Thắng: N**, và chỉ những lá đã lật cho cả phòng. Ai đã lật thì popup hiện **Ba cào** hoặc số nút / **Bù** của người đó. Sau khi người đó bấm **Sẵn sàng**, popup không còn dòng đó của hiệp trước. Chưa lật thì không hiện mặt và không hiện nhãn, kể cả lá mình vừa xem. Bấm ra ngoài thì đóng.

Chủ phòng có nút **Đổi chỗ**, chỉ khi bàn đang chờ: trước lúc xào và khi đang chờ mọi người bấm **Sẵn sàng**. Khách không thấy nút này. Bấm thì nút đổi thành **Xong**, và mỗi người đang có mặt hiện hai mũi tên **square green** đúng hướng ô kế bên, cố định sát đáy ô, được phép đè lên thông tin trong ô. Góc trên-trái là xuống và sang phải. Bấm **Xong** thì tắt, nút trở lại **Đổi chỗ**. Dời xong các mũi tên vẫn còn cho đến khi bấm **Xong**. Một mũi tên đi ô số nhỏ hơn một bậc, ô 1 sang ô 8. Mũi tên kia đi ô số lớn hơn một bậc, ô 8 sang ô 1. Ô đích có người thì đổi chỗ. Trong lúc các mũi tên đang hiện, bấm ô không mở popup. Chủ phòng còn thấy nút **×** **square red** cố định góc trên-phải trên ô người khác, cũng được phép đè lên thông tin trong ô. Bấm thì hỏi lại, kèm ô **Ngăn người này vào lại**, mặc định được chọn. Chọn rồi bấm **Mời ra** thì người đó rời phòng và trình duyệt của họ bị nhớ trong phòng này, mở lại link cũng không vào được. Bỏ chọn thì chỉ mời ra, họ vẫn vào lại được. Danh sách chặn mất khi chủ phòng đóng phòng. Ô của chính chủ phòng không có nút **×**.

**Lịch sử** nằm cùng hàng với mã phòng. **Đổi chỗ** đứng ngay trước **Lịch sử**. Bấm **Lịch sử** thì nút đổi thành **Đóng**, và nút **Đổi chỗ** bị ẩn. Đóng lịch sử thì nút **Đổi chỗ** hiện lại nếu đang được phép. Không có dòng “Các hiệp”. Không hiện số người trong phòng. Không hiện các câu trạng thái phía trên bàn. Nút lớn phía dưới vẫn là **Sẵn sàng**, **Xem bài**, **Lật bài**. Chủ phòng có nút **Sẵn sàng** ngay từ lúc vào phòng, và sau hiệp cũng vậy để xóa bài cũ. Nút **Chia bài** của chủ phòng hiện trong lúc chờ, chưa bấm được cho đến khi mọi người đã bấm **Sẵn sàng**, kể cả chủ phòng.

Khi mọi người đã lật, popup giữa màn hình tự tắt sau 5 giây, không đẩy bàn. Bấm ra ngoài popup thì đóng ngay, không cần đợi hết 5 giây. Popup luôn có chữ **Người chiến thắng**. Một người thắng: ghi tên, **Ba cào** hoặc số nút, và 3 lá lớn. Hòa: vẫn ghi **Người chiến thắng**, liệt kê những người hòa cùng **Ba cào** hoặc số nút, không kèm lá. Ô bình thường viền đen mỏng. Sẵn sàng thì viền trắng neon. Đang xào, chia, xem bài và lật bài thì viền đen mỏng lại. Có kết quả thì ô thắng và ô hòa cùng viền xanh neon, ô thua giữ viền đen mỏng, cho đến khi người đó bấm **Sẵn sàng**.

Danh sách lịch sử để trận gần nhất ở trên. Mỗi dòng có số hiệp thật phía trước. Đã chơi 5 hiệp thì dòng trên cùng là 5, rồi 4, 3. Một người thắng thì dòng ghi số, tên và 3 lá. Hòa thì dòng ghi số và chữ Hòa. Bấm một dòng thì popup hiện từng người, **Ba cào** hoặc số nút, và đủ 3 lá. Danh sách vẫn nằm phía sau. Bấm ra ngoài thì đóng popup. Hiệp hủy vì mất mạng không ghi. Đóng phòng thì mất lịch sử.

### Cố ý không làm

Chip, tài khoản, camera, micro, gọi tiếng, gọi video, manifest, service worker, khóa giao hoán, ảnh lá bài có bản quyền.
