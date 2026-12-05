import { acceptSnapshot } from "./round.js";
import { toVisible } from "./visible.js";

export function createGuestSession({ myId, send, onChange }) {
  let room = null;
  let lastSeq = 0;
  let myCards = null;
  let looked = false;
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
      looked,
      isHost: false,
      lookPending,
      notice,
    }));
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
          myCards = null;
          looked = false;
          lookPending = false;
          clearTimeout(lookTimer);
        }
        room = next;
        if (room && !room.seats.some((seat) => seat.id === myId)) {
          onChange({ fatal: "removed" });
          return;
        }
      }
      if (message.type === "your-cards" && Array.isArray(message.cards)) {
        myCards = message.cards.map((card) => ({ ...card }));
        looked = true;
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
      if (!room || room.phase !== "play" || looked || lookPending) return;
      lookPending = true;
      notice = "";
      render();
      send({ type: "look" });
      clearTimeout(lookTimer);
      lookTimer = setTimeout(() => {
        if (looked) return;
        lookPending = false;
        notice = "Chưa nhận được bài. Bấm Xem bài lại.";
        render();
      }, 8000);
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
