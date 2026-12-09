import { handLabel } from "./cards.js";
import { createPrivateHand } from "./view-private-hand.js?v=20261209-review-actions5";
import { animateDeal } from "./card-canvas.js";
import { buttonIcon, createRoomCluster, iconButton, labelButton, openPopup, styleButton } from "./shared/index.js";

const SUIT = { spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" };
const ACTION = {
  ready: "Sẵn sàng",
  deal: "Chia bài",
  look: "Tiếp tục nặn bài",
  flip: "Khui bài",
  replay: "Sẵn sàng",
  "replay-locked": "Sẵn sàng",
};
const ROUND_FEEDBACK = {
  win: { label: "Thắng!", icon: "trophy" },
  loss: { label: "Thua", icon: "sad" },
  draw: { label: "Hòa", icon: "draw" },
};

function playerLabel(player) {
  return handLabel(player.cards, player.score);
}

function hostCrown(className = "seat-crown") {
  const crown = document.createElement("span");
  crown.className = className;
  crown.setAttribute("aria-hidden", "true");
  crown.innerHTML = `<svg viewBox="0 0 24 16" width="14" height="10" aria-hidden="true"><path fill="currentColor" d="M2 14h20l-1.5-8-4.5 4L12 2 8 10 3.5 6 2 14zm1.2 1.5h17.6V16H3.2z"/></svg>`;
  return crown;
}

const DECK_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="11" height="15" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="7.5" y="2.5" width="11" height="15" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="11" y="1" width="11" height="15" rx="1.4" fill="currentColor" stroke="currentColor" stroke-width="1.2" opacity="0.22"/></svg>`;

function historyWinnerNames(entry) {
  if (!entry.draw) return entry.winnerName || "";
  const names = (entry.players || [])
    .filter((player) => player.outcome === "draw")
    .sort((a, b) => (a.place || 0) - (b.place || 0))
    .map((player) => player.name)
    .filter(Boolean);
  return names.join(", ");
}

function historyLine(entry, handNumber) {
  return `${handNumber} · ${historyWinnerNames(entry)}`;
}

function historyPlayers(entry) {
  return entry.players.slice().sort((a, b) => (a.place || 0) - (b.place || 0));
}

const PLACES = [1, 2, 3, 8, 4, 7, 6, 5];
function cardFace(card, fresh, large) {
  const el = document.createElement("div");
  el.className = `card${card.up ? " is-up" : " is-down"}${fresh ? " is-fresh" : ""}${large ? " is-large" : ""}`;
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

function handRow(cards, freshLast, large) {
  const row = document.createElement("div");
  row.className = large ? "mini-cards is-large" : "mini-cards";
  cards.forEach((card, index) => {
    row.append(cardFace(card, freshLast && index === cards.length - 1, large));
  });
  return row;
}

export function createTableView(root, { code, onAction, onMoveTo, onKick, onPeek, onPrepareHand }) {
  let historyOpen = false;
  let lastModel = null;
  let pendingPlay = null;
  let feedbackHand = null;
  let feedbackTimer = 0;
  let animatedResultHand = null;
  let autoOpenedHand = null;
  let focusOwnSeatAfterMove = false;
  let detailId = null;
  let overlayMode = null;
  let kickId = null;
  let kickGuard = 0;
  let activePopup = null;

  const screen = document.createElement("section");
  screen.className = "table-screen";
  const privateHand = createPrivateHand({
    renderCard: (card) => cardFace(card, false, true),
    onPeek,
    onPrepareHand,
    onReveal: () => onAction("flip"),
  });
  const top = document.createElement("header");
  top.className = "topbar";
  const round = document.createElement("p");
  round.className = "table-round";
  const codeLine = document.createElement("div");
  codeLine.className = "code-line";
  const tools = document.createElement("div");
  tools.className = "code-tools";
  const historyButton = document.createElement("button");
  historyButton.type = "button";
  iconButton(historyButton, "Lịch sử", "history");
  const redDeck = document.createElement("button");
  redDeck.type = "button";
  redDeck.className = "red-deck icon-button";
  redDeck.setAttribute("aria-label", "Lưng bài đỏ");
  redDeck.innerHTML = DECK_ICON;
  const deckColorKey = "bai-cao-card-back";
  function setRedDeck(red) {
    screen.dataset.deckColor = red ? "red" : "green";
    redDeck.title = red ? "Đổi sang lưng bài xanh" : "Đổi sang lưng bài đỏ";
    redDeck.setAttribute("aria-pressed", String(red));
  }
  try {
    setRedDeck(localStorage.getItem(deckColorKey) === "red");
  } catch {
    setRedDeck(false);
  }
  redDeck.addEventListener("click", () => {
    const red = screen.dataset.deckColor !== "red";
    setRedDeck(red);
    try {
      localStorage.setItem(deckColorKey, screen.dataset.deckColor);
    } catch {
      // The choice still applies to this table when storage is unavailable.
    }
  });
  tools.append(redDeck, historyButton);
  codeLine.append(createRoomCluster(code), tools);
  top.append(round, codeLine);

  const status = document.createElement("p");
  status.className = "status";
  status.setAttribute("role", "status");
  status.hidden = true;
  const felt = document.createElement("div");
  felt.className = "felt";
  const board = document.createElement("div");
  board.className = "board";
  const history = document.createElement("div");
  history.className = "history";
  history.hidden = true;
  const mobileHand = document.createElement("section");
  mobileHand.className = "mobile-hand";
  mobileHand.hidden = true;
  mobileHand.setAttribute("aria-label", "Bài của bạn");
  const handHeading = document.createElement("div");
  handHeading.className = "mobile-hand-label";
  const handTitle = document.createElement("strong");
  handTitle.textContent = "Bài của bạn";
  const handProgress = document.createElement("span");
  handHeading.append(handTitle, handProgress);
  const handCards = document.createElement("div");
  handCards.className = "mobile-hand-cards";
  for (let index = 0; index < 3; index += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", `Xem riêng lá ${index + 1}`);
    const cover = cardFace({ up: false }, false, false);
    cover.setAttribute("aria-hidden", "true");
    const number = document.createElement("span");
    number.textContent = String(index + 1);
    button.append(cover, number);
    button.addEventListener("click", () => privateHand.open(index));
    handCards.append(button);
  }
  mobileHand.append(handHeading, handCards);
  const roundFeedback = document.createElement("div");
  roundFeedback.className = "round-feedback";
  roundFeedback.setAttribute("role", "status");
  felt.append(board, mobileHand, history, roundFeedback);

  const bar = document.createElement("div");
  bar.className = "action-bar";
  const action = document.createElement("button");
  action.type = "button";
  action.className = "primary";
  bar.append(action);
  screen.append(top, felt, status, bar, privateHand.element);

  function clearPopupState() {
    activePopup = null;
    overlayMode = null;
    detailId = null;
    kickId = null;
  }

  function closeOverlay() {
    const popup = activePopup;
    clearPopupState();
    popup?.close();
  }

  function openTablePopup({ title, body, sheetClass = "", mode, allowOutsideClose }) {
    if (activePopup) {
      const prev = activePopup;
      clearPopupState();
      prev.close();
    }
    overlayMode = mode;
    activePopup = openPopup({
      title,
      body,
      sheetClass,
      allowOutsideClose,
      onClose: clearPopupState,
    });
    return activePopup;
  }

  function confirmKick(seat) {
    kickId = seat.id;
    kickGuard = Date.now();
    detailId = null;
    const choice = document.createElement("label");
    choice.className = "kick-choice";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = true;
    const text = document.createElement("span");
    text.textContent = "Ngăn người này vào lại";
    choice.append(box, text);
    const yes = document.createElement("button");
    yes.type = "button";
    yes.className = "kick-go";
    styleButton(yes, { tone: "red", shape: "wide" });
    labelButton(yes, "Mời ra", "exit");
    yes.addEventListener("click", () => {
      onKick(seat.id, box.checked);
      closeOverlay();
    });
    const no = document.createElement("button");
    no.type = "button";
    styleButton(no, { tone: "green", shape: "wide" });
    labelButton(no, "Hủy", "back");
    no.addEventListener("click", () => closeOverlay());
    openTablePopup({
      title: `Mời ${seat.name} ra khỏi phòng?`,
      body: [choice, yes, no],
      mode: "kick",
      allowOutsideClose: () => Date.now() - kickGuard >= 400,
    });
  }

  function confirmMoveTo(place) {
    const yes = document.createElement("button");
    yes.type = "button";
    styleButton(yes, { tone: "green", shape: "wide" });
    labelButton(yes, "Có", "check");
    yes.addEventListener("click", () => {
      closeOverlay();
      focusOwnSeatAfterMove = true;
      onMoveTo(place);
    });
    const no = document.createElement("button");
    no.type = "button";
    styleButton(no, { tone: "white", shape: "wide" });
    labelButton(no, "Không", "close");
    no.addEventListener("click", () => closeOverlay());
    const actions = document.createElement("div");
    actions.className = "move-confirm-actions";
    actions.append(yes, no);
    openTablePopup({
      title: "Bạn muốn đổi vị trí?",
      body: actions,
      sheetClass: "is-move-confirm",
      mode: "move",
    });
  }

  function detailTitle(seat) {
    const title = document.createElement("span");
    title.className = "detail-name";
    if (seat.isHostSeat) title.append(hostCrown("detail-crown"));
    title.append(document.createTextNode(seat.name));
    return title;
  }

  function detailBody(seat) {
    const nodes = [];
    const wins = document.createElement("p");
    wins.textContent = `Thắng: ${seat.wins}`;
    nodes.push(wins);
    if (seat.label && !seat.replayed) {
      const score = document.createElement("p");
      score.textContent = seat.label;
      nodes.push(score);
    }
    if (seat.publicCards.length > 0) nodes.push(handRow(seat.publicCards, false, true));
    if (lastModel?.canMoveSeat && onKick && !seat.isMe) {
      const kick = document.createElement("button");
      kick.type = "button";
      kick.className = "detail-kick";
      styleButton(kick, { tone: "red", shape: "wide" });
      labelButton(kick, "Mời ra", "exit");
      kick.addEventListener("click", (event) => {
        event.stopPropagation();
        confirmKick(seat);
      });
      nodes.push(kick);
    }
    return nodes;
  }

  function fillDetail(seat) {
    detailId = seat.id;
    if (overlayMode === "detail" && activePopup) {
      activePopup.setTitle(detailTitle(seat));
      activePopup.setBody(detailBody(seat));
      return;
    }
    openTablePopup({
      title: detailTitle(seat),
      body: detailBody(seat),
      mode: "detail",
    });
  }

  historyButton.addEventListener("click", () => {
    historyOpen = !historyOpen;
    if (!historyOpen && overlayMode === "history") closeOverlay();
    if (lastModel) render(lastModel);
  });
  action.addEventListener("click", () => {
    const name = action.dataset.action;
    if (name === "look") privateHand.open();
    else if (name) onAction(name);
  });

  function showHistory(entry, handNumber) {
    detailId = null;
    kickId = null;

    function paintPlayers() {
      const nodes = [];
      if (entry.deck?.length) {
        const head = document.createElement("div");
        head.className = "history-detail-head";
        const deckBtn = document.createElement("button");
        deckBtn.type = "button";
        styleButton(deckBtn, { tone: "yellow", shape: "square" });
        deckBtn.classList.add("history-deck-btn");
        deckBtn.setAttribute("aria-label", "Xem bộ bài đã xào");
        deckBtn.innerHTML = DECK_ICON;
        deckBtn.addEventListener("click", paintDeck);
        head.append(deckBtn);
        nodes.push(head);
      }
      const list = document.createElement("div");
      list.className = "history-list";
      for (const player of historyPlayers(entry)) {
        const row = document.createElement("article");
        row.className = "history-player";
        const name = document.createElement("strong");
        name.textContent = `${player.name} · ${playerLabel(player)}`;
        row.append(name, handRow(player.cards.map((card) => ({ ...card, up: true })), false));
        list.append(row);
      }
      nodes.push(list);
      if (overlayMode === "history" && activePopup) {
        activePopup.setTitle(historyLine(entry, handNumber));
        activePopup.setBody(nodes);
        return;
      }
      openTablePopup({
        title: historyLine(entry, handNumber),
        body: nodes,
        sheetClass: "is-history",
        mode: "history",
      });
    }

    function paintDeck() {
      if (!activePopup || overlayMode !== "history") return;
      const head = document.createElement("div");
      head.className = "history-detail-head";
      const back = document.createElement("button");
      back.type = "button";
      styleButton(back, { tone: "white", shape: "square" });
      back.classList.add("history-deck-back");
      back.setAttribute("aria-label", "Quay lại chi tiết hiệp");
      back.innerHTML = chevronIcon("left");
      back.addEventListener("click", paintPlayers);
      head.append(back);
      const hint = document.createElement("p");
      hint.className = "history-deck-hint";
      hint.textContent = "Thứ tự từ trên xuống: lá đầu chia trước, theo chỗ ngồi 1 → 8, mỗi vòng một lá, đủ 3 vòng.";
      const grid = document.createElement("div");
      grid.className = "history-deck-grid";
      entry.deck.forEach((card, index) => {
        const cell = document.createElement("div");
        cell.className = "history-deck-card";
        const num = document.createElement("span");
        num.textContent = String(index + 1);
        cell.append(num, cardFace({ ...card, up: true }, false, false));
        grid.append(cell);
      });
      activePopup.setTitle("Bộ bài đã xào");
      activePopup.setBody([head, hint, grid]);
    }

    paintPlayers();
  }

  function fillHistory(model) {
    history.replaceChildren();
    const list = document.createElement("div");
    list.className = "history-list";
    if (model.history.length === 0) {
      const empty = document.createElement("button");
      empty.type = "button";
      empty.className = "history-row";
      empty.disabled = true;
      const text = document.createElement("span");
      text.textContent = "Chưa có lịch sử trận đấu";
      empty.append(text);
      list.append(empty);
      history.append(list);
      return;
    }
    model.history.forEach((item, index) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "history-row";
      const handNumber = model.history.length - index;
      const text = document.createElement("span");
      text.textContent = historyLine(item, handNumber);
      row.append(text);
      if (!item.draw) row.append(handRow(item.winnerCards.map((card) => ({ ...card, up: true })), false));
      row.addEventListener("click", () => showHistory(item, handNumber));
      list.append(row);
    });
    history.append(list);
  }

  function clearRoundFeedback() {
    if (!roundFeedback.hasAttribute("data-outcome")) return;
    clearTimeout(feedbackTimer);
    roundFeedback.removeAttribute("data-outcome");
    roundFeedback.replaceChildren();
  }

  function showRoundFeedback(model, player) {
    if (model.phase !== "result" || player?.replayed) {
      clearRoundFeedback();
      return;
    }
    const feedback = ROUND_FEEDBACK[player?.outcome];
    if (!feedback || feedbackHand === model.handId) return;
    feedbackHand = model.handId;
    roundFeedback.dataset.outcome = player.outcome;
    roundFeedback.innerHTML = buttonIcon(feedback.icon);
    roundFeedback.append(document.createTextNode(feedback.label));
    feedbackTimer = setTimeout(clearRoundFeedback, 2400);
  }

  function render(model) {
    if (pendingPlay && model === lastModel) model = pendingPlay;
    if (model.phase === "play" && lastModel?.phase === "dealing"
      && model.handId === lastModel.handId && board.querySelector(".deal-canvas")) {
      pendingPlay = model;
      return;
    }
    pendingPlay = null;
    const previousModel = lastModel;
    const focusedKey = focusOwnSeatAfterMove
      ? `seat-${model.seats.find((seat) => seat.isMe)?.id}`
      : board.contains(document.activeElement) ? document.activeElement.dataset.focusKey : null;
    focusOwnSeatAfterMove = false;
    lastModel = model;
    if (!screen.isConnected) root.replaceChildren(screen);
    const roundNumber = Math.max(1, model.history.length + (model.phase === "result" ? 0 : 1));
    round.textContent = `Ván ${String(roundNumber).padStart(2, "0")}`;
    const lobbyStatus = model.action === "ready" ? "Bấm Sẵn sàng để bắt đầu."
      : model.canDeal ? "Khách đã sẵn sàng. Có thể chia bài."
      : "Đang chờ cả bàn bắt đầu.";
    status.textContent = model.notice || (model.phase === "lobby" ? lobbyStatus : "");
    status.hidden = false;
    historyButton.setAttribute("aria-pressed", String(historyOpen));
    historyButton.title = historyOpen ? "Đóng lịch sử" : "Lịch sử";
    history.hidden = !historyOpen;
    board.hidden = historyOpen;
    board.dataset.phase = model.phase;
    if (historyOpen) fillHistory(model);
    const mine = model.seats.find((seat) => seat.isMe);
    felt.classList.toggle("has-hand-space", !historyOpen && Boolean(mine?.inHand)
      && ["shuffling", "dealing", "play"].includes(model.phase));
    privateHand.update(model, mine?.hand, roundNumber);
    showRoundFeedback(model, mine);
    mobileHand.hidden = historyOpen || model.phase !== "play" || model.action === "flip-done" || mine?.hand.length !== 3;
    if (!mobileHand.hidden) {
      handProgress.textContent = `${model.peeked.filter(Boolean).length}/3 đã xem`;
    }
    board.replaceChildren();
    const animateResult = model.phase === "result" && animatedResultHand !== model.handId;
    if (animateResult) animatedResultHand = model.handId;
    const byPlace = new Map(model.seats.map((seat) => [seat.place, seat]));
    for (const place of PLACES) {
      const seat = byPlace.get(place);
      const cell = document.createElement("article");
      const waiting = model.phase === "lobby" || model.phase === "result";
      const readySeat = waiting && seat && ((model.phase === "lobby" && seat.ready) || seat.replayed);
      const resultSeat = waiting && seat && model.phase === "result" && !seat.replayed ? seat.outcome : "";
      const isWinner = resultSeat === "win" || resultSeat === "draw";
      const border = readySeat ? " is-ready" : isWinner ? " is-win" : "";
      cell.className = `seat place-${place}${seat?.isMe ? " is-me" : ""}${seat?.isHostSeat ? " is-host" : ""}${border}`;
      if (resultSeat) {
        cell.dataset.outcome = resultSeat;
        if (animateResult) cell.classList.add("result-enter");
      }
      if (!seat) {
        cell.classList.add("is-empty");
        const empty = document.createElement("span");
        empty.className = "empty-seat-label";
        empty.textContent = model.canMoveSeat ? "Chuyển đến đây" : "Chỗ trống";
        if (model.canMoveSeat) {
          cell.classList.add("is-movable");
          cell.tabIndex = 0;
          cell.dataset.focusKey = `move-to-${place}`;
          cell.setAttribute("role", "button");
          cell.setAttribute("aria-label", `Chuyển chỗ của bạn đến vị trí ${place}`);
          cell.addEventListener("click", () => confirmMoveTo(place));
          cell.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              confirmMoveTo(place);
            }
          });
        }
        cell.append(empty);
        board.append(cell);
        continue;
      }
      const seatAction = seat.isMe && ["ready", "replay", "replay-locked"].includes(model.action) ? model.action : "";
      const canRevealHere = seat.isMe && model.action === "flip" && seat.cards.length === 3;
      const head = document.createElement(seatAction || canRevealHere ? "button" : "div");
      if (seatAction || canRevealHere) head.type = "button";
      head.className = "seat-head";
      const name = document.createElement("strong");
      name.textContent = seat.name;
      const avatar = document.createElement("span");
      avatar.className = "seat-avatar";
      avatar.setAttribute("aria-hidden", "true");
      if (Number.isInteger(seat.avatar) && seat.avatar >= 1 && seat.avatar <= 8) {
        const picture = document.createElement("img");
        picture.src = `assets/images/avatars/avatar-${seat.avatar}.webp`;
        picture.alt = "";
        picture.draggable = false;
        avatar.append(picture);
      } else {
        avatar.textContent = Array.from(seat.name.trim())[0]?.toLocaleUpperCase("vi") || "♠";
      }
      if (seat.isHostSeat) avatar.append(hostCrown());
      if (readySeat) {
        const badge = document.createElement("span");
        badge.className = "avatar-ready";
        badge.textContent = "✓";
        avatar.append(badge);
      }
      head.append(avatar, name);
      const note = document.createElement("p");
      note.className = "meta";
      if (model.phase === "result") {
        if (!seat.replayed && seat.label) note.textContent = seat.label;
      } else if (!waiting && !seat.inHand) note.textContent = "Chờ hiệp sau";
      else if (seat.label) note.textContent = seat.label;
      if (readySeat) {
        note.classList.add("seat-ready-badge");
        note.textContent = "Đã sẵn sàng";
      }
      if (resultSeat) {
        const badge = document.createElement("span");
        badge.className = "seat-outcome";
        badge.textContent = { win: "Thắng", loss: "Thua", draw: "Hòa" }[resultSeat] || "";
        note.prepend(badge);
      }
      const previousSeat = previousModel?.handId === model.handId
        ? previousModel.seats.find((item) => item.id === seat.id)
        : null;
      const freshlyDealt = model.phase === "dealing" && seat.fresh && seat.cards.length > (previousSeat?.cards.length || 0);
      const cards = handRow(seat.cards, freshlyDealt);
      if (canRevealHere) {
        const revealButton = document.createElement("button");
        revealButton.type = "button";
        revealButton.className = "reveal-on-cards";
        revealButton.dataset.focusKey = `reveal-${seat.id}`;
        revealButton.setAttribute("aria-label", "Khui bài của bạn");
        revealButton.textContent = "Khui bài";
        revealButton.addEventListener("click", () => onAction("flip"));
        cards.append(revealButton);
      }
      cell.append(head, cards);
      if (note.textContent) cell.append(note);
      if (seatAction) {
        const seatButton = document.createElement("button");
        seatButton.type = "button";
        seatButton.className = "seat-ready-button";
        seatButton.disabled = seatAction === "replay-locked";
        seatButton.dataset.focusKey = `ready-${seat.id}`;
        labelButton(seatButton, ACTION.ready, "check");
        seatButton.addEventListener("click", () => onAction(seatAction));
        cell.append(seatButton);
      }
      const showDetail = () => {
        detailId = seat.id;
        fillDetail(seat);
      };
      const detailControl = seatAction || canRevealHere ? head : cell;
      detailControl.addEventListener("click", showDetail);
      {
        detailControl.tabIndex = 0;
        detailControl.dataset.focusKey = `seat-${seat.id}`;
        if (!seatAction && !canRevealHere) detailControl.setAttribute("role", "button");
        const outcomeLabel = { win: "Thắng", loss: "Thua", draw: "Hòa" }[resultSeat];
        detailControl.setAttribute("aria-label", `Chi tiết chỗ của ${seat.name}${outcomeLabel ? `, ${outcomeLabel}, ${seat.label || ""}` : ""}`);
        if (!seatAction && !canRevealHere) detailControl.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            showDetail();
          }
        });
      }
      board.append(cell);
    }
    const deckCell = document.createElement("div");
    deckCell.className = `deck-cell${model.shuffling ? " is-shuffling" : ""}`;
    const deck = document.createElement("div");
    deck.className = "deck";
    for (let index = 0; index < 3; index += 1) deck.append(cardFace({ up: false }, false, false));
    const deckLabel = document.createElement("span");
    deckLabel.className = "deck-label";
    deckLabel.textContent = "Bộ bài";
    if (model.canDeal) {
      const dealButton = document.createElement("button");
      dealButton.type = "button";
      dealButton.className = "deck-deal";
      dealButton.dataset.focusKey = "deal";
      dealButton.setAttribute("aria-label", ACTION.deal);
      deck.setAttribute("aria-hidden", "true");
      deckLabel.textContent = ACTION.deal;
      dealButton.append(deck, deckLabel);
      dealButton.addEventListener("click", () => onAction("deal"));
      deckCell.append(dealButton);
    } else {
      deckCell.append(deck, deckLabel);
    }
    board.append(deckCell);
    if (focusedKey) {
      const nextFocus = board.querySelector(`[data-focus-key="${CSS.escape(focusedKey)}"]`)
        || (focusedKey.startsWith("ready-") && board.querySelector(`[data-focus-key="${CSS.escape(focusedKey.replace("ready-", "seat-"))}"]`));
      nextFocus?.focus?.({ preventScroll: true });
    }
    const dealtCard = board.querySelector(".is-fresh");
    if (dealtCard && !historyOpen) animateDeal(board, deck, dealtCard, () => {
      if (pendingPlay) render(pendingPlay);
    });

    if (overlayMode === "kick" && kickId && !model.seats.some((item) => item.id === kickId)) closeOverlay();
    if (overlayMode !== "kick" && overlayMode !== "history" && detailId) {
      const seat = model.seats.find((item) => item.id === detailId);
      if (seat) fillDetail(seat);
      else closeOverlay();
    }

    const labelText = model.canDeal ? ACTION.deal : ACTION[model.action];
    const doneText = model.canDeal ? "" : {
      "ready-done": "Đã sẵn sàng",
      "flip-done": "Đã khui",
      "replay-done": "Đã sẵn sàng",
      "look-pending": "Đang lấy bài...",
    }[model.action];
    const locked = !model.canDeal && model.action === "replay-locked";
    const tone =
      model.action === "look" || model.action === "look-pending"
        ? "yellow"
        : model.action === "ready" ||
            model.action === "ready-done" ||
            model.action === "replay" ||
            model.action === "replay-done" ||
            model.action === "replay-locked"
          ? "white"
          : "green";
    styleButton(action, { tone, shape: "wide" });
    action.hidden = model.canDeal || ["ready", "ready-done", "replay", "replay-done", "replay-locked", "flip", "flip-done"].includes(model.action) || (!labelText && !doneText);
    action.disabled = Boolean(doneText) || locked;
    action.dataset.action = labelText && !doneText && !locked ? (model.canDeal ? "deal" : model.action) : "";
    const actionIcon = { look: "eye", "look-pending": "eye", flip: "reveal", "flip-done": "reveal" }[model.action] || "check";
    labelButton(action, doneText || labelText || "", actionIcon);
    action.classList.toggle("is-emphasized", !action.disabled);
    if (model.phase === "play" && mine?.inHand && mine.hand.length === 3 && autoOpenedHand !== model.handId) {
      autoOpenedHand = model.handId;
      queueMicrotask(() => {
        if (lastModel?.handId === model.handId && lastModel.phase === "play") privateHand.open();
      });
    }
  }

  function renderWaiting() {
    pendingPlay = null;
    clearRoundFeedback();
    if (!screen.isConnected) root.replaceChildren(screen);
    privateHand.update(null);
    round.textContent = "";
    mobileHand.hidden = true;
    felt.classList.remove("has-hand-space");
    status.hidden = false;
    status.textContent = "Đang vào phòng...";
    board.replaceChildren();
    history.hidden = true;
    action.hidden = true;
    closeOverlay();
  }

  return { render, renderWaiting };
}
