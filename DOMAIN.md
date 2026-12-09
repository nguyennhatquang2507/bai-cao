# Domain — Bài Cào

Cập nhật lần cuối: 2026-12-07.

Đây là bản đang chạy, và là domain của cả project. Sửa code mà đổi cách chơi thì sửa file này cùng lúc. Không ghi việc chưa làm trong file này.

Nguyên tắc cao nhất, không được quên: không viết unit test. Người dùng tự commit và tự push. Người viết code không chạy `git add`, `git commit`, hay `git push`. Việc chưa rõ thì hỏi lại, không tự ý quyết định.

Bản chơi chạy trên trình duyệt. HTML, CSS, JavaScript thuần, không framework, không bước build. Không tài khoản. Không chip, không tiền. GitHub Pages phục vụ thư mục gốc nhánh `main`.

### Vỏ

Vỏ dùng chung nằm trong repo này: `assets/css/shell.css`, `assets/css/home.css`, thư mục `assets/js/shared/` (`index.js` export một chỗ: shell, user, entry, net, route, messages), và khối `.shell` trong `index.html` / `404.html` (header + `#app` body + footer). Game sau copy các phần đó sang repo riêng; mỗi game khóa một bản, sửa vỏ game mới không đổi game cũ. File game chỉ `import … from "./shared/index.js"`, không import file con trong `shared/` trực tiếp. `assets/js/core.js` là cấu hình riêng từng game (tên, `peerPrefix`, …), không nhét vào shared.

**Clone / tạo game mới:**
- **Header và footer dùng chung** — copy nguyên cấu trúc `.shell-header` / `.shell-footer` (nav nhà/back, brand, footer ©). Game mới **chỉ khác phần body** trong `#app` (trang chủ, bàn chơi, luật game). Đổi chữ tiêu đề header thành tên game; footer giữ nguyên. Game bài mới có thể giữ bốn chất ♠ ♥ ♦ ♣ hai bên tiêu đề; game không phải bài thì bỏ chất.
- Luôn copy nguyên thư mục `assets/js/shared/` (không bỏ, không viết lại từ đầu). Trong đó: `user.js` hồ sơ `game-user`; `entry.js` form vào phòng + `game-has-room`; `net.js` PeerJS/mã phòng; `route.js` URL `/` và `/{mã}`; `shell.js` nút/header; `messages.js` lỗi mạng. Tạo `assets/js/core.js` riêng game với `peerPrefix` / `title` khác; không sửa prefix trong shared. Cùng origin thì mọi game đọc chung hồ sơ và trạng thái checkbox.

Mọi màn có header và footer. Header ghi **BÀI CÀO** cùng font UI chung, chữ vàng gold neon. Hai bên tiêu đề có bốn chất bài neon: trái ♠ ♥, phải ♦ ♣. Bên trái header có một nút **square white**: ở trang chủ là hình ngôi nhà, bấm chưa chuyển trang. Ở địa chỉ phòng `/{mã}` nút đổi thành mũi tên back; bấm thì hiện popup **Thoát phòng?** với **Ở lại** và **Thoát**. Bấm **Thoát** thì rời phòng về trang chủ. Footer ghi **© 2026 Made with ❤️ by nguyennhatquang2507.** Khi vào phòng, tiêu đề dùng màu trắng kem, ẩn bốn chất và giảm viền ở vỏ để đồng bộ với bàn.

UI (header, nút, mã phòng…) font **Noto Sans**. Rank trên lá bài (**A, 2–10, J, Q, K**) dùng **Playfair Display** — chữ J có chân xuống và móc; chất ♠♥♦♣ vẫn Noto Sans. Nút dùng `styleButton` từ `assets/js/shared/`. Màu class tiếng Anh: **white**, **green**, **red**, **yellow**. Hình: **square** hoặc **wide**. Nút mặc định nền đen, viền neon theo màu. Nút mã phòng là **wide yellow**, chiều ngang cố định, ghi **Mã phòng:** rồi đúng mã. Bấm mã để sao chép. Kết quả hiện bên dưới nút và mã vẫn đọc được khi sao chép thất bại. Không có nút **Copy link**. Trên bàn, mã phòng và các nút đổi chỗ, lịch sử dùng viền mảnh. Thao tác chính có nền xanh nhạt.

Popup dùng khung chung `openPopup` trong `assets/js/shared/` (export `index.js`): luôn có **title**, vùng **body** do từng màn truyền vào, nút **×** tròn neon đỏ (không nền) góc trên phải, và đóng khi bấm ra ngoài overlay. Khi bàn phím điện thoại mở, popup neo theo `visualViewport` để không bị che. Áp dụng mọi popup (chi tiết chỗ / lịch sử, mời ra, thoát phòng). Không popup bắt buộc nhập tên. Có thể đóng bằng Escape. Khi mở, focus vào nút đóng và khi đóng, focus quay lại nút vừa dùng nếu nút còn hiện.

### Luật

- 52 lá trong code. A = 1, 2–9 = đúng số, 10/J/Q/K = 0. Nút = tổng 3 lá chia 10 lấy dư. 9 cao nhất, 0 thấp nhất. Khi hiện ra, 0 nút viết là **Bù**.
- **Ba cào**: cả 3 lá đều là hình J/Q/K, tổ hợp nào cũng được (JQK, JJK, QQJ, KKK, …). Có ba cào thì thắng ngay, không so nút; trên bàn và popup ghi **Ba cào** thay cho số nút. Từ hai người cùng ba cào thì những người đó hòa, còn lại thua. Không ai ba cào thì mới so nút. Không sáp, không liêng. Chất không phân thắng thua.
- 2 đến 8 người, mỗi người 3 lá.
- Không có ba cào: một người nút cao nhất thì thắng. Từ hai người cùng nút cao nhất thì những người đó hòa. Cả bàn cùng nút thì cả bàn hòa. Thắng cộng 1 vào **Thắng**; hòa cũng cộng 1 cho từng người hòa (kể cả nhiều người cùng ba cào).

### Vào phòng

- Trang chủ không có dòng giới thiệu phía trên form. Form vào phòng nằm trong `assets/js/shared/entry.js`: ô tên, checkbox **Đã có phòng** ngay dưới ô tên, rồi một nút full chiều ngang **Tạo phòng**. Chưa nhập tên thì nút không bấm được. **Tạo phòng** vào bàn ngay. Tick **Đã có phòng** thì hiện thêm ô **Mã phòng**, và nút đổi thành **Vào phòng**. **Vào phòng** chưa bấm được cho đến khi tên hợp lệ và mã đúng 5 ký tự hợp lệ. Bỏ tick thì ẩn ô mã và nút trở lại **Tạo phòng**. Trạng thái checkbox nhớ trong `sessionStorage` key `game-has-room` (đóng tab thì mất; cùng origin mọi game dùng chung).
- Dưới form là khung hướng dẫn gồm **Cách chơi** rồi **Luật**. Cách chơi: tạo phòng rồi gửi link hoặc bấm mã phòng để copy gửi bạn bè; bạn bè mở link hoặc tick **Đã có phòng** → nhập mã → **Vào phòng**; khách **Sẵn sàng** tại ô của mình, chủ phòng **Chia bài** khi tất cả khách đã sẵn sàng; 3 lá úp, nặn bài riêng trên máy mình; **Khui bài** cả phòng thấy; cao nhất thắng, hòa thì mỗi người hòa +1. Luật: nút = tổng 3 lá chia 10 lấy dư (9 cao, 0 là **Bù**); A=1, 2–9 đúng số, 10/J/Q/K=0; **Ba cào** (3 lá J/Q/K bất kỳ) thắng ngay; 2–8 người; chủ phòng giữ tab mở.
- Hồ sơ user chung: `assets/js/shared/user.js`, `localStorage` key `game-user` (object JSON; `id` máy bền và `name`). Validate trong user module. `id` dùng khi cấm vào lại (tin `join.device`). Cùng origin GitHub Pages thì các game đọc chung hồ sơ này. Lần sau ô tên đã có sẵn, không phải gõ lại. Xóa hết tên thì lần sau hỏi lại. Clone game khác phải mang theo đúng `assets/js/shared/` và đúng key này.
- Mở link `/{mã}`: về trang chủ (URL về `/`), tự tick **Đã có phòng**, điền mã; có tên đã lưu thì điền tên và **vào phòng luôn**. Chưa có tên thì dừng ở form, lỗi dưới ô tên: **Tên không được để trống.**
- Địa chỉ phòng là `/{mã}`, ví dụ `/abcde` (`assets/js/shared/route.js`: `/` trang chủ, `/{mã}` vào bàn). Không dùng `?phong=`. Tạo phòng hoặc vào phòng từ trang chủ thì trình duyệt chuyển sang địa chỉ đó. Bấm Back thì về trang chủ và rời phòng.
- Tên từ 1 đến 30 ký tự; ô nhập không cho gõ quá 30. Trùng tên vẫn vào được. Mỗi máy có id nội bộ, không hiện trên bàn.
- Trước mỗi hiệp, khách bấm **Sẵn sàng** tại vị trí của mình. Avatar hiện dấu tick và chữ **Đã sẵn sàng** màu vàng. Khi phòng có ít nhất hai người và tất cả khách đã sẵn sàng, nút **Chia bài** xuất hiện trên bộ bài giữa bàn của chủ phòng. Người vào giữa hiệp chờ hiệp sau.
- Ai rớt mạng giữa hiệp thì hủy hiệp, không cộng thống kê.

### Một hiệp đang chạy

1. Xào bài úp. Không hiện mặt 52 lá. Lúc xào, bộ bài giữa flash neon nhẹ một cái và lắc nhẹ một nhịp rồi về chỗ cũ; xong hiệu ứng mới bắt đầu chia.
2. Chia chậm theo số người trong hiệp: 2 người → 0,7 giây một lá; mỗi người thêm thì nhanh hơn 0,1 giây; tối thiểu 0,3 giây một lá. Theo vòng, mỗi người một lá, đủ 3 lá. Lúc xào và chia không có nút bấm. Mọi lá úp. Canvas vẽ mỗi lá bay từ chồng bài đến ô của người nhận. Khi thiết bị yêu cầu giảm chuyển động, lá hiện trực tiếp ở ô. Sau khi lá cuối đáp xuống, màn **Nặn bài** mở tự động cho người đang chơi.
3. Chọn từng lá từ hàng hình thu nhỏ. Lá chưa xem hiện mặt lưng; lá đã xem hiện mặt bài riêng và dấu tick. Sau khi xem một lá, giữ mặt bài 4 giây rồi tự chuyển sang lá chưa xem tiếp theo; người chơi có thể chọn lá khác ngay. Trên Canvas, kéo thân lá để trượt, hoặc kéo từ góc để nặn. Kéo ngắn rồi thả thì lá úp lại; có hướng dẫn chuyển động nếu chưa thao tác. Rê chuột hoặc chạm nhẹ lá để hiện **Lật lá**; biểu tượng **Lật toàn bộ** xem lần lượt ba lá riêng tư. Sau khi xem đủ, ba lá tự xòe một lần trong ván, hàng chọn lá ở dưới ẩn đi. Hai nút có nhãn nằm ngay dưới ba lá, ở hai đầu hàng: **Úp bài** (viền, phụ) bên trái và **Khui bài** (nền xanh, chính) bên phải; trạng thái giữ nguyên cho đến khi chọn một trong hai. Khi quay về bàn, **Khui bài** cũng hiện trên ba lá tại vị trí của mình. Nút quay lại ở đầu màn hình cho phép đóng sớm và **Tiếp tục nặn bài** mở lại. Lá số 2–10 hiển thị đủ số dấu chất ở mặt bài Canvas.
4. **Khui bài** thì 3 lá ngửa trong ô trên bàn chung, cả phòng đều thấy.
5. Người cuối khui xong thì xử kết quả: ưu tiên ba cào, không thì so nút. Avatar người thắng và người hòa có viền xanh nhạt. Vị trí người chơi ghi **Ba cào** hoặc số nút / **Bù**. Nút **Sẵn sàng** tại vị trí của khách chưa bấm được khoảng 2 giây. Lá ngửa vẫn nằm tại chỗ.
6. Khách bấm **Sẵn sàng** để hiện trạng thái màu vàng và xóa bài cũ của mình. Bài cũ của chủ phòng giữ đến khi chia hiệp mới. Khi tất cả khách đã sẵn sàng, chủ phòng bấm **Chia bài** ở giữa bàn để bắt đầu hiệp tiếp theo.

### Bài và mạng

- Chủ phòng giữ bộ bài. Xào bằng Fisher–Yates và `crypto.getRandomValues`. Bộ đã xào khóa AES-GCM trong `sessionStorage`. Khóa chỉ nằm trong bộ nhớ tab. Tên không dùng làm khóa.
- Máy khách chỉ yêu cầu ba lá của mình khi mở màn **Nặn bài**. Việc tải bài chưa tính là đã xem. Lúc khui chỉ gửi “tôi khui”. Mặt lá do chủ phòng công bố.
- WebRTC hình sao qua PeerJS (`0.peerjs.com`). Thư viện `assets/js/shared/net.js` (mã phòng 5 ký tự, `createRoomNet`); prefix peer id nằm trong `assets/js/core.js` của từng game. Bài cào dùng `peerPrefix: "bai-cao-"` → peer id `bai-cao-{mã}` (ví dụ mã URL `abcde` → `bai-cao-abcde`) để không trùng phòng với game khác cùng broker. Người chơi chỉ thấy và nhập mã 5 ký tự; địa chỉ phòng vẫn `/{mã}`. STUN: năm máy Google và `stun.cloudflare.com`. Không gọi tiếng, không gọi video.
- Tối đa 8 người. Điện thoại làm chủ phòng được. Màn hình chủ phòng nên để mở, nên dùng Wi-Fi. Không có TURN nên một số mạng điện thoại không vào được. Tắt tab chủ phòng là phòng mất.

### File

`index.html` mở qua một trang web nhỏ trên máy, không mở thẳng file. CSS đã biên dịch được phục vụ trực tiếp; khi sửa `assets/css/home.scss`, chạy `npm run build:css` hoặc `npm run watch:css`. PeerJS tải từ CDN. Bộ bài kín chỉ ở `assets/js/deck-box.js`. Phần vẽ không nhận bộ bài đó.

Chơi thử trước khi đẩy code: chạy `./play.sh`, mở http://127.0.0.1:8765/. Hai tab trên cùng máy chơi được với nhau. Điện thoại cùng Wi-Fi dùng địa chỉ máy mà script in ra. Tắt bằng Ctrl+C thì server tắt và nhả cổng 8765. Vẫn cần mạng vì máy bắt tay là PeerJS.

```
bai-cao/
├── index.html
├── 404.html
├── play.sh
├── package.json
├── assets/images/avatars/    # avatar người chơi
├── assets/css/
│   ├── shell.css
│   ├── base.css
│   ├── home.css
│   ├── home.scss
│   ├── table.css
│   └── card.css
└── assets/js/
    ├── shared/
    │   ├── index.js
    │   ├── shell.js
    │   ├── user.js
    │   ├── entry.js
    │   ├── net.js
    │   ├── route.js
    │   └── messages.js
    ├── main.js
    ├── core.js
    ├── cards.js
    ├── round.js
    ├── visible.js
    ├── deck-box.js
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

Bàn xanh bo góc có tám ô, xếp quanh chồng bài ở giữa. Trên desktop, bàn căn giữa và giữ cùng chiều rộng khi chuyển từ chờ sang chơi. Trên màn hình thấp, bàn thấp hơn để chừa chỗ cho các nút. Trên điện thoại, bàn giữ chiều rộng theo cột nội dung và giảm chiều cao khi cần chừa chỗ cho khay ba lá. Số ván nằm trên thanh phòng. Ô trống có nhãn **Chỗ trống**. Tên người chơi đi cạnh hình tròn chứa chữ cái đầu, và ô chủ phòng có vương miện. Bài trên bàn chung vẫn úp khi người chơi xem riêng. Bấm một ô có người để xem tên, **Thắng: N** và những lá đã khui, kèm nhãn **Ba cào**, số nút hoặc **Bù** khi có. Đóng chi tiết bằng **×** hoặc bấm ra ngoài.

Chủ phòng có thể đổi chỗ khi bàn đang chờ: trước lúc chia và sau khi có kết quả, trước ván mới. Bấm trực tiếp vào một ô trống để chuyển chỗ của mình đến đó; hộp thoại **Bạn muốn đổi vị trí?** có hai lựa chọn **Có** và **Không**. Bàn chỉ đổi khi chọn **Có**. Khách vẫn thấy các ô trống nhưng không thể bấm để đổi chỗ. Bấm ô người chơi vẫn mở chi tiết. Trong chi tiết của người khác, chủ phòng có nút **Mời ra**. Bấm thì hỏi lại, kèm ô **Ngăn người này vào lại**, mặc định được chọn. Chọn rồi bấm **Mời ra** thì người đó rời phòng và trình duyệt của họ bị nhớ trong phòng này, mở lại link cũng không vào được. Bỏ chọn thì chỉ mời ra, họ vẫn vào lại được. Danh sách chặn mất khi chủ phòng đóng phòng.

Thanh phòng có mã sao chép, lựa chọn lưng bài và **Lịch sử**. **Sẵn sàng** xuất hiện tại vị trí của khách; **Chia bài** xuất hiện trên bộ bài giữa bàn của chủ phòng khi đủ điều kiện. Màn nặn bài mở tự động sau chia; sau khi xem đủ và trở về bàn, **Khui bài** hiện trên ba lá tại vị trí của mình. Chỗ trống hiển thị avatar dấu cộng; vương miện và dấu sẵn sàng gắn vào avatar người chơi. Chủ phòng có thể chọn chỗ trống để đổi vị trí. Lựa chọn lưng bài được nhớ trên trình duyệt.

Khi vào phòng, mỗi người được chủ phòng gán ngẫu nhiên một trong tám avatar động vật chưa được sử dụng. Avatar thống nhất trên các máy và giữ nguyên khi đổi ghế hoặc sang hiệp mới; khi người chơi rời phòng, hình đó có thể được gán lại cho người mới.

Khi mọi người đã khui, mỗi vị trí hiển thị **Thắng**, **Thua** hoặc **Hòa** cạnh điểm, kèm nền và viền xanh, đỏ trầm hoặc vàng nhạt tương ứng; avatar và bài có màu hoặc chuyển động nhẹ theo kết quả. Hiệu ứng ở từng vị trí chạy một lần mỗi hiệp, rồi giữ nhãn kết quả cho đến khi người đó sẵn sàng. Người chơi cũng thấy kết quả của mình ở giữa bàn trong khoảng 2,4 giây. Chế độ giảm chuyển động hiển thị kết quả tĩnh. Người sẵn sàng có dấu tick trên avatar và chữ **Đã sẵn sàng** màu vàng.

Danh sách lịch sử để trận gần nhất ở trên. Chưa có hiệp nào thì vẫn hiện một dòng giống hàng lịch sử nhưng không bấm được, chữ **Chưa có lịch sử trận đấu**. Mỗi dòng có số hiệp thật phía trước. Đã chơi 5 hiệp thì dòng trên cùng là 5, rồi 4, 3. Một người thắng thì dòng ghi số, tên và 3 lá. Hòa thì dòng ghi số và tên những người hòa, cách nhau bằng dấu phẩy (theo chỗ ngồi), không ghi chữ Hòa. Bấm một dòng thì popup khung chung hiện tiêu đề hiệp (tên người thắng, hoặc các tên hòa cách nhau bằng dấu phẩy), rồi từng người theo thứ tự chỗ ngồi (ô 1 → 8) với **Ba cào** hoặc số nút và đủ 3 lá, không ghi chữ Thắng / Thua / Hòa cạnh từng người. Trong popup có nút vuông vàng hình bộ bài; bấm thì xem snapshot thứ tự 52 lá sau khi xào (lá đầu chia trước, theo chỗ 1 → 8, ba vòng), dùng để đối chiếu máy chia. Nút mũi tên trắng quay lại chi tiết hiệp. Danh sách vẫn nằm phía sau. Đóng bằng **×** hoặc bấm ra ngoài. Mỗi hiệp lưu kèm snapshot bộ bài đã xào; hiệp hủy vì mất mạng không ghi. Đóng phòng thì mất lịch sử.

### Cố ý không làm

Chip, tài khoản, camera, micro, gọi tiếng, gọi video, manifest, service worker, khóa giao hoán, ảnh lá bài có bản quyền.
