import { createGuestSession } from "./guest.js";
import { createHostSession } from "./host.js";
import { describeNetError } from "./messages.js";
import { isRoomCode, makeRoomCode, normalizeRoomCode, openGuest, openHost } from "./net.js";
import { bindKeyboardSafeOverlays, setupShellNav } from "./shell.js";
import {
  cleanName,
  invalidNameMessage,
  newPlayerId,
  setUserName,
  userId,
  userName,
} from "./user.js";
import { showHome } from "./view-home.js";
import { createTableView } from "./view-table.js";

const root = document.querySelector("#app");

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
  return normalizeRoomCode(parts.at(-1) || "");
}

function enterRoomUrl(code) {
  if (codeFromLocation() === code) return;
  const path = new URL(code, document.baseURI).pathname;
  history.pushState({ room: code }, "", path);
}

function destroySession() {
  const currentSession = session;
  const currentLink = link;
  session = null;
  link = null;
  currentSession?.destroy();
  currentLink?.destroy();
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
  const name = draft.name ?? userName();
  const roomCode = codeFromLocation();
  showHome(root, {
    error,
    busy,
    name,
    code: draft.code || "",
    requireName: Boolean(roomCode) && !busy && !cleanName(name),
    nameButton: "Vào phòng",
    onName: (value) => {
      const kept = setUserName(value);
      if (!kept) {
        showEntry(invalidNameMessage());
        return;
      }
      const code = codeFromLocation();
      if (code) startGuest(kept, code);
      else showEntry("");
    },
    onRemember: (value) => setUserName(value),
    onCreate: (value) => startHost(value),
    onJoin: (value, code) => startGuest(value, code),
  });
}

function boot() {
  syncShellNav();
  const code = codeFromLocation();
  const name = userName();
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
  const name = setUserName(rawName);
  if (!name) {
    showEntry(invalidNameMessage(), false, { name: rawName });
    return;
  }
  showEntry("", true, { name });
  const me = { id: newPlayerId(), name };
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
  const name = setUserName(rawName);
  const code = normalizeRoomCode(rawCode);
  if (!name) {
    showEntry(invalidNameMessage(), false, { name: rawName, code: rawCode });
    return;
  }
  if (!isRoomCode(code)) {
    goHome("Mã phòng gồm 5 ký tự.", { name });
    return;
  }
  showEntry("", true, { name, code });
  const me = { id: newPlayerId(), name };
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
    link.send({ type: "join", id: me.id, name, device: userId() });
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
