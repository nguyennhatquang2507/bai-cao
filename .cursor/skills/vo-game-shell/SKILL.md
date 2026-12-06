---
name: vo-game-shell
description: >-
  Builds or adjusts the shared vanilla HTML/CSS/JS game shell for this project:
  header/footer, neon buttons via styleButton, room-code cluster, keyboard-safe
  popups, shared game-user profile (user.js — MUST copy when cloning a new game),
  home entry form, and copying the shell into a new game repo. Use when changing
  shell UI, buttons, overlays, user.js, view-home.js entry flow, PeerJS room-id
  prefix in net.js, play.sh, cloning/scaffolding a new WebRTC game on GitHub
  Pages. Not for bài cào scoring, ba cào, or peek/flip — use skill bai-cao.
---

# Vỏ game shell

## Khi nào dùng

- Sửa header, footer, nút neon, nút mã phòng, popup, thoát phòng
- Sửa hồ sơ user chung (`js/user.js`) hoặc form vào phòng trên trang chủ (`view-home.js`)
- Thêm nút/màn hình theo đúng vỏ hiện tại
- Copy / clone vỏ sang game mới cùng kiểu WebRTC + GitHub Pages

Không dùng skill này để đổi luật bài, xem từng lá, lật bài công khai, hay ba cào — đọc skill `bai-cao` và `DOMAIN.md`.

## Nguyên tắc

1. Đọc `DOMAIN.md` trước. Sửa xong mà đổi thứ người chơi thấy thì cập nhật `DOMAIN.md` cùng lượt.
2. Không React, không build, không unit test, không tự commit/push.
3. Việc chưa rõ thì hỏi lại.

## Clone game mới — checklist bắt buộc

Khi user bảo clone / tạo game mới từ bài cào (hoặc copy vỏ):

1. **Header + footer dùng chung** — copy nguyên `.shell-header` và `.shell-footer`. Game mới **chỉ khác body** (`#app`: trang chủ, bàn, luật). Đổi chữ tiêu đề header; footer © giữ nguyên. Game bài giữ ♠ ♥ ♦ ♣; game khác có thể bỏ chất.
2. **Luôn copy `js/user.js` nguyên file** — hồ sơ người chơi dùng chung mọi game.
3. Giữ nguyên `localStorage` key **`game-user`** và field `id` / `name` (sau này có thể thêm field, không đổi key).
4. Copy thêm: `css/shell.css`, `js/shell.js`, khối `.shell` trong HTML, và các file vỏ liên quan (`net.js` đổi `PEER_PREFIX` theo game mới, …).
5. Game mới gọi `userId` / `userName` / `setUserName` từ `user.js`, không tự ghi localStorage hồ sơ riêng.
6. Không viết lại module user “cho gọn” — mục tiêu là cùng origin thì cùng một hồ sơ.

## File vỏ

| File | Việc |
|------|------|
| `css/shell.css` | Font, palette `:root` (`--tone-white/green/red/yellow` mỗi tone một mã), nút, header/footer, overlay bàn phím |
| `js/shell.js` | `styleButton`, `chevronIcon`, `createRoomCluster`, `setupShellNav`, `bindKeyboardSafeOverlays` |
| `js/user.js` | **Bắt buộc khi clone.** Hồ sơ chung key `game-user` (`id`, `name`, …) |
| `js/net.js` | PeerJS + `ROOM_CODE_PATTERN` / `isRoomCode` / `normalizeRoomCode` / `peerIdForRoom` |
| `js/messages.js` | `parseWire`, `isFresh`, `describeNetError` |
| `js/view-home.js` | Form trang chủ + hướng dẫn **Cách chơi** / **Luật** |
| `css/home.css` | Layout form và `home-guide` |
| `index.html` / `404.html` | Khối `.shell`: **header + footer dùng chung**, `#app` là body riêng từng game |

Copy vỏ: header/footer giữ khung chung; chỉ thay nội dung `#app` và chữ tiêu đề. Footer không đổi. Chất bài hai bên tiêu đề chỉ khi game là bài.

## User (`js/user.js`)

- Module hồ sơ dùng chung — copy nguyên khi scaffold game mới.
- Object JSON key `game-user`: `id` (máy bền), `name`, sau này thêm field qua `updateUser`.
- `userId()` đọc/tạo `id`; tin `join` gửi `device: userId()`. `newPlayerId()` chỉ cho chỗ ngồi mỗi lần vào phòng.
- Validate thuộc về user module: không nhét `cleanName` / `cleanId` vào `round.js`.
- Tên: 1–`NAME_MAX_LENGTH` ký tự; ô input `maxLength = NAME_MAX_LENGTH`.
- Game / `main.js` gọi API user, không `setItem` hồ sơ riêng.

## Trang chủ

- Không popup bắt tên trên `/`.
- Form: ô tên → **Tạo phòng** | **Đã có phòng**.
- Bấm **Đã có phòng**: hiện ô **Mã phòng** dưới tên, nút đổi **Vào phòng** (không overlay mã).
- **Tạo phòng** cần tên hợp lệ; **Vào phòng** cần tên + mã 5 ký tự hợp lệ.
- Mở `/{mã}` chưa có tên: vẫn popup nhập tên, nút **Vào phòng**.
- Dưới form: **Cách chơi** (mời bạn bè bằng link / copy mã → vào phòng → sẵn sàng → chia → xem → lật → thắng/hòa) và **Luật** ngắn.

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

## Peer id theo game

- URL và UI chỉ hiện mã phòng 5 ký tự.
- PeerJS peer id = `{prefix}{mã}`. Bài cào dùng `bai-cao-` → `bai-cao-abcde` (`peerIdForRoom` trong `js/net.js`).
- Game mới copy vỏ phải đổi `PEER_PREFIX` cho riêng game đó, kẻo trùng phòng trên cùng broker `0.peerjs.com`.

## Popup và bàn phím

Popup có input nằm cao hơn giữa màn. `bindKeyboardSafeOverlays()` neo overlay theo `visualViewport` khi bàn phím mở. Gọi một lần lúc boot trong `main.js`. Confirm thoát phòng dùng `.shell-confirm` (cùng cơ chế bàn phím).

## Chơi thử

```bash
./play.sh
```

Ctrl+C phải tắt server và nhả cổng 8765.

## Kiểm tra nhanh

- Trang chủ `/`: không popup tên; nút nhà trắng, bấm không chuyển trang
- **Đã có phòng** → ô mã dưới tên, nút **Vào phòng**; disable đúng khi thiếu tên/mã
- `/{mã}`: nút back trắng, confirm thoát phòng; chưa tên thì popup **Vào phòng**
- Header: tên game vàng; nếu bài thì có ♠ ♥ ♦ ♣
- Nút mã không nhảy kích thước khi hiện **Đã copy**
- Điện thoại: popup nhập tên (link phòng) không bị bàn phím che
- Tên không gõ quá `NAME_MAX_LENGTH`; lưu dưới `game-user`
