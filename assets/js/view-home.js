import { createEntry } from "./shared/index.js";

function fillList(list, lines) {
  for (const line of lines) {
    const item = document.createElement("li");
    item.textContent = line;
    list.append(item);
  }
}

export function showHome(root, options) {
  const screen = createEntry(options);

  const guide = document.createElement("section");
  guide.className = "home-guide";
  const howTitle = document.createElement("h2");
  howTitle.textContent = "Cách chơi";
  const how = document.createElement("ol");
  fillList(how, [
    "Tạo phòng rồi gửi link địa chỉ phòng, hoặc bấm mã phòng để copy rồi gửi bạn bè.",
    "Bạn bè mở link hoặc tick Đã có phòng, nhập mã, rồi Vào phòng.",
    "Khách bấm Sẵn sàng tại chỗ ngồi. Khi tất cả đã sẵn sàng, chủ phòng bấm Chia bài ở giữa bàn.",
    "Mỗi người 3 lá úp. Sau khi chia, nặn bài riêng trên máy mình.",
    "Khui bài thì cả phòng thấy. Ai cao nhất thắng; hòa thì mỗi người hòa +1.",
  ]);
  const ruleTitle = document.createElement("h2");
  ruleTitle.textContent = "Luật";
  const rules = document.createElement("ul");
  fillList(rules, [
    "Nút = tổng 3 lá chia 10 lấy dư. 9 cao nhất, 0 là Bù.",
    "A = 1; 2–9 đúng số; 10/J/Q/K = 0.",
    "Ba cào (3 lá J/Q/K bất kỳ) thắng ngay, không so nút.",
    "2–8 người. Chủ phòng giữ tab mở.",
  ]);
  guide.append(howTitle, how, ruleTitle, rules);
  screen.append(guide);

  root.replaceChildren(screen);
}
