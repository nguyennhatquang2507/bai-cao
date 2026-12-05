const SUIT = { spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" };
const ACTION = {
  ready: "Sẵn sàng",
  look: "Xem bài",
  flip: "Lật bài",
  replay: "Chơi lại",
};
const OUTCOME = { win: "Thắng", draw: "Hòa", loss: "Thua" };

function cardFace(card, large, fresh) {
  const el = document.createElement("div");
  el.className = `card${card.up ? " is-up" : " is-down"}${large ? " is-large" : ""}${fresh ? " is-fresh" : ""}`;
  if (!card.up) return el;
  el.dataset.suit = card.suit;
  const corner = document.createElement("div");
  corner.className = "corner";
  corner.textContent = card.rank;
  const pip = document.createElement("div");
  pip.className = "pip";
  pip.textContent = SUIT[card.suit] || "";
  el.append(corner, pip);
  return el;
}

function handRow(cards, { large, freshLast }) {
  const row = document.createElement("div");
  row.className = large ? "my-hand" : "mini-cards";
  cards.forEach((card, index) => {
    row.append(cardFace(card, large, freshLast && index === cards.length - 1));
  });
  return row;
}

export function createTableView(root, { code, link, onAction, onMove }) {
  const screen = document.createElement("section");
  screen.className = "table-screen";
  const top = document.createElement("header");
  top.className = "topbar";
  const codeLine = document.createElement("div");
  codeLine.className = "code-line";
  const label = document.createElement("p");
  label.textContent = "Mã phòng ";
  const strong = document.createElement("strong");
  strong.textContent = code;
  label.append(strong);
  const copyCode = document.createElement("button");
  copyCode.type = "button";
  copyCode.textContent = "Copy mã";
  const copyLink = document.createElement("button");
  copyLink.type = "button";
  copyLink.textContent = "Copy link";
  const hidden = document.createElement("input");
  hidden.className = "copy-field";
  hidden.readOnly = true;
  hidden.value = link;
  codeLine.append(label, copyCode, copyLink, hidden);
  const hostHint = document.createElement("p");
  hostHint.className = "hint";
  top.append(codeLine, hostHint);

  const status = document.createElement("p");
  status.className = "status";
  status.setAttribute("role", "status");
  const banner = document.createElement("div");
  banner.className = "banner";
  banner.hidden = true;
  const felt = document.createElement("div");
  felt.className = "felt";
  const deckWrap = document.createElement("div");
  deckWrap.className = "deck-wrap";
  const deck = document.createElement("div");
  deck.className = "deck";
  for (let index = 0; index < 3; index += 1) deck.append(cardFace({ up: false }, false, false));
  deckWrap.append(deck);
  const seats = document.createElement("div");
  seats.className = "seats";
  felt.append(deckWrap, seats);

  const bar = document.createElement("div");
  bar.className = "action-bar";
  const myHand = document.createElement("div");
  const action = document.createElement("button");
  action.type = "button";
  action.className = "primary";
  const toast = document.createElement("p");
  toast.className = "toast";
  bar.append(myHand, action, toast);
  screen.append(top, status, banner, felt, bar);

  async function copy(value, okText) {
    hidden.value = value;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      hidden.select();
      document.execCommand("copy");
    }
    toast.textContent = okText;
  }

  copyCode.addEventListener("click", () => copy(code, "Đã copy mã."));
  copyLink.addEventListener("click", () => copy(link, "Đã copy link."));
  action.addEventListener("click", () => {
    const name = action.dataset.action;
    if (name) onAction(name);
  });

  function render(model) {
    if (!screen.isConnected) root.replaceChildren(screen);
    hostHint.textContent = model.isHost
      ? `Bạn là chủ phòng · ${model.seats.length}/8. Giữ màn hình mở.`
      : `${model.seats.length}/8 người`;
    status.textContent = model.notice || model.status;
    banner.hidden = !model.banner;
    banner.replaceChildren();
    if (model.banner) {
      const title = document.createElement("strong");
      title.textContent = model.banner;
      const scores = document.createElement("p");
      scores.className = "score-line";
      scores.textContent = model.scoresLine;
      banner.append(title, scores);
    }
    deck.classList.toggle("is-shuffling", model.shuffling);
    seats.replaceChildren();
    for (const [index, seat] of model.seats.entries()) {
      const article = document.createElement("article");
      article.className = seat.isMe ? "seat is-me" : "seat";
      const head = document.createElement("div");
      head.className = "seat-head";
      const name = document.createElement("strong");
      name.textContent = seat.isMe ? `${seat.name} (bạn)` : seat.name;
      const mark = document.createElement("span");
      if (model.phase === "lobby") mark.textContent = seat.ready ? "Đã sẵn sàng" : "Chưa sẵn sàng";
      else if (model.phase === "result" && seat.outcome) mark.textContent = OUTCOME[seat.outcome];
      else if (!seat.inHand) mark.textContent = "Chờ hiệp sau";
      else if (seat.score !== null) mark.textContent = `${seat.score} điểm`;
      head.append(name, mark);
      const meta = document.createElement("p");
      meta.className = "meta";
      meta.textContent = `${seat.stats.hands} hiệp · ${seat.stats.wins} thắng · ${seat.stats.draws} hòa · ${seat.stats.losses} thua`;
      article.append(head, handRow(seat.cards, { large: false, freshLast: seat.fresh }), meta);
      if (model.canReorder) {
        const actions = document.createElement("div");
        actions.className = "seat-actions";
        const up = document.createElement("button");
        up.type = "button";
        up.textContent = "Lên";
        up.disabled = index === 0;
        up.addEventListener("click", () => onMove(seat.id, -1));
        const down = document.createElement("button");
        down.type = "button";
        down.textContent = "Xuống";
        down.disabled = index === model.seats.length - 1;
        down.addEventListener("click", () => onMove(seat.id, 1));
        actions.append(up, down);
        article.append(actions);
      }
      seats.append(article);
    }
    myHand.replaceChildren(handRow(model.myHand, { large: true, freshLast: false }));
    const label = ACTION[model.action];
    const doneText = {
      "ready-done": "Đã sẵn sàng",
      "flip-done": "Đã lật",
      "replay-done": "Đã bấm chơi lại",
      "look-pending": "Đang lấy bài...",
    }[model.action];
    action.hidden = !label && !doneText;
    action.disabled = Boolean(doneText);
    action.dataset.action = label ? model.action : "";
    action.textContent = doneText || label || "";
  }

  function renderWaiting() {
    if (!screen.isConnected) root.replaceChildren(screen);
    status.textContent = "Đang vào phòng...";
    banner.hidden = true;
    seats.replaceChildren();
    myHand.replaceChildren();
    action.hidden = true;
  }

  return { render, renderWaiting };
}
