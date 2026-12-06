---
name: bai-cao
description: >-
  Implements or changes Bài Cào game rules and table flow: nút scoring, ba cào
  (three face cards J/Q/K), private peek vs public flip, host/guest sessions,
  visible model, and DOMAIN.md sync. Use when editing cards.js, round.js,
  host.js, guest.js, visible.js, view-table.js, deal/look/peek/flip/result, or
  win/draw/loss display.
---

# Bài Cào — luật và luồng bàn

## Khi nào dùng

- Đổi luật thắng (nút, ba cào), nhãn **Ba cào** / **Bù** / `N nút`
- Sửa **Xem bài** (peek riêng) vs **Lật bài** (công bố cả phòng)
- Sửa chia bài, sẵn sàng, kết quả, lịch sử, ô bàn
- Sửa `js/cards.js`, `round.js`, `host.js`, `guest.js`, `visible.js`, `view-table.js`

Vỏ nút/header/footer → skill `vo-game-shell`. Đọc `DOMAIN.md` trước mọi thay đổi người chơi thấy.

## Nguyên tắc

1. Cập nhật `DOMAIN.md` cùng lượt nếu đổi luật hoặc UI bàn.
2. Không unit test, không tự commit/push. Việc chưa rõ thì hỏi lại.
3. **Xem bài ≠ Lật bài.** Xem chỉ hàng lớn máy mình; bàn chung vẫn úp cho đến Lật bài.

## Luật đang chạy (tóm tắt)

- Nút = tổng `value` 3 lá mod 10. 9 cao, 0 = **Bù**.
- **Ba cào**: cả 3 lá rank ∈ {J, Q, K}, tổ hợp bất kỳ. Thắng không so nút. Nhiều người ba cào → họ hòa, còn lại thua. Không ai ba cào mới so nút.
- Vẫn chờ mọi người lật xong rồi mới xử kết quả.
- Không sáp, không liêng. Chất không phân thắng thua.

## Module chính

| File | Việc |
|------|------|
| `js/cards.js` | `scoreHand`, `isBaCao`, `handLabel`, `judgeHands` |
| `js/round.js` | phòng, chia, flip, `finishHand` + lịch sử/`result.baCao` |
| `js/host.js` | chủ phòng, deck box, `look` / `peek` / `flip`, gọi `judgeHands` |
| `js/guest.js` | khách; `peeked` + `pendingPeek`; nhận `your-cards` |
| `js/visible.js` | model bàn: `peeked`, `canPeek`, `label`, action look→flip |
| `js/view-table.js` | hàng lớn bấm từng lá, hiệu ứng peek, hiện `label` |

## Xem bài (private)

- State local: `myCards`, `peeked = [bool, bool, bool]` (host + guest).
- `peek(i)`: lấy bài nếu chưa có, mở đúng lá `i`.
- `look()`: mở cả 3. Đủ 3 → action **Lật bài** (nút Xem bài không còn).
- `toVisible`: hàng lớn `up` theo `peeked`; `canPeek` khi chưa đủ 3 và không `lookPending`.
- View: lá úp lớn `is-peekable` → `onPeek(index)`; vừa mở thêm `is-peeking` (CSS flip).
- Khách: lần đầu peek/look mới `send({ type: "look" })`; lần sau chỉ cập nhật `peeked`.

## Lật bài và kết quả

- `flip` chỉ báo lật; mặt lá do host công bố trong `revealed`.
- Khi `allFlipped`: `judgeHands(hands)` rồi `finishHand`.
- UI kết quả / ô / lịch sử / popup dùng `handLabel` (hoặc `seat.label` / `popup.label`), không hard-code chỉ số nút.

## Kiểm tra nhanh sau khi sửa luật

- JQK / JJK / KKK… → **Ba cào**, thắng (hoặc hòa nếu nhiều người ba cào)
- Không ba cào → so nút như cũ; 0 hiện **Bù**
- Bấm từng lá lớn chỉ mình thấy; Lật bài mới ngửa trên bàn chung
- `DOMAIN.md` khớp hành vi mới
