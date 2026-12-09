const shapes = {
  back: '<path d="m15 5-7 7 7 7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  history: '<path d="M3 12a9 9 0 1 1 2.6 6.4M3 5v7h7m2-5v5l3 2"/>',
  swap: '<path d="M4 8h15m-4-4 4 4-4 4m5 4H5m4-4-4 4 4 4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 4H6a2 2 0 0 0-2 2v10"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  deal: '<rect x="7" y="7" width="12" height="14" rx="2"/><path d="M15 3H6a2 2 0 0 0-2 2v11m7-2h4m-2-2v4"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  "eye-off": '<path d="M3 3l18 18M10.6 5.1A11.5 11.5 0 0 1 12 5c6 0 10 7 10 7a16 16 0 0 1-3.1 3.7M6.2 6.3A17 17 0 0 0 2 12s4 7 10 7a10 10 0 0 0 4.2-.9M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  layers: '<rect x="7" y="5" width="12" height="15" rx="2"/><path d="M15 2H6a2 2 0 0 0-2 2v12"/>',
  reveal: '<path d="M4 11v9h16v-9m-8 4V3m-4 4 4-4 4 4"/>',
  exit: '<path d="M10 5H5v14h5m-1-7h11m-4-4 4 4-4 4"/>',
  trophy: '<path d="M8 3h8v6a4 4 0 0 1-8 0V3ZM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 3h8"/>',
  sad: '<circle cx="12" cy="12" r="9"/><path d="M9 9h.01M15 9h.01m-6 7a3 3 0 0 1 6 0M7 11l-1 2"/>',
  draw: '<path d="M7 9h10M7 15h10"/><circle cx="12" cy="12" r="9"/>',
};

export function buttonIcon(name) {
  return `<svg class="button-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${shapes[name]}</svg>`;
}

export function labelButton(button, label, icon) {
  if (button.dataset.buttonLabel === label && button.dataset.buttonIcon === icon) return;
  const text = document.createElement("span");
  text.textContent = label;
  button.innerHTML = icon ? buttonIcon(icon) : "";
  button.append(text);
  button.dataset.buttonLabel = label;
  button.dataset.buttonIcon = icon || "";
}

export function iconButton(button, label, icon) {
  button.classList.add("icon-button");
  button.setAttribute("aria-label", label);
  button.title = label;
  if (button.dataset.buttonIcon !== icon) {
    button.innerHTML = buttonIcon(icon);
    button.dataset.buttonIcon = icon;
  }
}
