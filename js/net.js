const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const ICE = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" },
  ],
};

function peerOptions() {
  return {
    host: "0.peerjs.com",
    secure: true,
    port: 443,
    config: ICE,
    debug: 0,
  };
}

function peerCtor() {
  if (typeof globalThis.Peer !== "function") {
    const error = new Error("browser");
    error.type = "browser";
    throw error;
  }
  return globalThis.Peer;
}

export function makeRoomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("");
}

function openPeer(id) {
  const Peer = peerCtor();
  const peer = id ? new Peer(id, peerOptions()) : new Peer(peerOptions());
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => fail(Object.assign(new Error("timeout"), { type: "timeout" })), 12000);
    function succeed() {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(peer);
    }
    function fail(error) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      peer.destroy();
      reject(error);
    }
    peer.on("open", succeed);
    peer.on("error", fail);
  });
}

export async function openHost(roomCode, handlers) {
  const peer = await openPeer(roomCode);
  peer.on("connection", (conn) => {
    conn.on("open", () => handlers.onConnection(conn));
    conn.on("data", (data) => handlers.onData(conn, data));
    conn.on("close", () => handlers.onClose(conn));
    conn.on("error", () => handlers.onClose(conn));
  });
  peer.on("disconnected", () => {
    if (!peer.destroyed) peer.reconnect();
  });
  peer.on("error", (error) => handlers.onError?.(error));
  return {
    code: roomCode,
    send(conn, message) {
      if (conn?.open) conn.send(message);
    },
    destroy() {
      peer.destroy();
    },
  };
}

export async function openGuest(roomCode, handlers) {
  const peer = await openPeer();
  const conn = peer.connect(roomCode, { reliable: true });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Object.assign(new Error("timeout"), { type: "timeout" })), 12000);
      conn.on("open", () => {
        clearTimeout(timer);
        resolve();
      });
      conn.on("error", (error) => {
        clearTimeout(timer);
        reject(error);
      });
      peer.on("error", (error) => {
        clearTimeout(timer);
        reject(error);
      });
    });
  } catch (error) {
    peer.destroy();
    throw error;
  }
  conn.on("data", (data) => handlers.onData(data));
  conn.on("close", () => handlers.onClose());
  peer.on("disconnected", () => {
    if (!peer.destroyed) peer.reconnect();
  });
  return {
    send(message) {
      if (conn.open) conn.send(message);
    },
    destroy() {
      conn.close();
      peer.destroy();
    },
  };
}
