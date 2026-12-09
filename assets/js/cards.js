const SUITS = ["spades", "hearts", "diamonds", "clubs"];
const RANKS = [
  ["A", 1],
  ["2", 2],
  ["3", 3],
  ["4", 4],
  ["5", 5],
  ["6", 6],
  ["7", 7],
  ["8", 8],
  ["9", 9],
  ["10", 0],
  ["J", 0],
  ["Q", 0],
  ["K", 0],
];
const FACE = new Set(["J", "Q", "K"]);

export function createDeck() {
  const cards = [];
  for (const suit of SUITS) {
    for (const [rank, value] of RANKS) {
      cards.push({ id: `${suit}-${rank}`, suit, rank, value });
    }
  }
  return cards;
}

export function scoreHand(cards) {
  const total = cards.reduce((sum, card) => sum + card.value, 0);
  return total % 10;
}

export function isBaCao(cards) {
  return Boolean(cards?.length === 3 && cards.every((card) => FACE.has(card.rank)));
}

export function handLabel(cards, score) {
  if (isBaCao(cards)) return "Ba cào";
  if (score === 0) return "Bù";
  return `${score} nút`;
}

export function judgeHands(hands) {
  const ids = Object.keys(hands);
  const baCaoIds = ids.filter((id) => isBaCao(hands[id]));
  if (baCaoIds.length > 0) {
    const solo = baCaoIds.length === 1;
    const outcomes = {};
    for (const id of ids) {
      outcomes[id] = baCaoIds.includes(id) ? (solo ? "win" : "draw") : "loss";
    }
    return { best: null, topIds: baCaoIds, outcomes, baCao: true };
  }
  const scores = Object.fromEntries(ids.map((id) => [id, scoreHand(hands[id])]));
  const best = Math.max(...ids.map((id) => scores[id]));
  const topIds = ids.filter((id) => scores[id] === best);
  const solo = topIds.length === 1;
  const outcomes = {};
  for (const id of ids) {
    outcomes[id] = scores[id] !== best ? "loss" : solo ? "win" : "draw";
  }
  return { best, topIds, outcomes, baCao: false };
}
