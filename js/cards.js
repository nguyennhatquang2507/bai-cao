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

export function judgeTable(scores) {
  const ids = Object.keys(scores);
  const best = Math.max(...ids.map((id) => scores[id]));
  const topIds = ids.filter((id) => scores[id] === best);
  const solo = topIds.length === 1;
  const outcomes = {};
  for (const id of ids) {
    outcomes[id] = scores[id] !== best ? "loss" : solo ? "win" : "draw";
  }
  return { best, topIds, outcomes };
}
