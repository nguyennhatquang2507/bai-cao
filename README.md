# Bài Cào

Ba lá, một bàn, tám chỗ. Ngồi cafe, mở điện thoại, chơi với bạn. Không tiền, không tài khoản, không cần cài app.

Chơi ngay: [nguyennhatquang2507.github.io/bai-cao](https://nguyennhatquang2507.github.io/bai-cao/)

## Vào bàn

1. Gõ tên. Lần sau trình duyệt nhớ giúp, khỏi gõ lại.
2. **Tạo phòng** nếu bạn là người giữ bàn. Tick **Đã có phòng** rồi nhập mã để **Vào phòng**.
3. Người tạo phòng gửi mã, hoặc gửi luôn địa chỉ phòng. Bạn bè mở link là vào.

Mã phòng nằm trên bàn. Bấm vào mã để chép. Chủ phòng nên để màn hình mở và nên dùng Wi-Fi. Tắt tab của chủ phòng là phòng mất.

Một phòng có từ 2 đến 8 người. Trùng tên vẫn vào được.

## Một hiệp

1. Mọi người bấm **Sẵn sàng**, kể cả chủ phòng. Ô của ai bấm thì hiện chữ **Sẵn sàng**.
2. Khi mọi người đã sẵn sàng, kể cả chủ phòng, nút **Chia bài** của chủ phòng bấm được. Bấm là xào và chia.
3. Mỗi người 3 lá, chia chậm (ít người chậm hơn, đông thì nhanh hơn), tất cả úp.
4. **Xem bài** chỉ mở mặt lá trên máy của bạn. Bàn chung vẫn úp.
5. **Khui bài** thì 3 lá ngửa cho cả phòng.
6. Người cuối khui xong, bàn tính nút. Ai cao nhất thì thắng. Cùng nút cao nhất thì hòa.
7. Bấm **Sẵn sàng** để giấu bài hiệp vừa rồi và chơi tiếp. Chủ phòng bấm **Chia bài** khi mọi người đã sẵn sàng, kể cả chủ phòng.

Ai rớt mạng giữa hiệp thì hiệp đó hủy, không tính.

## Luật

Mỗi người 3 lá. Chỉ so **nút**. Không sáp, không ba tây, không liêng. Chất không phân thắng thua.

Nút là tổng 3 lá, chia 10, lấy phần dư. **9** cao nhất. **0** thấp nhất, và khi hiện ra thì viết là **Bù**.

| Lá | Giá trị |
| --- | --- |
| A | 1 |
| 2 đến 9 | đúng số trên lá |
| 10, J, Q, K | 0 |

Ví dụ: A, 8 và K là 1 + 8 + 0 = 9 nút. 10, J và 5 là 0 + 0 + 5 = 5 nút. K, Q và 10 là **Bù**.

Một người nút cao nhất thì thắng. Từ hai người cùng nút cao nhất thì những người đó hòa. Cả bàn cùng nút thì cả bàn hòa.

Bấm vào ô người chơi để xem **Thắng: N** (mỗi hiệp thắng hoặc hòa +1 trong phòng này). Đóng phòng thì số này mất.

## Bàn

Tám chỗ quanh bộ bài, đánh số theo chiều kim đồng hồ. Người mới ngồi chỗ trống có số nhỏ nhất. Chia từ chỗ 1 đến chỗ 8, bỏ chỗ trống.

```
1  2  3
8     4
7  6  5
```

Ba lá của bạn còn hiện lớn giữa bàn và nút bấm, cho dễ nhìn. Bấm vào một chỗ để xem tên, số hiệp thắng, và những lá người đó đã khui.

**Lịch sử** để hiệp gần nhất ở trên. Bấm một dòng thì hiện từng người theo chỗ ngồi, số nút và 3 lá. Nút bộ bài góc phải để xem thứ tự bài đã xào. Bấm ra ngoài để đóng.

## Chơi thử trên máy

Trong thư mục dự án:

```bash
./play.sh
```

Rồi mở http://127.0.0.1:8765/

Script in thêm địa chỉ cho điện thoại cùng Wi-Fi. Hai tab trên cùng một máy chơi được với nhau. Tắt bằng Ctrl+C.

Không mở thẳng file `index.html`. Trình duyệt sẽ chặn trò chơi. Máy vẫn cần mạng để tạo phòng.


### Sửa giao diện trang chủ

Để sửa `assets/css/home.scss`, cài công cụ một lần rồi build CSS:

```bash
npm install
npm run build:css
```

Trong lúc chỉnh sửa, chạy `npm run watch:css` để tự biên dịch khi SCSS thay đổi; dừng watcher bằng Ctrl+C. Trình duyệt và GitHub Pages dùng trực tiếp `assets/css/home.css` đã biên dịch. Các file CSS còn lại được sửa trực tiếp.
