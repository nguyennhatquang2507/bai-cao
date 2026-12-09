/** Sau khi cả bàn lật xong, khóa nút Sẵn sàng một lúc để tránh bấm nhầm. */
export const REPLAY_GUARD_MS = 2000;
export const DEAL_FLIGHT_MS = 270;

function blankStats() {
  return { hands: 0, wins: 0, draws: 0, losses: 0 };
}

function omit(source, id) {
  const next = { ...source };
  delete next[id];
  return next;
}

function firstFreePlace(seats) {
  const used = new Set(seats.map((seat) => seat.place));
  for (let place = 1; place <= 8; place += 1) {
    if (!used.has(place)) return place;
  }
  return null;
}

function randomFreeAvatar(seats) {
  const used = new Set(seats.map((seat) => seat.avatar));
  const available = Array.from({ length: 8 }, (_, index) => index + 1).filter((avatar) => !used.has(avatar));
  return available[Math.floor(Math.random() * available.length)];
}

export function createRoom(player) {
  return {
    seq: 0,
    handId: 0,
    hostId: player.id,
    phase: "lobby",
    seats: [{ id: player.id, name: player.name, avatar: randomFreeAvatar([]), inHand: true, place: 1 }],
    ready: {},
    flipped: {},
    replay: {},
    revealed: {},
    dealt: {},
    pulseSeatId: null,
    result: null,
    resultAt: null,
    history: [],
    stats: { [player.id]: blankStats() },
  };
}

export function canMarkReplay(room) {
  if (room.phase !== "result") return false;
  if (typeof room.resultAt !== "number") return true;
  return Date.now() - room.resultAt >= REPLAY_GUARD_MS;
}

export function msUntilReplayOpen(room) {
  if (room.phase !== "result" || typeof room.resultAt !== "number") return 0;
  return Math.max(0, room.resultAt + REPLAY_GUARD_MS - Date.now());
}

export function acceptSnapshot(previous, incoming) {
  if (!incoming || typeof incoming.seq !== "number") return previous;
  if (previous && incoming.seq <= previous.seq) return previous;
  return incoming;
}

export function addSeat(room, player) {
  if (room.seats.some((seat) => seat.id === player.id)) return room;
  const place = firstFreePlace(room.seats);
  if (place === null) return room;
  return {
    ...room,
    seats: [
      ...room.seats,
      { id: player.id, name: player.name, avatar: randomFreeAvatar(room.seats), inHand: room.phase === "lobby", place },
    ],
    stats: { ...room.stats, [player.id]: blankStats() },
  };
}

export function removeSeat(room, id) {
  return {
    ...room,
    seats: room.seats.filter((seat) => seat.id !== id),
    ready: omit(room.ready, id),
    flipped: omit(room.flipped, id),
    replay: omit(room.replay, id),
    revealed: omit(room.revealed, id),
    dealt: omit(room.dealt, id),
    stats: omit(room.stats, id),
  };
}

export function dealOrder(room) {
  return room.seats.slice().sort((a, b) => a.place - b.place);
}

export function moveSeatTo(room, id, place) {
  if (room.phase !== "lobby" && room.phase !== "result") return room;
  if (!Number.isInteger(place) || place < 1 || place > 8) return room;
  const seat = room.seats.find((item) => item.id === id);
  if (!seat || room.seats.some((item) => item.place === place)) return room;
  return {
    ...room,
    seats: room.seats.map((item) => item.id === id ? { ...item, place } : item),
  };
}

export function markReady(room, id) {
  if (room.phase !== "lobby" || room.ready[id]) return room;
  return { ...room, ready: { ...room.ready, [id]: true } };
}

export function markReplay(room, id) {
  if (!canMarkReplay(room) || room.replay[id]) return room;
  return { ...room, replay: { ...room.replay, [id]: true } };
}

export function markFlipped(room, id, cards) {
  if (room.flipped[id]) return room;
  return {
    ...room,
    flipped: { ...room.flipped, [id]: true },
    revealed: { ...room.revealed, [id]: cards },
  };
}

function guestsFlagged(room, flag) {
  return room.seats.length >= 2 && room.seats.every((seat) => seat.id === room.hostId || flag[seat.id]);
}

export function allReady(room) {
  return room.phase === "lobby" && guestsFlagged(room, room.ready);
}

export function allReplay(room) {
  return room.phase === "result" && guestsFlagged(room, room.replay);
}

export function allFlipped(room) {
  const playing = room.seats.filter((seat) => seat.inHand);
  return playing.length >= 2 && playing.every((seat) => room.flipped[seat.id]);
}

export function beginRound(room) {
  return {
    ...room,
    handId: room.handId + 1,
    phase: "shuffling",
    seats: room.seats.map((seat) => ({ ...seat, inHand: true })),
    ready: {},
    flipped: {},
    replay: {},
    revealed: {},
    dealt: {},
    pulseSeatId: null,
    result: null,
    resultAt: null,
  };
}

export function dealTo(room, id) {
  return {
    ...room,
    phase: "dealing",
    dealt: { ...room.dealt, [id]: (room.dealt[id] || 0) + 1 },
    pulseSeatId: id,
  };
}

export function cancelRound(room) {
  return {
    ...room,
    handId: room.handId + 1,
    phase: "lobby",
    seats: room.seats.map((seat) => ({ ...seat, inHand: true })),
    ready: {},
    flipped: {},
    replay: {},
    revealed: {},
    dealt: {},
    pulseSeatId: null,
    result: null,
    resultAt: null,
  };
}

export function finishHand(room, judged, scores, deck = null) {
  const stats = { ...room.stats };
  const players = dealOrder(room)
    .filter((seat) => seat.inHand)
    .map((seat) => {
      const prev = stats[seat.id];
      const outcome = judged.outcomes[seat.id];
      stats[seat.id] = {
        hands: prev.hands + 1,
        wins: prev.wins + (outcome === "win" || outcome === "draw" ? 1 : 0),
        draws: prev.draws + (outcome === "draw" ? 1 : 0),
        losses: prev.losses + (outcome === "loss" ? 1 : 0),
      };
      const cards = room.revealed[seat.id].map((card) => ({ ...card }));
      return {
        name: seat.name,
        place: seat.place,
        score: scores[seat.id],
        baCao: Boolean(judged.baCao && judged.topIds.includes(seat.id)),
        outcome,
        cards,
      };
    });
  const solo = judged.topIds.length === 1;
  const winner = solo ? players.find((player) => player.outcome === "win") : null;
  const deckSnap = Array.isArray(deck)
    ? deck.map((card) => ({ rank: card.rank, suit: card.suit }))
    : [];
  return {
    ...room,
    phase: "result",
    dealt: {},
    pulseSeatId: null,
    ready: {},
    resultAt: Date.now(),
    result: {
      scores,
      best: judged.best,
      topIds: judged.topIds,
      outcomes: judged.outcomes,
      baCao: Boolean(judged.baCao),
    },
    history: [
      ...(room.history || []),
      {
        handId: room.handId,
        draw: !solo,
        baCao: Boolean(judged.baCao),
        winnerName: winner ? winner.name : "",
        winnerCards: winner ? winner.cards : [],
        players,
        deck: deckSnap,
      },
    ],
    stats,
  };
}
