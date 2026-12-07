import { judgeHands, scoreHand } from "./cards.js";
import { createDeckBox } from "./deck-box.js";
import {
  addSeat,
  allFlipped,
  allReady,
  allReplay,
  beginRound,
  cancelRound,
  createRoom,
  dealOrder,
  dealTo,
  finishHand,
  markFlipped,
  markReady,
  markReplay,
  moveSeat,
  msUntilReplayOpen,
  removeSeat,
} from "./round.js";
import { cleanId, cleanName, parseWire } from "./shared/index.js";
import { toVisible } from "./visible.js";

/** Khớp CSS xào: flash nhẹ + lắc một nhịp rồi về chỗ cũ, rồi mới chia. */
const SHUFFLE_MS = 800;

/** 2 người → 0,7s/lá; mỗi người thêm −0,1s; tối thiểu 0,3s. */
function dealMsForCount(count) {
  const players = Math.min(8, Math.max(2, count));
  return Math.round(Math.max(0.3, 0.7 - (players - 2) * 0.1) * 1000);
}

function closeAfterSend(conn) {
  const channel = conn?.dataChannel;
  let closed = false;
  const finish = () => {
    if (closed) return;
    closed = true;
    try {
      conn.close();
    } catch {
      // Kết nối đã đóng.
    }
  };
  const timer = setTimeout(finish, 700);
  if (!channel || channel.readyState !== "open") return;
  const done = () => {
    clearTimeout(timer);
    setTimeout(finish, 150);
  };
  if (channel.bufferedAmount === 0) {
    done();
    return;
  }
  channel.bufferedAmountLowThreshold = 0;
  channel.addEventListener("bufferedamountlow", done, { once: true });
}

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function createHostSession({ me, send, onChange }) {
  let room = createRoom(me);
  let box = null;
  let handDeck = null;
  let handToken = 0;
  let starting = false;
  let myCards = null;
  let peeked = [false, false, false];
  let lookPending = false;
  let notice = "";
  let replayUnlockTimer = 0;
  const conns = new Map();
  const devices = new Map();
  const banned = new Set();

  function render() {
    onChange(toVisible({
      room,
      myId: me.id,
      myCards,
      peeked,
      isHost: true,
      lookPending,
      notice,
    }));
  }

  function scheduleReplayUnlock() {
    clearTimeout(replayUnlockTimer);
    const wait = msUntilReplayOpen(room);
    if (wait <= 0) return;
    replayUnlockTimer = setTimeout(() => {
      if (room.phase === "result") render();
    }, wait);
  }

  function publish(type, target) {
    room = { ...room, seq: room.seq + 1 };
    const message = { type, seq: room.seq, room };
    const list = target ? [conns.get(target)].filter(Boolean) : [...conns.values()];
    for (const conn of list) send(conn, message);
    render();
    if (type === "result") scheduleReplayUnlock();
  }

  function resetLocalHand() {
    myCards = null;
    peeked = [false, false, false];
    lookPending = false;
  }

  async function beginHand() {
    if (starting || room.seats.length < 2) return;
    starting = true;
    notice = "";
    const token = handToken + 1;
    handToken = token;
    const order = dealOrder(room).map((seat) => seat.id);
    room = beginRound(room);
    resetLocalHand();
    publish("shuffle");
    try {
      box = await createDeckBox(order);
      handDeck = box.deck;
    } catch {
      if (token !== handToken) return;
      box = null;
      handDeck = null;
      room = cancelRound(room);
      notice = "Không xào được bài. Bấm Chia bài để thử lại.";
      publish("cancel");
      starting = false;
      return;
    }
    await wait(SHUFFLE_MS);
    if (token !== handToken) return;
    const dealMs = dealMsForCount(order.length);
    const steps = [];
    for (let round = 0; round < 3; round += 1) {
      for (const id of order) steps.push(id);
    }
    for (const id of steps) {
      await wait(dealMs);
      if (token !== handToken) return;
      room = dealTo(room, id);
      publish("deal");
    }
    if (token !== handToken) return;
    room = { ...room, phase: "play", pulseSeatId: null };
    publish("seats");
    starting = false;
  }

  function cancelHand() {
    handToken += 1;
    starting = false;
    box = null;
    handDeck = null;
    resetLocalHand();
    room = cancelRound(room);
    notice = "Có người rời giữa hiệp. Hiệp này không tính.";
    publish("cancel");
  }

  async function reveal(id) {
    if (room.phase !== "play" || !box) return;
    const seat = room.seats.find((item) => item.id === id);
    if (!seat?.inHand || room.flipped[id]) return;
    let cards;
    try {
      cards = await box.cardsFor(id);
    } catch {
      notice = "Không khui được bài. Bấm Khui bài lại.";
      render();
      return;
    }
    if (room.phase !== "play" || room.flipped[id]) return;
    room = markFlipped(room, id, cards);
    if (!allFlipped(room)) {
      publish("show");
      return;
    }
    const hands = {};
    const scores = {};
    for (const player of room.seats) {
      if (!player.inHand) continue;
      hands[player.id] = room.revealed[player.id];
      scores[player.id] = scoreHand(room.revealed[player.id]);
    }
    room = finishHand(room, judgeHands(hands), scores, handDeck);
    handDeck = null;
    publish("result");
  }

  function applyPeek(nextPeek) {
    if (nextPeek === "all") peeked = [true, true, true];
    else peeked = peeked.map((open, i) => open || i === nextPeek);
  }

  async function openOwnCards(nextPeek) {
    if (room.phase !== "play" || lookPending || !box) return;
    if (peeked.every(Boolean)) return;
    const seat = room.seats.find((item) => item.id === me.id);
    if (!seat?.inHand) return;
    if (myCards) {
      applyPeek(nextPeek);
      notice = "";
      render();
      return;
    }
    lookPending = true;
    render();
    try {
      myCards = await box.cardsFor(me.id);
      if (nextPeek === "all") peeked = [true, true, true];
      else peeked = [false, false, false].map((_, i) => i === nextPeek);
      notice = "";
    } catch {
      notice = "Chưa mở được bài. Bấm Xem bài lại.";
    }
    lookPending = false;
    render();
  }

  return {
    render,
    acceptConnection() {},
    onData(conn, raw) {
      const message = parseWire(raw);
      if (!message || conn.kicked) return;
      if (message.type === "join") {
        const name = cleanName(message.name);
        const id = typeof message.id === "string" ? message.id : "";
        const device = cleanId(message.device);
        if (!name || !id || id === me.id) {
          send(conn, { type: "error", reason: "name" });
          conn.close();
          return;
        }
        if (!device || banned.has(device)) {
          send(conn, { type: "error", reason: "banned" });
          conn.close();
          return;
        }
        if (!room.seats.some((seat) => seat.id === id) && room.seats.length >= 8) {
          send(conn, { type: "error", reason: "full" });
          conn.close();
          return;
        }
        conns.set(id, conn);
        devices.set(id, device);
        conn.playerId = id;
        room = addSeat(room, { id, name });
        publish("seats");
        return;
      }
      const id = conn.playerId;
      if (!id) return;
      if (message.type === "ready") {
        const next = markReady(room, id);
        if (next === room) return;
        room = next;
        publish("ready");
      } else if (message.type === "replay") {
        const next = markReplay(room, id);
        if (next === room) return;
        room = next;
        publish("replay");
      } else if (message.type === "look") {
        if (room.phase !== "play" || !box) return;
        box.cardsFor(id).then((cards) => {
          room = { ...room, seq: room.seq + 1 };
          send(conn, { type: "your-cards", seq: room.seq, cards });
        }).catch(() => {});
      } else if (message.type === "flip") {
        reveal(id);
      }
    },
    onClose(conn) {
      const id = conn.playerId;
      if (!id || conns.get(id) !== conn) return;
      conns.delete(id);
      devices.delete(id);
      const seat = room.seats.find((item) => item.id === id);
      const active = seat?.inHand && ["shuffling", "dealing", "play"].includes(room.phase);
      room = removeSeat(room, id);
      if (active) cancelHand();
      else publish("seats");
    },
    ready() {
      const next = markReady(room, me.id);
      if (next === room) return;
      room = next;
      publish("ready");
    },
    deal() {
      if (allReady(room) || allReplay(room)) beginHand();
    },
    async look() {
      await openOwnCards("all");
    },
    async peek(index) {
      if (!Number.isInteger(index) || index < 0 || index > 2) return;
      if (peeked[index]) return;
      await openOwnCards(index);
    },
    flip() {
      reveal(me.id);
    },
    replay() {
      const next = markReplay(room, me.id);
      if (next === room) return;
      room = next;
      publish("replay");
    },
    move(id, direction) {
      const next = moveSeat(room, id, direction);
      if (next === room) return;
      room = next;
      publish("seats");
    },
    kick(id, ban = true) {
      if (id === me.id) return;
      if (room.phase !== "lobby" && room.phase !== "result") return;
      if (!room.seats.some((seat) => seat.id === id)) return;
      const device = devices.get(id);
      const conn = conns.get(id);
      const reason = ban && device ? "banned" : "removed";
      if (ban && device) banned.add(device);
      if (conn) {
        conn.kicked = true;
        send(conn, { type: "kick", reason });
      }
      room = removeSeat(room, id);
      publish("seats");
      if (!conn) return;
      conns.delete(id);
      devices.delete(id);
      closeAfterSend(conn);
    },
    destroy() {
      handToken += 1;
      box = null;
      clearTimeout(replayUnlockTimer);
    },
  };
}
