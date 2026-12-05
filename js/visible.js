function nameOf(room, id) {
  return room.seats.find((seat) => seat.id === id)?.name || "Người chơi";
}

function joinNames(names) {
  if (names.length <= 1) return names[0] || "";
  if (names.length === 2) return `${names[0]} và ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} và ${names.at(-1)}`;
}

function banner(room) {
  const names = room.result.topIds.map((id) => nameOf(room, id));
  const playing = room.seats.filter((seat) => room.result.outcomes[seat.id]).length;
  if (room.result.topIds.length === playing && playing > 1) {
    return `Cả bàn hòa với ${room.result.best} điểm.`;
  }
  if (room.result.topIds.length === 1) {
    return `${names[0]} thắng hiệp này với ${room.result.best} điểm.`;
  }
  return `${joinNames(names)} hòa với ${room.result.best} điểm.`;
}

function scoresLine(room) {
  return room.seats
    .filter((seat) => room.result.scores[seat.id] !== undefined)
    .map((seat) => `${seat.name} ${room.result.scores[seat.id]}`)
    .join(" · ");
}

function statusText(room, myId) {
  const me = room.seats.find((seat) => seat.id === myId);
  if (room.phase === "lobby") {
    if (room.seats.length < 2) return "Chờ thêm người. Cần ít nhất 2 người.";
    const ready = room.seats.filter((seat) => room.ready[seat.id]).length;
    return `Sẵn sàng ${ready}/${room.seats.length}. Đủ người bấm thì xào bài.`;
  }
  if (room.phase === "shuffling") return "Đang xào bài.";
  if (room.phase === "dealing") return "Đang chia bài.";
  if (room.phase === "play") {
    if (!me?.inHand) return "Bạn vào giữa hiệp. Chờ hiệp sau.";
    if (room.flipped[myId]) return "Đã lật. Chờ người khác.";
    return "Xem bài của mình, rồi lật khi muốn.";
  }
  if (!me?.inHand) return "Bấm Chơi lại để vào hiệp sau.";
  const replay = room.seats.filter((seat) => room.replay[seat.id]).length;
  return `Chơi lại ${replay}/${room.seats.length}. Đủ người bấm thì xào hiệp mới.`;
}

export function toVisible({ room, myId, myCards, looked, isHost, lookPending, notice }) {
  const me = room.seats.find((seat) => seat.id === myId);
  const inHand = Boolean(me?.inHand);
  let action = null;
  if (room.phase === "lobby") action = room.ready[myId] ? "ready-done" : "ready";
  else if (room.phase === "play" && inHand) {
    if (!looked) action = lookPending ? "look-pending" : "look";
    else if (!room.flipped[myId]) action = "flip";
    else action = "flip-done";
  } else if (room.phase === "result") action = room.replay[myId] ? "replay-done" : "replay";

  const seats = room.seats.map((seat) => {
    const revealed = room.revealed[seat.id];
    let cards = [];
    if (room.phase !== "lobby" && room.phase !== "result") {
      if (revealed) cards = revealed.map((card) => ({ ...card, up: true }));
      else cards = Array.from({ length: room.dealt[seat.id] || 0 }, () => ({ up: false }));
    }
    return {
      id: seat.id,
      name: seat.name,
      isMe: seat.id === myId,
      inHand: seat.inHand,
      ready: Boolean(room.ready[seat.id]),
      cards,
      fresh: room.pulseSeatId === seat.id,
      score: room.result?.scores?.[seat.id] ?? null,
      outcome: room.result?.outcomes?.[seat.id] ?? null,
      stats: room.stats[seat.id] || { hands: 0, wins: 0, draws: 0, losses: 0 },
    };
  });

  let myHand = [];
  if (inHand && (room.phase === "dealing" || room.phase === "play")) {
    if (room.phase === "play" && looked && myCards) myHand = myCards.map((card) => ({ ...card, up: true }));
    else {
      const count = room.phase === "play" ? 3 : room.dealt[myId] || 0;
      myHand = Array.from({ length: count }, () => ({ up: false }));
    }
  }

  return {
    phase: room.phase,
    isHost,
    seats,
    myHand,
    action,
    notice: notice || "",
    status: statusText(room, myId),
    banner: room.result ? banner(room) : "",
    scoresLine: room.result ? scoresLine(room) : "",
    canReorder: isHost && (room.phase === "lobby" || room.phase === "result"),
    shuffling: room.phase === "shuffling",
  };
}
