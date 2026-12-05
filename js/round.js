export function cleanName(raw) {
  if (typeof raw !== "string") return null;
  const name = raw.normalize("NFC").trim().replace(/\s+/g, " ");
  if ([...name].length < 1 || [...name].length > 16) return null;
  return name;
}

function blankStats() {
  return { hands: 0, wins: 0, draws: 0, losses: 0 };
}

function omit(source, id) {
  const next = { ...source };
  delete next[id];
  return next;
}

export function createRoom(player) {
  return {
    seq: 0,
    handId: 0,
    phase: "lobby",
    seats: [{ id: player.id, name: player.name, inHand: true }],
    ready: {},
    flipped: {},
    replay: {},
    revealed: {},
    dealt: {},
    pulseSeatId: null,
    result: null,
    stats: { [player.id]: blankStats() },
  };
}

export function acceptSnapshot(previous, incoming) {
  if (!incoming || typeof incoming.seq !== "number") return previous;
  if (previous && incoming.seq <= previous.seq) return previous;
  return incoming;
}

export function addSeat(room, player) {
  if (room.seats.some((seat) => seat.id === player.id)) return room;
  if (room.seats.length >= 8) return room;
  return {
    ...room,
    seats: [
      ...room.seats,
      { id: player.id, name: player.name, inHand: room.phase === "lobby" },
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

export function moveSeat(room, id, direction) {
  if (room.phase !== "lobby" && room.phase !== "result") return room;
  const index = room.seats.findIndex((seat) => seat.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= room.seats.length) return room;
  const seats = room.seats.slice();
  [seats[index], seats[target]] = [seats[target], seats[index]];
  return { ...room, seats };
}

export function markReady(room, id) {
  if (room.phase !== "lobby" || room.ready[id]) return room;
  return { ...room, ready: { ...room.ready, [id]: true } };
}

export function markReplay(room, id) {
  if (room.phase !== "result" || room.replay[id]) return room;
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

export function allReady(room) {
  return room.phase === "lobby" && room.seats.length >= 2 && room.seats.every((seat) => room.ready[seat.id]);
}

export function allReplay(room) {
  return room.phase === "result" && room.seats.length >= 2 && room.seats.every((seat) => room.replay[seat.id]);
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
  };
}

export function finishHand(room, judged, scores) {
  const stats = { ...room.stats };
  for (const seat of room.seats) {
    if (!seat.inHand) continue;
    const prev = stats[seat.id];
    const outcome = judged.outcomes[seat.id];
    stats[seat.id] = {
      hands: prev.hands + 1,
      wins: prev.wins + (outcome === "win" ? 1 : 0),
      draws: prev.draws + (outcome === "draw" ? 1 : 0),
      losses: prev.losses + (outcome === "loss" ? 1 : 0),
    };
  }
  return {
    ...room,
    phase: "result",
    revealed: {},
    dealt: {},
    pulseSeatId: null,
    ready: {},
    result: { scores, best: judged.best, topIds: judged.topIds, outcomes: judged.outcomes },
    stats,
  };
}
