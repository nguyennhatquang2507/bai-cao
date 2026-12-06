---
name: vo-game-shell
description: >-
  Builds or adjusts the shared vanilla HTML/CSS/JS game shell for this project:
  header/footer, neon buttons via styleButton, room-code cluster, keyboard-safe
  popups, and copying the shell into a new game repo. Use when changing shell UI,
  buttons, overlays, play.sh, or starting a similar WebRTC game on GitHub Pages.
  Not for bài cào scoring, ba cào, or peek/flip hand logic — use skill bai-cao.
---

# Vỏ game shell

## Khi nào dùng

- Sửa header, footer, nút neon, nút mã phòng, popup, thoát phòng
- Thêm nút/màn hình theo đúng vỏ hiện tại
- Copy vỏ sang game mới cùng kiểu WebRTC + GitHub Pages

Không dùng skill này để đổi luật bài, xem từng lá, lật bài công khai, hay ba cào — đọc skill `bai-cao` và `DOMAIN.md`.

## Nguyên tắc

1. Đọc `DOMAIN.md` trước. Sửa xong mà đổi thứ người chơi thấy thì cập nhật `DOMAIN.md` cùng lượt.
2. Không React, không build, không unit test, không tự commit/push.
3. Việc chưa rõ thì hỏi lại.

## File vỏ

| File | Việc |
|------|------|
| `css/shell.css` | Font, màu tone, nút, header/footer, overlay bàn phím |
| `js/shell.js` | `styleButton`, `chevronIcon`, `createRoomCluster`, `setupShellNav`, `bindKeyboardSafeOverlays` |
| `index.html` / `404.html` | Khối `.shell` + nút `.shell-nav` + tiêu đề/chất bài |

Game sau copy ba phần trên, đổi chữ header thành tên game mới. Footer giữ nguyên. Chất bài hai bên tiêu đề chỉ cần khi game là bài.

## Nút

```js
import { styleButton, chevronIcon } from "./shell.js";

styleButton(button, { tone: "green", shape: "wide" });
// tone: white | green | red | yellow
// shape: square | wide

button.innerHTML = chevronIcon("left"); // left | right | up | down
```

- Header nhà/back: `square` + `white` qua `setupShellNav`
- Mã phòng: `createRoomCluster(code)` → `wide` + `yellow`, chiều ngang cố định, nhãn **Mã phòng:**
- Đổi chỗ trên ô: `square` + `green`, sát đáy ô, được đè nội dung
- Đuổi người: `square` + `red`, góc trên-phải ô, được đè nội dung

## Popup và bàn phím

Popup có input nằm cao hơn giữa màn. `bindKeyboardSafeOverlays()` neo overlay theo `visualViewport` khi bàn phím mở. Gọi một lần lúc boot trong `main.js`. Confirm thoát phòng dùng `.shell-confirm` (cùng cơ chế bàn phím).

## Chơi thử

```bash
./play.sh
```

Ctrl+C phải tắt server và nhả cổng 8765.

## Kiểm tra nhanh

- Trang chủ `/`: nút nhà trắng, bấm không chuyển trang
- `/{mã}`: nút back trắng, confirm thoát phòng
- Header: tên game vàng; nếu bài thì có ♠ ♥ ♦ ♣
- Nút mã không nhảy kích thước khi hiện **Đã copy**
- Điện thoại: popup nhập tên/mã không bị bàn phím che
