import { createGuestSession } from "./guest.js";
import { createHostSession } from "./host.js";
import { describeNetError } from "./messages.js";
import { makeRoomCode, openGuest, openHost } from "./net.js";
import { cleanName } from "./round.js";
import { bindKeyboardSafeOverlays, setupShellNav } from "./shell.js";
import { showHome } from "./view-home.js";
import { createTableView } from "./view-table.js";

const root = document.querySelector("#app");
const CODE_PATTERN = /^[abcdefghjkmnpqrstuvwxyz23456789]{5}$/;
const NAME_KEY = "bai-cao-name";
const DEVICE_KEY = "bai-cao-device";

let link = null;
let session = null;
let attempt = 0;

const shellNav = setupShellNav({
  onLeave: () => {
    attempt += 1;
    destroySession();
    goHome();
  },
});

function syncShellNav() {
  shellNav.setMode(codeFromLocation() ? "room" : "home");
}

function codeFromLocation() {
  const parts = window.location.pathname.split("/").filter(Boolean);
  const last = (parts.at(-1) || "").toLowerCase();
  return CODE_PATTERN.test(last) ? last : "";
}

function enterRoomUrl(code) {
  if (codeFromLocation() === code) return;
  const path = new URL(code, document.baseURI).pathname;
  history.pushState({ room: code }, "", path);
}

function playerId() {
  return crypto.randomUUID();
}

function deviceId() {
  try {
    const existing = localStorage.getItem(DEVICE_KEY) || "";
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(existing)) {
      return existing.toLowerCase();
    }
    const created = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

function destroySession() {
  const currentSession = session;
  const currentLink = link;
  session = null;
  link = null;
  currentSession?.destroy();
  currentLink?.destroy();
}

function storedName() {
  try {
    return cleanName(localStorage.getItem(NAME_KEY) || "") || "";
  } catch {
    return "";
  }
}

function saveName(raw) {
  const name = cleanName(raw);
  try {
    if (name) localStorage.setItem(NAME_KEY, name);
    else localStorage.removeItem(NAME_KEY);
  } catch {
    // Trình duyệt có thể chặn bộ nhớ. Tên vẫn dùng được trong lượt này.
  }
  return name || "";
}

function homePath() {
  const path = new URL(".", document.baseURI).pathname;
  return path.endsWith("/") ? path : `${path}/`;
}

function goHome(error = "", draft = {}) {
  const path = homePath();
  const here = window.location.pathname.endsWith("/")
    ? window.location.pathname
    : `${window.location.pathname}/`;
  if (here !== path) history.replaceState({ screen: "home" }, "", path);
  syncShellNav();
  showEntry(error, false, draft);
}

function showEntry(error, busy = false, draft = {}) {
  syncShellNav();
  const name = draft.name ?? storedName();
  const roomCode = codeFromLocation();
  showHome(root, {
    error,
    busy,
    name,
    code: draft.code || "",
    requireName: !busy && !cleanName(name),
    nameButton: roomCode ? "Vào phòng" : "Xong",
    onName: (value) => {
      const kept = saveName(value);
      if (!kept) {
        showEntry("Tên cần từ 1 đến 16 ký tự.");
        return;
      }
      const code = codeFromLocation();
      if (code) startGuest(kept, code);
      else showEntry("");
    },
    onRemember: (value) => saveName(value),
    onCreate: (value) => startHost(value),
    onJoin: (value, code) => startGuest(value, code),
  });
}

function boot() {
  syncShellNav();
  const code = codeFromLocation();
  const name = storedName();
  if (code && name) {
    startGuest(name, code);
    return;
  }
  showEntry("");
}

function mountTable(code) {
  const table = createTableView(root, {
    code,
    onAction: (action) => session?.[action]?.(),
    onMove: (id, direction) => session?.move(id, direction),
    onKick: (id, ban) => session?.kick?.(id, ban),
    onPeek: (index) => session?.peek?.(index),
  });
  return (model) => {
    if (model?.fatal) {
      destroySession();
      goHome(describeNetError({ type: model.fatal }));
      return;
    }
    if (model?.waiting) {
      table.renderWaiting();
      return;
    }
    table.render(model);
  };
}

async function startHost(rawName) {
  const token = ++attempt;
  const name = saveName(rawName);
  if (!name) {
    showEntry("Tên cần từ 1 đến 16 ký tự.", false, { name: rawName });
    return;
  }
  showEntry("", true, { name });
  const me = { id: playerId(), name };
  const bridge = { send() {} };
  let hostLink = null;
  let lastError = null;
  for (let tryNumber = 0; tryNumber < 5; tryNumber += 1) {
    const code = makeRoomCode();
    try {
      const render = mountTable(code);
      session = createHostSession({
        me,
        send: (conn, message) => bridge.send(conn, message),
        onChange: render,
      });
      hostLink = await openHost(code, {
        onConnection() {},
        onData: (conn, data) => session?.onData(conn, data),
        onClose: (conn) => session?.onClose(conn),
      });
      if (token !== attempt) {
        hostLink.destroy();
        return;
      }
      bridge.send = (conn, message) => hostLink.send(conn, message);
      link = hostLink;
      enterRoomUrl(code);
      syncShellNav();
      session.render();
      return;
    } catch (error) {
      destroySession();
      lastError = error;
      if (token !== attempt) return;
      if (error?.type !== "unavailable-id") break;
    }
  }
  if (token !== attempt) return;
  showEntry(describeNetError(lastError), false, { name });
}

async function startGuest(rawName, rawCode) {
  const token = ++attempt;
  const name = saveName(rawName);
  const code = rawCode.trim().toLowerCase();
  if (!name) {
    showEntry("Tên cần từ 1 đến 16 ký tự.", false, { name: rawName, code });
    return;
  }
  if (!CODE_PATTERN.test(code)) {
    goHome("Mã phòng gồm 5 ký tự.", { name });
    return;
  }
  showEntry("", true, { name, code });
  const me = { id: playerId(), name };
  const render = mountTable(code);
  session = createGuestSession({
    myId: me.id,
    send: (message) => link?.send(message),
    onChange: render,
  });
  try {
    link = await openGuest(code, {
      onData: (data) => session?.onMessage(data),
      onClose: () => {
        if (!session) return;
        destroySession();
        goHome("Mất kết nối với chủ phòng.", { name });
      },
    });
    if (token !== attempt) {
      link.destroy();
      link = null;
      return;
    }
    link.send({ type: "join", id: me.id, name, device: deviceId() });
    enterRoomUrl(code);
    syncShellNav();
    session.render();
  } catch (error) {
    destroySession();
    if (token !== attempt) return;
    const message = describeNetError(error);
    if (error?.type === "peer-unavailable") goHome(message, { name });
    else showEntry(message, false, { name, code });
  }
}

bindKeyboardSafeOverlays();
boot();
window.addEventListener("pagehide", destroySession);
window.addEventListener("popstate", () => {
  attempt += 1;
  destroySession();
  boot();
});
