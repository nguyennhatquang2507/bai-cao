---
name: bai-cao
description: >-
  Implements or changes Bài Cào game rules and table flow: nút scoring, ba cào
  (three face cards J/Q/K), private peek vs public flip, host/guest sessions,
  win/draw points (Thắng), visible model, and DOMAIN.md sync. Use when editing
  cards.js, round.js, host.js, guest.js, visible.js, view-table.js,
  deal/look/peek/flip/result, or win/draw/loss display. Not for shell/user
  profile/home entry — use skill vo-game-shell.
---

# Bài Cào — luật và luồng bàn

## Khi nào dùng

- Đổi luật thắng (nút, ba cào), nhãn **Ba cào** / **Bù** / `N nút`
- Sửa điểm **Thắng** (thắng/hòa +1), chỗ hiện điểm trên ô / popup chi tiết
- Sửa **Xem bài** (peek riêng) vs **Khui bài** (công bố cả phòng)
- Sửa chia bài, sẵn sàng, kết quả, lịch sử, ô bàn
- Sửa `assets/js/cards.js`, `round.js`, `host.js`, `guest.js`, `visible.js`, `view-table.js`

Vỏ nút/header/footer, `user.js`, form trang chủ → skill `vo-game-shell`. Đọc `DOMAIN.md` trước mọi thay đổi người chơi thấy.

## Nguyên tắc

1. Cập nhật `DOMAIN.md` cùng lượt nếu đổi luật hoặc UI bàn.
2. Không unit test, không tự commit/push. Việc chưa rõ thì hỏi lại.
3. **Xem bài ≠ Khui bài.** Xem chỉ hàng lớn máy mình; bàn chung vẫn úp cho đến Khui bài.

## Luật đang chạy (tóm tắt)

- Nút = tổng `value` 3 lá mod 10. 9 cao, 0 = **Bù**.
- **Ba cào**: cả 3 lá rank ∈ {J, Q, K}, tổ hợp bất kỳ. Thắng không so nút. Nhiều người ba cào → họ hòa, còn lại thua. Không ai ba cào mới so nút.
- **Thắng** (điểm trong `stats.wins`): hiệp `win` hoặc `draw` đều +1 (`finishHand` trong `round.js`). Người thua không cộng.
- Ô bàn chỉ hiện tên (không ghi **Thắng: N**). Popup chi tiết ô hiện **Thắng: N**; nếu là chủ phòng thì có vương miện cạnh tên như trên ô.
- Vẫn chờ mọi người khui xong rồi mới xử kết quả.
- Không sáp, không liêng. Chất không phân thắng thua.

## Module chính

| File | Việc |
|------|------|
| `assets/js/cards.js` | `scoreHand`, `isBaCao`, `handLabel`, `judgeHands` |
| `assets/js/round.js` | phòng, chia, flip, `finishHand` (+ điểm thắng/hòa) + lịch sử (players theo chỗ, snapshot `deck`)/`result.baCao`; khóa replay `REPLAY_GUARD_MS` sau `resultAt` |
| `assets/js/deck-box.js` | xào kín; trả `deck` snapshot cho audit lịch sử |
| `assets/js/host.js` | chủ phòng, deck box, `look` / `peek` / `flip`, gọi `judgeHands`; tốc độ chia theo số người (`dealMsForCount`); tên join qua `cleanName` từ `user.js` |
| `assets/js/guest.js` | khách; `peeked` + `pendingPeek`; nhận `your-cards` |
| `assets/js/visible.js` | model bàn: `peeked`, `canPeek`, `label`, `wins`, action look→flip |
| `assets/js/view-table.js` | hàng lớn bấm từng lá, hiệu ứng peek, ô bàn, popup chi tiết / kết quả / lịch sử |
| `assets/css/table.css` | ô bàn, bộ bài giữa (`is-shuffling`: flash nhẹ + lắc một nhịp ~0,8s; `SHUFFLE_MS` host khớp rồi mới chia) |

## Xem bài (private)

- State local: `myCards`, `peeked = [bool, bool, bool]` (host + guest).
- `peek(i)`: lấy bài nếu chưa có, mở đúng lá `i`.
- `look()`: mở cả 3. Đủ 3 → action **Khui bài** (nút Xem bài không còn).
- `toVisible`: hàng lớn `up` theo `peeked`; `canPeek` khi chưa đủ 3 và không `lookPending`.
- View: lá úp lớn `is-peekable` → `onPeek(index)`; vừa mở thêm `is-peeking` (CSS flip).
- Khách: lần đầu peek/look mới `send({ type: "look" })`; lần sau chỉ cập nhật `peeked`.

## Khui bài và kết quả

- `flip` chỉ báo lật; mặt lá do host công bố trong `revealed`.
- Khi `allFlipped`: `judgeHands(hands)` rồi `finishHand`.
- `finishHand`: `wins += 1` nếu `outcome === "win" || outcome === "draw"`.
- UI kết quả / ô / lịch sử dùng `handLabel` (hoặc `seat.label`), không hard-code chỉ số nút.
- Không popup người chiến thắng. Ô thắng/hòa dùng `is-win` + `is-win-glow` (flash neon 2 lần chậm rồi giữ sáng, lần đầu mỗi hiệp).

## Kiểm tra nhanh sau khi sửa luật

- JQK / JJK / KKK… → **Ba cào**, thắng (hoặc hòa nếu nhiều người ba cào)
- Không ba cào → so nút như cũ; 0 hiện **Bù**
- Hai người hòa nút (hoặc cùng ba cào) → mỗi người **Thắng** +1 trong popup chi tiết
- Ô bàn không còn dòng **Thắng: N**; bấm ô vẫn thấy điểm
- Bấm từng lá lớn chỉ mình thấy; Khui bài mới ngửa trên bàn chung
- `DOMAIN.md` khớp hành vi mới
