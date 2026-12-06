import { acceptSnapshot } from "./round.js";
import { toVisible } from "./visible.js";

export function createGuestSession({ myId, send, onChange }) {
  let room = null;
  let lastSeq = 0;
  let myCards = null;
  let peeked = [false, false, false];
  let pendingPeek = null;
  let lookPending = false;
  let notice = "";
  let lookTimer = 0;

  function render() {
    if (!room) {
      onChange({ waiting: true });
      return;
    }
    onChange(toVisible({
      room,
      myId,
      myCards,
      peeked,
      isHost: false,
      lookPending,
      notice,
    }));
  }

  function resetLocalHand() {
    myCards = null;
    peeked = [false, false, false];
    pendingPeek = null;
    lookPending = false;
    clearTimeout(lookTimer);
  }

  function requestCards(nextPeek) {
    if (!room || room.phase !== "play" || lookPending) return;
    if (peeked.every(Boolean)) return;
    const seat = room.seats.find((item) => item.id === myId);
    if (!seat?.inHand) return;
    if (myCards) {
      if (nextPeek === "all") peeked = [true, true, true];
      else peeked = peeked.map((open, i) => open || i === nextPeek);
      notice = "";
      render();
      return;
    }
    pendingPeek = nextPeek;
    lookPending = true;
    notice = "";
    render();
    send({ type: "look" });
    clearTimeout(lookTimer);
    lookTimer = setTimeout(() => {
      if (myCards) return;
      lookPending = false;
      pendingPeek = null;
      notice = "Chưa nhận được bài. Bấm Xem bài lại.";
      render();
    }, 8000);
  }

  return {
    render,
    onMessage(raw) {
      const message = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!message || typeof message !== "object") return;
      if (message.type === "kick" || message.type === "error") {
        const reason = ["full", "banned", "removed", "name"].includes(message.reason) ? message.reason : "name";
        onChange({ fatal: reason });
        return;
      }
      if (typeof message.seq === "number") {
        if (message.seq <= lastSeq) return;
        lastSeq = message.seq;
      }
      if (message.room) {
        const next = acceptSnapshot(room, message.room);
        if (room && next !== room && next.handId !== room.handId) {
          resetLocalHand();
        }
        room = next;
        if (room && !room.seats.some((seat) => seat.id === myId)) {
          onChange({ fatal: "removed" });
          return;
        }
      }
      if (message.type === "your-cards" && Array.isArray(message.cards)) {
        myCards = message.cards.map((card) => ({ ...card }));
        if (pendingPeek === "all") peeked = [true, true, true];
        else if (typeof pendingPeek === "number") {
          peeked = [false, false, false].map((_, i) => i === pendingPeek);
        }
        pendingPeek = null;
        lookPending = false;
        notice = "";
        clearTimeout(lookTimer);
      }
      render();
    },
    ready() {
      send({ type: "ready" });
    },
    look() {
      requestCards("all");
    },
    peek(index) {
      if (!Number.isInteger(index) || index < 0 || index > 2) return;
      if (peeked[index]) return;
      requestCards(index);
    },
    flip() {
      if (!room || room.flipped?.[myId]) return;
      send({ type: "flip" });
    },
    replay() {
      send({ type: "replay" });
    },
    move() {},
    destroy() {
      clearTimeout(lookTimer);
    },
  };
}
