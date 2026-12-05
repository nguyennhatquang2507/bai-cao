import { createGuestSession } from "./guest.js";
import { createHostSession } from "./host.js";
import { describeNetError } from "./messages.js";
import { makeRoomCode, openGuest, openHost } from "./net.js";
import { cleanName } from "./round.js";
import { showHome } from "./view-home.js";
import { createTableView } from "./view-table.js";

const root = document.querySelector("#app");
const presetCode = new URLSearchParams(window.location.search).get("phong")?.trim().toLowerCase() || "";

let link = null;
let session = null;

function roomUrl(code) {
  const url = new URL(window.location.href);
  url.hash = "";
  url.search = "";
  url.searchParams.set("phong", code);
  return url.toString();
}

function playerId() {
  return crypto.randomUUID();
}

function destroySession() {
  const currentSession = session;
  const currentLink = link;
  session = null;
  link = null;
  currentSession?.destroy();
  currentLink?.destroy();
}

function showEntry(error, busy = false, draft = {}) {
  showHome(root, {
    presetCode,
    error,
    busy,
    name: draft.name || "",
    code: draft.code || "",
    onCreate: (name) => startHost(name),
    onJoin: (name, code) => startGuest(name, code),
  });
}

function mountTable(code) {
  const table = createTableView(root, {
    code,
    link: roomUrl(code),
    onAction: (action) => session?.[action]?.(),
    onMove: (id, direction) => session?.move(id, direction),
  });
  return (model) => {
    if (model?.fatal) {
      destroySession();
      showEntry(describeNetError({ type: model.fatal }));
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
  const name = cleanName(rawName);
  if (!name) {
    showEntry("Tên cần từ 1 đến 16 ký tự.", false, { name: rawName });
    return;
  }
  showEntry("", true, { name });
  const me = { id: playerId(), name };
  const bridge = { send() {} };
  let hostLink = null;
  let lastError = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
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
      bridge.send = (conn, message) => hostLink.send(conn, message);
      link = hostLink;
      session.render();
      return;
    } catch (error) {
      destroySession();
      lastError = error;
      if (error?.type !== "unavailable-id") break;
    }
  }
  showEntry(describeNetError(lastError), false, { name });
}

async function startGuest(rawName, rawCode) {
  const name = cleanName(rawName);
  const code = rawCode.trim().toLowerCase();
  if (!name) {
    showEntry("Tên cần từ 1 đến 16 ký tự.", false, { name: rawName, code });
    return;
  }
  if (!/^[abcdefghjkmnpqrstuvwxyz23456789]{5}$/.test(code)) {
    showEntry("Mã phòng gồm 5 ký tự.", false, { name, code });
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
        showEntry("Mất kết nối với chủ phòng.", false, { name, code });
      },
    });
    link.send({ type: "join", id: me.id, name });
    session.render();
  } catch (error) {
    destroySession();
    showEntry(describeNetError(error), false, { name, code });
  }
}

showEntry("");
window.addEventListener("pagehide", destroySession);
