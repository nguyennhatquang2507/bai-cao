import { isRoomCode } from "./net.js";
import { isValidName, NAME_MAX_LENGTH } from "./user.js";

function field(labelText, input) {
  const label = document.createElement("label");
  label.textContent = labelText;
  label.append(input);
  return label;
}

function fillList(list, lines) {
  for (const line of lines) {
    const item = document.createElement("li");
    item.textContent = line;
    list.append(item);
  }
}

export function showHome(root, { error, busy, name, code, requireName, nameButton, onName, onRemember, onCreate, onJoin }) {
  root.replaceChildren();
  const screen = document.createElement("section");
  screen.className = "home";

  const nameInput = document.createElement("input");
  nameInput.value = name || "";
  nameInput.maxLength = NAME_MAX_LENGTH;
  nameInput.autocomplete = "nickname";
  nameInput.placeholder = "Tên của bạn";

  const namePanel = document.createElement("form");
  namePanel.className = "panel";
  namePanel.append(field("Tên", nameInput));

  if (requireName) {
    const popup = document.createElement("div");
    popup.className = "overlay";
    const popupForm = document.createElement("form");
    popupForm.className = "sheet";
    const asked = document.createElement("input");
    asked.value = name || "";
    asked.maxLength = NAME_MAX_LENGTH;
    asked.autocomplete = "nickname";
    asked.placeholder = "Tên của bạn";
    const save = document.createElement("button");
    save.type = "submit";
    save.textContent = nameButton || "Xong";
    popupForm.append(field("Tên", asked), save);
    if (error) {
      const note = document.createElement("p");
      note.className = "home-error";
      note.textContent = error;
      popupForm.append(note);
    }
    const syncAsked = () => {
      save.disabled = !isValidName(asked.value);
    };
    asked.addEventListener("input", syncAsked);
    syncAsked();
    popupForm.addEventListener("click", (event) => event.stopPropagation());
    popupForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!save.disabled) onName(asked.value);
    });
    popup.append(popupForm);
    screen.append(popup);
    namePanel.inert = true;
  }

  if (!requireName) {
    let joining = Boolean(code);

    const codeInput = document.createElement("input");
    codeInput.value = code || "";
    codeInput.maxLength = 5;
    codeInput.autocapitalize = "none";
    codeInput.autocomplete = "off";
    codeInput.placeholder = "Mã 5 ký tự";
    const codeField = field("Mã phòng", codeInput);
    codeField.hidden = !joining;
    namePanel.append(codeField);

    if (error) {
      const note = document.createElement("p");
      note.className = "home-error";
      note.textContent = error;
      namePanel.append(note);
    }

    const actions = document.createElement("div");
    actions.className = "home-actions";
    const create = document.createElement("button");
    create.type = "button";
    create.textContent = busy && !code ? "Đang tạo phòng..." : "Tạo phòng";
    const join = document.createElement("button");
    join.type = "button";
    join.textContent = joining ? "Vào phòng" : "Đã có phòng";
    actions.append(create, join);
    namePanel.append(actions);

    const sync = () => {
      const okName = isValidName(nameInput.value);
      create.disabled = busy || !okName;
      if (joining) {
        join.disabled = busy || !okName || !isRoomCode(codeInput.value);
      } else {
        join.disabled = busy;
      }
    };

    const enterJoinMode = () => {
      joining = true;
      codeField.hidden = false;
      join.textContent = "Vào phòng";
      sync();
      codeInput.focus();
    };

    nameInput.addEventListener("input", sync);
    codeInput.addEventListener("input", sync);
    sync();

    create.addEventListener("click", () => {
      if (!create.disabled) onCreate(nameInput.value);
    });
    join.addEventListener("click", () => {
      if (!joining) {
        enterJoinMode();
        return;
      }
      if (!join.disabled) onJoin(nameInput.value, codeInput.value);
    });
    namePanel.addEventListener("submit", (event) => {
      event.preventDefault();
      if (joining) {
        if (!join.disabled) onJoin(nameInput.value, codeInput.value);
        return;
      }
      if (!create.disabled) onCreate(nameInput.value);
    });

    if (busy && code) {
      const wait = document.createElement("p");
      wait.className = "hint";
      wait.textContent = "Đang vào...";
      namePanel.append(wait);
    }
  }

  screen.append(namePanel);

  const guide = document.createElement("section");
  guide.className = "home-guide";
  const howTitle = document.createElement("h2");
  howTitle.textContent = "Cách chơi";
  const how = document.createElement("ol");
  fillList(how, [
    "Tạo phòng rồi gửi link địa chỉ phòng, hoặc bấm mã phòng để copy rồi gửi bạn bè.",
    "Bạn bè mở link hoặc chọn Đã có phòng, nhập mã, rồi Vào phòng.",
    "Mọi người bấm Sẵn sàng. Chủ phòng bấm Chia bài.",
    "Mỗi người 3 lá úp. Xem bài chỉ mở trên máy mình.",
    "Lật bài thì cả phòng thấy. Ai cao nhất thắng; hòa thì mỗi người hòa +1.",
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

  root.append(screen);
  nameInput.addEventListener("input", () => onRemember?.(nameInput.value));
  if (requireName) {
    screen.querySelector(".overlay input")?.focus();
  } else if (code) {
    screen.querySelector('input[placeholder="Mã 5 ký tự"]')?.focus();
  } else {
    nameInput.focus();
  }
}
