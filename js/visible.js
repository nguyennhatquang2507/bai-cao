import { scoreHand } from "./cards.js";
import { allReady, allReplay } from "./round.js";

function faceUp(cards) {
  return (cards || []).map((card) => ({ ...card, up: true }));
}

function faceDown(count) {
  return Array.from({ length: count }, () => ({ up: false }));
}

function cardCount(room, seat) {
  if (room.phase === "play") return seat.inHand ? 3 : 0;
  return room.dealt?.[seat.id] || 0;
}

function cardState(room, seat, myId, looked, myCards) {
  if (room.phase === "lobby" || room.phase === "shuffling") return "none";
  if (room.phase === "result") return room.replay[seat.id] || !room.revealed[seat.id] ? "none" : "flip";
  if (room.revealed[seat.id]) return "flip";
  if (!seat.inHand || cardCount(room, seat) === 0) return "none";
  if (seat.id === myId && looked && myCards) return "look";
  return "init";
}

function tableCards(state, room, seat) {
  if (state === "flip") return faceUp(room.revealed[seat.id]);
  if (state === "init" || state === "look") return faceDown(cardCount(room, seat));
  return [];
}

function handCards(state, table, myCards) {
  if (state === "look") return faceUp(myCards);
  return table;
}

function resultPopup(room) {
  if (room.phase !== "result" || !room.result) return null;
  const solo = room.result.topIds.length === 1;
  const names = room.result.topIds
    .map((id) => room.seats.find((seat) => seat.id === id)?.name)
    .filter(Boolean);
  const winner = solo ? room.seats.find((seat) => seat.id === room.result.topIds[0]) : null;
  return {
    handId: room.handId,
    draw: !solo,
    names,
    score: room.result.best,
    cards: winner ? tableCards(cardState(room, winner, "", false, null), room, winner) : [],
  };
}

export function toVisible({ room, myId, myCards, looked, isHost, lookPending, notice }) {
  const me = room.seats.find((seat) => seat.id === myId);
  const inHand = Boolean(me?.inHand);
  let action = null;
  if (room.phase === "lobby") {
    action = room.ready[myId] ? "ready-done" : "ready";
  } else if (room.phase === "play" && inHand) {
    if (!looked) action = lookPending ? "look-pending" : "look";
    else if (!room.flipped[myId]) action = "flip";
    else action = "flip-done";
  } else if (room.phase === "result") {
    action = room.replay[myId] ? "replay-done" : "replay";
  }
  const showDeal = isHost && (room.phase === "lobby" || room.phase === "result");
  const canDeal = showDeal && (allReady(room, myId) || allReplay(room, myId));

  const seats = room.seats.map((seat) => {
    const state = cardState(room, seat, myId, looked, myCards);
    const cards = tableCards(state, room, seat);
    const shown = state === "flip" ? cards : [];
    return {
    id: seat.id,
    name: seat.name,
    place: seat.place,
    isMe: seat.id === myId,
    inHand: seat.inHand,
    ready: Boolean(room.ready[seat.id]),
    cardState: state,
    cards,
    hand: handCards(state, cards, myCards),
    publicCards: shown,
    fresh: room.pulseSeatId === seat.id,
    score: room.result?.scores?.[seat.id] ?? (shown.length === 3 ? scoreHand(shown) : null),
    outcome: room.result?.outcomes?.[seat.id] ?? null,
    replayed: Boolean(room.replay[seat.id]),
    top: room.result?.outcomes?.[seat.id] === "win" || room.result?.outcomes?.[seat.id] === "draw",
    wins: room.stats[seat.id]?.wins || 0,
    };
  });

  return {
    phase: room.phase,
    isHost,
    count: room.seats.length,
    seats,
    action,
    showDeal,
    canDeal,
    notice: notice || "",
    canReorder: isHost && (room.phase === "lobby" || room.phase === "result"),
    shuffling: room.phase === "shuffling",
    resultPopup: resultPopup(room),
    history: [...(room.history || [])].reverse(),
  };
}
