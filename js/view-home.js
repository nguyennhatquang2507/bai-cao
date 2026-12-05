function field(labelText, input) {
  const label = document.createElement("label");
  label.textContent = labelText;
  label.append(input);
  return label;
}

export function showHome(root, { error, busy, name, code, requireName, nameButton, onName, onRemember, onCreate, onJoin }) {
  root.replaceChildren();
  const screen = document.createElement("section");
  screen.className = "home";

  const title = document.createElement("h1");
  title.textContent = "Bài cào";
  const lede = document.createElement("p");
  lede.className = "lede";
  lede.textContent = "Bộ bài 3 lá trên trình duyệt. Không tiền, không tài khoản. Tối đa 8 người.";
  screen.append(title, lede);

  const nameInput = document.createElement("input");
  nameInput.value = name || "";
  nameInput.maxLength = 16;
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
    asked.maxLength = 16;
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
      save.disabled = asked.value.trim() === "";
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
    if (error && !code) {
      const note = document.createElement("p");
      note.className = "home-error";
      note.textContent = error;
      namePanel.append(note);
    }
    const actions = document.createElement("div");
    actions.className = "home-actions";
    const create = document.createElement("button");
    create.type = "submit";
    create.textContent = busy && !code ? "Đang tạo phòng..." : "Tạo phòng";
    const have = document.createElement("button");
    have.type = "button";
    have.textContent = "Đã có phòng";
    actions.append(create, have);
    namePanel.append(actions);

    const popup = document.createElement("div");
    popup.className = "overlay";
    popup.hidden = true;
    const popupForm = document.createElement("form");
    popupForm.className = "sheet";
    const codeInput = document.createElement("input");
    codeInput.value = code || "";
    codeInput.maxLength = 5;
    codeInput.autocapitalize = "none";
    codeInput.autocomplete = "off";
    codeInput.placeholder = "Mã 5 ký tự";
    const join = document.createElement("button");
    join.type = "submit";
    join.textContent = "Vào phòng";
    popupForm.append(field("Mã phòng", codeInput), join);
    if (error && code) {
      const note = document.createElement("p");
      note.className = "home-error";
      note.textContent = error;
      popupForm.append(note);
    }
    popup.append(popupForm);
    screen.append(popup);

    const syncName = () => {
      const missing = nameInput.value.trim() === "";
      create.disabled = busy || missing;
      have.disabled = busy || missing;
    };
    const syncCode = () => {
      join.disabled = busy || codeInput.value.trim() === "";
    };
    nameInput.addEventListener("input", syncName);
    codeInput.addEventListener("input", syncCode);
    syncName();
    syncCode();
    namePanel.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!create.disabled) onCreate(nameInput.value);
    });
    have.addEventListener("click", () => {
      popup.hidden = false;
      codeInput.focus();
    });
    popup.addEventListener("click", () => {
      popup.hidden = true;
    });
    popupForm.addEventListener("click", (event) => event.stopPropagation());
    popupForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!join.disabled) onJoin(nameInput.value, codeInput.value);
    });
    if (busy && code) {
      const wait = document.createElement("p");
      wait.className = "hint";
      wait.textContent = "Đang vào...";
      namePanel.append(wait);
    }
    if (error && code) popup.hidden = false;
  }

  screen.append(namePanel);
  const foot = document.createElement("p");
  foot.className = "hint";
  foot.textContent = "Chủ phòng giữ màn hình mở. Bạn bè mở địa chỉ phòng hoặc nhập mã.";
  screen.append(foot);
  root.append(screen);
  nameInput.addEventListener("input", () => onRemember?.(nameInput.value));
  if (requireName) {
    screen.querySelector(".overlay input")?.focus();
  } else if (error && code) {
    screen.querySelector(".sheet input")?.focus();
  } else {
    nameInput.focus();
  }
}
