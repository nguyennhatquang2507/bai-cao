import { acceptSnapshot, msUntilReplayOpen } from "./round.js";
import { isFresh, parseWire } from "./shared/index.js";
import { toVisible } from "./visible.js?v=20261209-avatar";

export function createGuestSession({ myId, send, onChange }) {
  let room = null;
  let lastSeq = 0;
  let myCards = null;
  let peeked = [false, false, false];
  let pendingPeek = null;
  let lookPending = false;
  let notice = "";
  let lookTimer = 0;
  let replayUnlockTimer = 0;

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

  function scheduleReplayUnlock() {
    clearTimeout(replayUnlockTimer);
    if (!room) return;
    const wait = msUntilReplayOpen(room);
    if (wait <= 0) return;
    replayUnlockTimer = setTimeout(() => {
      if (room?.phase === "result") render();
    }, wait);
  }

  function resetLocalHand() {
    myCards = null;
    peeked = [false, false, false];
    pendingPeek = null;
    lookPending = false;
    clearTimeout(lookTimer);
  }

  function applyPeek(nextPeek) {
    if (nextPeek === "all") peeked = [true, true, true];
    else peeked = peeked.map((open, i) => open || i === nextPeek);
  }

  function requestCards(nextPeek) {
    if (!room || room.phase !== "play" || lookPending) return;
    if (peeked.every(Boolean)) return;
    const seat = room.seats.find((item) => item.id === myId);
    if (!seat?.inHand) return;
    if (myCards) {
      applyPeek(nextPeek);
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
      notice = "Chưa nhận được bài. Thử lật lá lại.";
      render();
    }, 8000);
  }

  return {
    render,
    onMessage(raw) {
      const message = parseWire(raw);
      if (!message) return;
      if (message.type === "kick" || message.type === "error") {
        const reason = ["full", "banned", "removed", "name"].includes(message.reason) ? message.reason : "name";
        onChange({ fatal: reason });
        return;
      }
      if (typeof message.seq === "number") {
        if (!isFresh(lastSeq, message)) return;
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
        if (message.type === "result" || room?.phase === "result") scheduleReplayUnlock();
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
    prepareHand() {
      if (!myCards) requestCards(null);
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
    destroy() {
      clearTimeout(lookTimer);
      clearTimeout(replayUnlockTimer);
    },
  };
}
