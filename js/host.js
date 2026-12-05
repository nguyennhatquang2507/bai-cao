import { judgeTable, scoreHand } from "./cards.js";
import { createDeckBox } from "./deck-box.js";
import {
  addSeat,
  allFlipped,
  allReady,
  allReplay,
  beginRound,
  cancelRound,
  cleanName,
  createRoom,
  dealTo,
  finishHand,
  markFlipped,
  markReady,
  markReplay,
  moveSeat,
  removeSeat,
} from "./round.js";
import { toVisible } from "./visible.js";

const DEAL_MS = 600;
const SHUFFLE_MS = 1000;

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function createHostSession({ me, send, onChange }) {
  let room = createRoom(me);
  let box = null;
  let handToken = 0;
  let starting = false;
  let myCards = null;
  let looked = false;
  let lookPending = false;
  let notice = "";
  const conns = new Map();

  function render() {
    onChange(toVisible({
      room,
      myId: me.id,
      myCards,
      looked,
      isHost: true,
      lookPending,
      notice,
    }));
  }

  function publish(type, target) {
    room = { ...room, seq: room.seq + 1 };
    const message = { type, seq: room.seq, room };
    const list = target ? [conns.get(target)].filter(Boolean) : [...conns.values()];
    for (const conn of list) send(conn, message);
    render();
  }

  function resetLocalHand() {
    myCards = null;
    looked = false;
    lookPending = false;
  }

  async function beginHand() {
    if (starting || room.seats.length < 2) return;
    starting = true;
    notice = "";
    const token = handToken + 1;
    handToken = token;
    const order = room.seats.map((seat) => seat.id);
    room = beginRound(room);
    resetLocalHand();
    publish("shuffle");
    try {
      box = await createDeckBox(order);
    } catch {
      if (token !== handToken) return;
      box = null;
      room = cancelRound(room);
      notice = "Không xào được bài. Bấm Sẵn sàng để thử lại.";
      publish("cancel");
      starting = false;
      return;
    }
    await wait(SHUFFLE_MS);
    if (token !== handToken) return;
    const steps = [];
    for (let round = 0; round < 3; round += 1) {
      for (const id of order) steps.push(id);
    }
    for (const id of steps) {
      await wait(DEAL_MS);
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
    resetLocalHand();
    room = cancelRound(room);
    notice = "Có người rời giữa hiệp. Hiệp này không tính.";
    publish("cancel");
  }

  function maybeContinue() {
    if (allReady(room) || allReplay(room)) beginHand();
  }

  async function reveal(id) {
    if (room.phase !== "play" || !box) return;
    const seat = room.seats.find((item) => item.id === id);
    if (!seat?.inHand || room.flipped[id]) return;
    let cards;
    try {
      cards = await box.cardsFor(id);
    } catch {
      notice = "Không lật được bài. Bấm Lật bài lại.";
      render();
      return;
    }
    if (room.phase !== "play" || room.flipped[id]) return;
    room = markFlipped(room, id, cards);
    if (!allFlipped(room)) {
      publish("show");
      return;
    }
    const scores = {};
    for (const player of room.seats) {
      if (!player.inHand) continue;
      scores[player.id] = scoreHand(room.revealed[player.id]);
    }
    room = finishHand(room, judgeTable(scores), scores);
    resetLocalHand();
    publish("result");
  }

  return {
    render,
    acceptConnection() {},
    onData(conn, raw) {
      const message = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!message || typeof message !== "object") return;
      if (message.type === "join") {
        const name = cleanName(message.name);
        const id = typeof message.id === "string" ? message.id : "";
        if (!name || !id || id === me.id) {
          send(conn, { type: "error", reason: "name" });
          conn.close();
          return;
        }
        if (!room.seats.some((seat) => seat.id === id) && room.seats.length >= 8) {
          send(conn, { type: "error", reason: "full" });
          conn.close();
          return;
        }
        conns.set(id, conn);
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
        maybeContinue();
      } else if (message.type === "replay") {
        const next = markReplay(room, id);
        if (next === room) return;
        room = next;
        publish("replay");
        maybeContinue();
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
      const seat = room.seats.find((item) => item.id === id);
      const active = seat?.inHand && ["shuffling", "dealing", "play"].includes(room.phase);
      room = removeSeat(room, id);
      if (active) cancelHand();
      else {
        publish("seats");
        maybeContinue();
      }
    },
    ready() {
      const next = markReady(room, me.id);
      if (next === room) return;
      room = next;
      publish("ready");
      maybeContinue();
    },
    async look() {
      if (room.phase !== "play" || looked || lookPending || !box) return;
      const seat = room.seats.find((item) => item.id === me.id);
      if (!seat?.inHand) return;
      lookPending = true;
      render();
      try {
        myCards = await box.cardsFor(me.id);
        looked = true;
        notice = "";
      } catch {
        notice = "Chưa mở được bài. Bấm Xem bài lại.";
      }
      lookPending = false;
      render();
    },
    flip() {
      reveal(me.id);
    },
    replay() {
      const next = markReplay(room, me.id);
      if (next === room) return;
      room = next;
      publish("replay");
      maybeContinue();
    },
    move(id, direction) {
      const next = moveSeat(room, id, direction);
      if (next === room) return;
      room = next;
      publish("seats");
    },
    destroy() {
      handToken += 1;
      box = null;
    },
  };
}
