/**
 * Core bài cào — cấu hình riêng game. Nối vào thư viện dùng chung (shared).
 * Clone game mới: copy file này, đổi id / title / peerPrefix; không sửa shared/.
 */
import { createRoomNet } from "./shared/index.js";

export const GAME = {
  id: "bai-cao",
  title: "BÀI CÀO",
  peerPrefix: "bai-cao-",
};

export const roomNet = createRoomNet({ peerPrefix: GAME.peerPrefix });
