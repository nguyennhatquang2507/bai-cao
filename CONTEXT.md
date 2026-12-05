# Ngữ cảnh dự án — Bài Cào

Phương án chơi đã thống nhất ngày 2026-12-05. Mã nguồn bản chơi đã có trong thư mục làm việc, trên nhánh `develop`, chưa commit.

Cập nhật lần cuối: 2026-12-05.

## Mục tiêu

Bộ bài cào trên trình duyệt, thay cho bộ bài giấy khi mọi người không ngồi cùng nhau. Chơi cho vui. Không chip, không cược, không tiền.

## Đã chốt

- HTML, CSS, JavaScript thuần. Không framework.
- WebRTC. PeerJS để bắt tay. STUN công cộng của Google để dò đường.
- GitHub Pages. Máy tính và điện thoại mở bằng trình duyệt. Không manifest, không service worker.
- Luật A: chỉ so điểm. Không sáp, không ba tây, không liêng. Chất không phân thắng thua.
- 9 điểm cao nhất, rồi 8, 7, …, 0 thấp nhất. Tổng 10, 20 hoặc 30 là 0 điểm.
- Chủ phòng cũng là một người chơi. Giao diện không có bảng debug hiện 52 lá.
- Bảo mật mức chơi vui: khóa AES-GCM cho bộ bài lưu trên tab chủ phòng. Không khóa giao hoán, không ghép khóa từ id người chơi.
- Lá bài vẽ bằng CSS/SVG.
- Không tài khoản, không đăng nhập. Mỗi người tự đặt tên hiển thị trước khi vào phòng.
- Tên chỉ để hiện trên bàn và để chủ phòng nhận ra người chơi. Tên không phải khóa mã hóa bộ bài.
- Mỗi máy còn một id nội bộ sinh lúc kết nối, để phân biệt hai người trùng tên. Id này không hiện trên bàn.
- Chủ phòng tạo phòng xong thì vào bàn ngay, copy được mã phòng hoặc link phòng.
- Chỉ chủ phòng đổi được thứ tự ngồi, cho khớp chỗ ngồi ngoài đời. Thứ tự đó là thứ tự chia bài.
- Không gọi tiếng, không gọi video, không form chọn kiểu gọi. WebRTC chỉ gửi tin bài.
- Repo: https://github.com/nguyennhatquang2507/bai-cao.git, nhánh `main`.
- Người viết code không tự commit, không tự push. Chủ repo tự commit.

## Luật một hiệp

52 lá nằm sẵn trong code, một mảng JSON. Mỗi lá có id, chất, hạng và điểm.

- A = 1
- 2 đến 9 = đúng số
- 10, J, Q, K = 0
- Điểm = tổng 3 lá, chia 10, lấy phần dư

Từ 2 đến 8 người. Mỗi người 3 lá.

- Một người điểm cao nhất: người đó thắng, người còn lại thua.
- Từ hai người trở lên cùng điểm cao nhất: những người đó hòa, người thấp hơn thua.
- Cả bàn cùng điểm: cả bàn hòa.

Thống kê gắn với phòng, mất khi phòng đóng: số hiệp, số thắng, số hòa, số thua.

## Vào phòng và thứ tự ngồi

Trang đầu có hai cửa: **Tạo phòng** và **Vào phòng**.

Chủ phòng nhập tên, bấm **Tạo phòng**, rồi vào thẳng giao diện bàn. Trên bàn có mã phòng và link dạng địa chỉ trang cộng `?phong=MA`. Bấm để copy mã, bấm để copy link. Bạn mở link thì khỏi gõ mã. Bạn không có link thì chọn **Vào phòng** và gõ mã.

Người được mời phải nhập tên trước. Tên trống thì không vào. Tên lấy từ 1 đến 16 ký tự, cắt khoảng trắng hai đầu. Trùng tên vẫn vào được.

Trong lúc chờ, chủ phòng thấy danh sách người theo thứ tự ngồi. Mỗi người có nút lên và nút xuống để đổi chỗ với người kế bên. Kéo thả không dùng, vì trên điện thoại nút dễ bấm hơn. Chủ phòng cũng nằm trong danh sách và tự đổi chỗ của mình được. Người khác không đổi chỗ.

Đổi chỗ chỉ khi chưa xào. Hiệp đã bắt đầu thì thứ tự khóa đến khi bàn trở về trạng thái chờ. Hiệp sau chia theo thứ tự mới nhất.

## Luồng trên màn hình

Vào phòng xong, mỗi người bấm **Sẵn sàng**. Hiệp bắt đầu khi mọi người trong phòng đã bấm.

1. **Xào.** Bộ bài hiện giữa bàn, toàn lá úp, rồi xào. Thứ tự lá ngẫu nhiên. Không hiện mặt 52 lá.
2. **Chia.** Chia đều theo thứ tự vào phòng: mỗi vòng mỗi người một lá, đủ 3 vòng. Mỗi lá cách khoảng **0,6 giây**, gần tốc độ chia bài tay. Suốt lúc xào và chia không có nút. Mọi lá đang úp, kể cả trên máy mình.
3. **Xem bài.** Chia xong mới hiện nút **Xem bài**. Bấm rồi, chỉ máy mình thấy 3 lá của mình. Nút đó đổi thành **Lật bài**. Máy khác vẫn thấy lá úp.
4. **Lật bài.** Bấm **Lật bài** thì 3 lá của mình ngửa với cả phòng. Không lật hộ người khác.
5. **Hết hiệp.** Khi mọi người đã lật, trò tự tính điểm, hiện thông báo ai thắng hoặc những ai hòa, rồi hiện nút **Chơi lại**. Bàn trở về trạng thái đầu: bài gom lại, bộ bài úp ở giữa, chưa xào hiệp mới.
6. **Hiệp sau.** Hiệp mới chỉ chạy lại từ bước xào khi mọi người còn trong phòng đã bấm **Chơi lại**.

Người vào giữa hiệp thì chờ, không nhận bài hiệp đó. Ai rớt mạng giữa hiệp thì hủy hiệp, không cộng thống kê, phòng còn lại quay về bước sẵn sàng.

## Bài nằm ở đâu, khóa thế nào

Chủ phòng là máy giữ bàn, vì GitHub Pages không có máy chủ riêng.

- Danh sách 52 lá gốc nằm trong mã nguồn.
- Lúc bắt đầu hiệp, máy chủ phòng trộn bằng Fisher–Yates, số ngẫu nhiên lấy từ `crypto.getRandomValues`.
- Bộ đã trộn được mã hóa AES-GCM rồi ghi vào `sessionStorage` của tab chủ phòng.
- Khóa AES sinh ngẫu nhiên, chỉ nằm trong bộ nhớ tab. Không ghi cạnh bản mã, không gửi cho máy khác, không ghép từ tên hay id người chơi. Tên ai cũng đọc được trên bàn, hai người có thể trùng tên, nên tên không đủ làm bí mật.
- Máy khách chỉ nhận 3 lá của chính họ, và chỉ để hiện sau khi chính họ bấm **Xem bài**. Trước đó giao diện vẫn úp.
- Cả bộ bài không gửi cho máy khách.
- Lúc lật, máy khách chỉ gửi “tôi lật”. Mặt bài lấy từ bộ đã chia trên máy chủ phòng.
- Tải lại tab chủ phòng thì mất khóa và mất hiệp đang chơi.

Người mở công cụ trên đúng máy chủ phòng thì giải được bộ bài đang lưu. Điều đó được chấp nhận, vì đây là bàn chơi vui và mọi người chỉ nhìn giao diện.

## Mạng

Hình sao, tối đa 8 người tính cả chủ phòng. Máy chủ phòng giữ 7 kênh dữ liệu. Mỗi khách giữ 1 kênh, nối thẳng tới chủ phòng. Tin có số thứ tự. Máy khách bỏ tin cũ hoặc tin lặp.

Một điện thoại làm chủ phòng cho 7 máy còn lại là đủ sức. Tin chỉ là chữ nhỏ, không có hình hay tiếng. Trình duyệt điện thoại giữ nổi 7 kênh dữ liệu. Phần dễ gãy là đường mạng và việc khóa màn hình, không phải số 7.

## Việc không làm trong bản đầu

- Chip, cược, nhà cái, tiền.
- Tài khoản và bảng xếp hạng trên server.
- Camera, micro, gọi tiếng, gọi video, form chọn kiểu gọi.
- Manifest, service worker.
- Nút riêng để che bài. Xem bài và lật bài là hai trạng thái của cùng một nút, đúng các bước ở trên.
- Khóa giao hoán và bằng chứng trộn.
- Khóa ghép từ tên hoặc id người chơi.
- Ảnh lá bài có bản quyền.

## Giới hạn khi chơi

- Tắt tab chủ phòng, khóa máy, hoặc chuyển sang app khác thì phòng có thể đứng hoặc mất.
- Điện thoại chủ phòng nên ở Wi-Fi và để màn hình mở trong lúc chơi.
- Một số mạng điện thoại không nối được vì không có TURN. Khách nào không xuyên được thì chỉ người đó chưa vào bàn, phòng vẫn chơi với những người đã nối.
- Máy chủ PeerJS công cộng có thể chậm hoặc ngừng.

## Git

Remote `origin` trỏ tới https://github.com/nguyennhatquang2507/bai-cao.git.

Hai nhánh, không thêm nhánh khác:

- `main` là bản đang chơi. GitHub Pages chỉ lấy nhánh này. Địa chỉ https://nguyennhatquang2507.github.io/bai-cao/. Link phòng là địa chỉ đó cộng `?phong=MA`.
- Pages chưa bật. Bật một lần: Settings → Pages → Deploy from a branch → nhánh `main`, thư mục `/ (root)`. Các lần đẩy `main` sau đó tự lên trang, không cấu hình lại.
- `develop` là chỗ sửa hàng ngày. Nhánh này đã có trên máy và trên `origin`. Bạn bè không chơi trên nhánh này.
- Khi một bản trên `develop` đã chơi được, gộp vào `main` bằng merge commit, đẩy `main`, rồi gắn tag. Lúc đó link chơi mới đổi.

Đưa bản chơi lên, trên máy của chủ repo:

```bash
git checkout main
git merge --no-ff develop -m "Đưa develop lên bản chơi"
git push origin main
git tag -a v0.1.0 -m "Mô tả ngắn bản này chơi được gì"
git push origin v0.1.0
git checkout develop
```

Số tag tăng dần: `v0.1.0`, `v0.2.0`. Tag trỏ vào đúng commit trên `main` vừa đẩy, không trỏ vào `develop`.

Tag là nhãn để biết bản nào đã từng được đưa lên chơi. GitHub Pages không deploy từ tag. Pages chỉ theo nhánh `main`.

Bản vừa lên bị lỗi thì hoàn tác merge trên `main`, không sửa lịch sử đã đẩy:

```bash
git checkout main
git revert -m 1 HEAD
git push origin main
```

Tag cũ vẫn chỉ vào bản chơi được trước đó. Không xóa tag, không force push `main`.

Không chạy `git add`, `git commit`, hay `git push` trừ khi chủ repo nói rõ trong đúng lượt đó. Kể cả file ngữ cảnh này.

## Không làm cuộc gọi

Đã bỏ cuộc gọi. Không có form lúc tạo phòng, không micro, không camera. WebRTC chỉ dùng cho tin bài.

Lý do giữ lại để khỏi mở lại: điện thoại làm chủ phòng theo hình sao không gánh tiếng hoặc hình cho đủ 8 người. Muốn nói chuyện thì gọi bằng ứng dụng khác.

## Kiến trúc file

Cùng một bộ file cho chủ phòng và khách. Không có bước build. `index.html` mở trực tiếp, hoặc mở qua GitHub Pages. JavaScript dùng module (`type="module"`, `import` tương đối). PeerJS tải bằng một thẻ script từ CDN, vì thư viện này không phải module của mình.

Bộ bài kín chỉ nằm trong `deck-box.js` trên tab chủ phòng. File vẽ bàn không nhận bộ bài đó. Muốn hiện lá nào, não chủ phòng phải đưa đúng những lá đó vào trạng thái công khai hoặc vào tin riêng.

```
bai-cao/
├── index.html
├── css/
│   ├── base.css
│   ├── home.css
│   ├── table.css
│   └── card.css
└── js/
    ├── main.js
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

### Từng file

`index.html` — Khung hai vùng: cửa vào và bàn chơi. Gắn CSS, gắn PeerJS, gọi `js/main.js`. Không tính điểm, không nối mạng.

`css/base.css` — Nền, cỡ chữ, nút đủ lớn cho ngón tay, khoảng cách dùng chung. Chưa biết bàn bài trông thế nào.

`css/home.css` — Ô tên, nút tạo phòng, ô mã phòng, nút vào phòng.

`css/table.css` — Chỗ ngồi theo thứ tự, bộ bài giữa bàn, dòng copy mã và copy link, thông báo thắng hoặc hòa, vùng thống kê.

`css/card.css` — Vẽ một lá úp và một lá ngửa từ hạng và chất. Không quyết định lá nào được phép hiện.

`js/cards.js` — Mảng 52 lá. Hàm điểm của 3 lá (tổng chia 10 lấy dư). Hàm kết quả cả bàn: ai thắng, ai hòa, ai thua. Không đụng trang web, không đụng mạng.

`js/round.js` — Trạng thái phòng mà mọi máy được giữ: danh sách chỗ (id, tên, thứ tự), ai sẵn sàng, ai đã lật, ai bấm chơi lại, pha hiện tại, thống kê. Đổi chỗ lên hoặc xuống chỉ khi đang chờ. Không giữ mặt những lá chưa lật. Không gọi PeerJS, không ghi `sessionStorage`.

`js/visible.js` — Nhận trạng thái phòng, 3 lá của riêng mình (nếu đã có), và cờ “đã bấm xem”. Trả về đúng phần màn hình máy này được vẽ. Máy chưa bấm xem thì 3 lá của mình vẫn là lá úp. Lá người khác chỉ ngửa khi họ đã lật.

`js/deck-box.js` — Chỉ tạo trên tab chủ phòng. Trộn Fisher–Yates bằng `crypto.getRandomValues`. Nhớ lá nào của chỗ nào. Khóa AES-GCM cả bộ rồi ghi `sessionStorage`. Khóa chỉ nằm trong bộ nhớ tab. Hàm lấy 3 lá của một người, dành cho lúc họ bấm xem hoặc lúc họ lật. Không vẽ gì cả.

`js/messages.js` — Tên từng loại tin và kiểm tra tin có đủ trường hay không. Gắn số thứ tự. Không mở kết nối.

`js/net.js` — Bọc PeerJS. Tạo phòng với mã ngắn, vào phòng bằng mã, gửi tin cho một người, gửi tin cho cả phòng. Báo khi có người vào hoặc rớt. Không biết luật bài cào. STUN dùng máy chủ công cộng của Google.

`js/host.js` — Não của tab chủ phòng. Ghép `round.js`, `deck-box.js` và `net.js`. Đây là chỗ duy nhất được xào, chia, và công bố lá đã lật. Đồng hồ chia bài nằm ở đây: khoảng 0,6 giây một lá, mỗi nhịp gửi một tin công khai không kèm mặt lá. Khách bấm xem thì trả 3 lá đúng cho người đó. Khách bấm lật thì lấy mặt lá từ `deck-box.js` rồi gửi cho cả phòng. Đủ người lật thì nhờ `cards.js` tính kết quả. Đủ người chơi lại thì xào hiệp mới. Ai rớt giữa hiệp thì hủy hiệp, không cộng thống kê.

`js/guest.js` — Não của máy khách. Gửi tên lúc vào, gửi sẵn sàng, gửi “tôi xem”, gửi “tôi lật” (không kèm mặt lá), gửi chơi lại. Nhận tin của chủ phòng rồi sửa bản `round.js` trên máy mình. Không xào bài, không lưu bộ bài.

`js/view-home.js` — Đọc tên và mã phòng người dùng gõ. Báo cho `main.js` khi họ tạo phòng hoặc vào phòng. Không tự nối mạng.

`js/view-table.js` — Vẽ lại bàn mỗi khi trạng thái đổi. Trong lúc xào và chia thì không hiện nút. Chia xong hiện **Xem bài**. Sau khi có 3 lá của mình, nút đó đổi thành **Lật bài**. Hết hiệp hiện kết quả và **Chơi lại**, bộ bài úp quay lại giữa bàn. Nút lên và xuống chỉ vẽ cho chủ phòng khi đang chờ. Bấm nút thì gọi hàm được `main.js` đưa vào, không tự sửa luật.

`js/main.js` — Mở trang, đọc `?phong=` trên link. Nếu có mã trong link thì cửa vào chỉ còn ô tên. Không có mã thì hiện cả tạo phòng lẫn vào phòng. Sau khi vào bàn, tạo `host.js` hoặc `guest.js`, rồi mỗi lần trạng thái đổi thì đưa qua `visible.js` và `view-table.js`.

### Chiều phụ thuộc

`cards.js`, `messages.js` không import file nào của dự án.

`round.js` và `deck-box.js` chỉ import `cards.js`.

`visible.js` chỉ đọc dữ liệu được đưa vào, không import mạng.

`net.js` chỉ import `messages.js`.

`host.js` import `round.js`, `deck-box.js`, `cards.js`, `net.js`.

`guest.js` import `round.js`, `net.js`.

`view-home.js` và `view-table.js` không import `deck-box.js`, `host.js`, `guest.js`, `net.js`.

`main.js` là nơi duy nhất nối não chơi với phần vẽ.

### Tin giữa các máy

Chủ phòng là nơi đánh số tin. Máy nhận bỏ tin cũ hoặc tin trùng số.

- `join` — khách gửi chủ phòng: id máy, tên.
- `seats` — chủ phòng gửi cả phòng: thứ tự ngồi và tên. Gửi lại mỗi lần có người vào, ra, hoặc đổi chỗ.
- `ready` — một máy báo sẵn sàng. Chủ phòng gửi lại danh sách ai đã bấm.
- `shuffle` — bắt đầu xào. Không có mặt lá.
- `deal` — một nhịp chia: đến chỗ nào. Không có mặt lá. Các máy chỉ dựa vào tin này để chạy hoạt ảnh, không tự đếm thay chủ phòng.
- `look` — khách báo đã bấm xem. Không kèm lá.
- `your-cards` — chủ phòng trả 3 lá cho đúng máy vừa bấm xem, kể cả khi người bấm xem là chủ phòng thì `host.js` đưa lá thẳng vào màn hình, không gửi vòng ra mạng.
- `flip` — khách báo lật. Không kèm lá.
- `show` — chủ phòng gửi cả phòng 3 lá của người vừa lật.
- `result` — điểm, thắng, hòa, thua, thống kê mới.
- `replay` — một máy bấm chơi lại.
- `cancel` — có người rớt giữa hiệp. Xóa hiệp, không cộng thống kê, quay về chờ sẵn sàng.

Bấm **Xem bài** mới phát sinh `look` và `your-cards`. Trước đó máy khách không có mặt lá trong bộ nhớ.

## Xác nhận lần cuối

| # | Nội dung | Trạng thái |
|---|----------|------------|
| 1 | Luật chơi, vào phòng, thứ tự nút Xem bài → Lật bài → Chơi lại | Đã chốt |
| 2 | Kiến trúc file và trách nhiệm từng file ở mục trên | Đã code theo mục này |

## Nhật ký

### 2026-12-05 — Mở việc

Người dùng muốn bài cào bằng HTML, CSS, JavaScript và WebRTC, chơi trên web và điện thoại, đưa lên GitHub Pages. Lưu cuộc trao đổi vào file này. Chưa code khi chưa thống nhất.

### 2026-12-05 — Hướng chơi

Luật chỉ so điểm, 9 cao nhất, 0 thấp nhất. Không tiền. PeerJS. Mở bằng trình duyệt. Bộ bài lưu trên tab chủ phòng, khóa AES hai chiều, khóa chỉ trong bộ nhớ tab.

### 2026-12-05 — Thứ tự nút trên bàn

Hiệp bắt đầu khi mọi người đã đồng ý vào trận. Bộ bài hiện lên và được xào, rồi chia chậm, bài úp, lúc đó chưa có nút. Chia xong mới có **Xem bài**. Bấm xem thì nút đổi thành **Lật bài**. Mọi người lật hết thì báo kết quả, hiện **Chơi lại**, bàn trở về trạng thái đầu. Hiệp sau bắt đầu khi mọi người đã bấm chơi lại.

### 2026-12-05 — Thống nhất

Người dùng xác nhận đúng luồng trên và cho phép viết code từ lượt sau. Chưa tạo file game trong lượt này.

### 2026-12-05 — Có dùng framework không

Người dùng hỏi có nên dùng framework. Kết luận giữ nguyên: không dùng. Lý do nằm ở câu trả lời cùng lượt: phần khó là trạng thái ván và WebRTC, giao diện chỉ một bàn với vài pha, GitHub Pages chỉ cần file tĩnh. Framework thêm bước build mà không giải phần mạng hay luật chơi.

### 2026-12-05 — Tên, link phòng, đổi chỗ

Không tài khoản. Ai cũng tự đặt tên trước khi vào. Chủ phòng vào bàn ngay sau khi tạo phòng, copy mã hoặc link để gửi bạn. Bạn mở link thì chỉ cần nhập tên.

Chủ phòng đổi thứ tự ngồi bằng nút lên và xuống khi bàn đang chờ, để khớp chỗ ngồi thật. Thứ tự đó là thứ tự chia.

Tên không dùng làm khóa mã hóa. Khóa bộ bài vẫn là khóa ngẫu nhiên trong bộ nhớ tab chủ phòng.

### 2026-12-05 — Kiến trúc file

Người dùng muốn xem danh sách file và trách nhiệm từng file trước khi code. Đã ghi mục **Kiến trúc file**: HTML/CSS thuần, module JavaScript, PeerJS từ CDN, không build. Bộ bài kín chỉ ở `deck-box.js` trên tab chủ phòng. Phần vẽ không nhận bộ bài đó. Chưa viết các file này.

### 2026-12-05 — Điện thoại làm chủ phòng

Giữ tối đa 8 người. Một điện thoại làm chủ phòng cho 7 máy khác là nhận được về sức máy, vì mỗi khách chỉ một kênh dữ liệu và tin rất nhẹ. Điều kiện thực tế: màn hình máy chủ phòng để mở, nên dùng Wi-Fi. Không có TURN nên vẫn có khách không vào được dù phòng chưa đủ 8.

### 2026-12-05 — Gọi tiếng và video

Người dùng hỏi form lúc tạo phòng: không gọi, gọi tiếng, hoặc gọi video. Đánh giá: điện thoại làm chủ phòng theo hình sao không gánh nổi tiếng hoặc hình cho đủ 8 người.

Người dùng chốt bỏ qua cuộc gọi. Giữ ghi chú ở mục **Không làm cuộc gọi**. Không làm form, micro, hay camera.

### 2026-12-05 — GitHub

Repo đã gắn `origin` tại https://github.com/nguyennhatquang2507/bai-cao.git, nhánh `main`, đã có commit khởi tạo. Chủ repo tự commit và tự push. Không commit hộ.

### 2026-12-05 — Nhánh

Người dùng hỏi chỉ `main` hay thêm `dev`. Chốt hai nhánh: `main` là bản GitHub Pages để chơi, nhánh còn lại là chỗ sửa. Gộp vào `main` khi bản đó chơi được. Không tạo nhánh hộ trong lượt này.

### 2026-12-05 — Nhánh develop

Người dùng đã tạo nhánh `develop`, đang theo `origin/develop`, cùng commit khởi tạo với `main`. Việc sửa hàng ngày dùng tên `develop`, không dùng tên `dev`.

### 2026-12-05 — Code bản chơi

Đã viết HTML, CSS và JavaScript theo kiến trúc đã chốt. Chưa commit, chưa push. Đã chơi thử một hiệp hai người trên trình duyệt: tạo phòng, vào bằng link, đổi chỗ, xào, chia, xem bài riêng, lật, rồi báo đúng điểm và thắng thua.

### 2026-12-05 — Đưa develop lên main

Tag dùng được, nhưng chỉ là nhãn của commit đã lên `main`. Pages không deploy từ tag. Cách đưa bản chơi: merge `--no-ff` từ `develop` vào `main`, đẩy `main`, gắn tag `v0.1.0`, `v0.2.0`, … Bản lỗi thì `git revert` merge đó, không force push.
