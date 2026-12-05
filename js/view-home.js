function field(labelText, input) {
  const label = document.createElement("label");
  label.textContent = labelText;
  label.append(input);
  return label;
}

export function showHome(root, { presetCode, error, busy, name, code, onCreate, onJoin }) {
  root.replaceChildren();
  const screen = document.createElement("section");
  screen.className = "home";

  const title = document.createElement("h1");
  title.textContent = "Bài cào";
  const lede = document.createElement("p");
  lede.className = "lede";
  lede.textContent = "Bộ bài 3 lá trên trình duyệt. Không tiền, không tài khoản. Tối đa 8 người.";
  screen.append(title, lede);

  if (error) {
    const note = document.createElement("p");
    note.className = "home-error";
    note.textContent = error;
    screen.append(note);
  }

  const nameInput = document.createElement("input");
  nameInput.value = name || "";
  nameInput.maxLength = 16;
  nameInput.autocomplete = "nickname";
  nameInput.required = true;
  nameInput.placeholder = "Tên của bạn";

  const namePanel = document.createElement("form");
  namePanel.className = "panel";
  const nameTitle = document.createElement("h2");
  nameTitle.textContent = "Tên trên bàn";
  namePanel.append(nameTitle, field("Tên", nameInput));
  screen.append(namePanel);

  if (!presetCode) {
    const create = document.createElement("button");
    create.type = "submit";
    create.textContent = busy ? "Đang tạo phòng..." : "Tạo phòng";
    create.disabled = busy;
    namePanel.append(create);
    namePanel.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!busy) onCreate(nameInput.value);
    });

    const joinPanel = document.createElement("form");
    joinPanel.className = "panel";
    const joinTitle = document.createElement("h2");
    joinTitle.textContent = "Vào phòng có sẵn";
    const codeInput = document.createElement("input");
    codeInput.value = code || "";
    codeInput.maxLength = 5;
    codeInput.autocapitalize = "none";
    codeInput.autocomplete = "off";
    codeInput.placeholder = "Mã 5 ký tự";
    const join = document.createElement("button");
    join.type = "submit";
    join.textContent = busy ? "Đang vào..." : "Vào phòng";
    join.disabled = busy;
    joinPanel.append(joinTitle, field("Mã phòng", codeInput), join);
    joinPanel.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!busy) onJoin(nameInput.value, codeInput.value);
    });
    screen.append(joinPanel);
  } else {
    const join = document.createElement("button");
    join.type = "submit";
    join.textContent = busy ? "Đang vào..." : "Vào phòng";
    join.disabled = busy;
    const hint = document.createElement("p");
    hint.className = "hint";
    hint.textContent = `Phòng ${presetCode}`;
    namePanel.append(hint, join);
    namePanel.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!busy) onJoin(nameInput.value, presetCode);
    });
  }

  const foot = document.createElement("p");
  foot.className = "hint";
  foot.textContent = "Chủ phòng giữ màn hình mở. Bạn bè mở link hoặc nhập mã, rồi đặt tên.";
  screen.append(foot);
  root.append(screen);
  nameInput.focus();
}
