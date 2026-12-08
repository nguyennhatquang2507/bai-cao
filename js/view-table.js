import { handLabel } from "./cards.js";
import { createPrivateHand } from "./view-private-hand.js";
import { animateDeal } from "./card-canvas.js";
import { buttonIcon, chevronIcon, createRoomCluster, iconButton, labelButton, openPopup, styleButton } from "./shared/index.js";

const SUIT = { spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" };
const ACTION = {
  ready: "Sẵn sàng",
  deal: "Chia bài",
  look: "Xem bài",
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
const MOVE = {
  1: [{ dir: "down", label: "Xuống", step: -1 }, { dir: "right", label: "Sang phải", step: 1 }],
  2: [{ dir: "left", label: "Sang trái", step: -1 }, { dir: "right", label: "Sang phải", step: 1 }],
  3: [{ dir: "left", label: "Sang trái", step: -1 }, { dir: "down", label: "Xuống", step: 1 }],
  4: [{ dir: "up", label: "Lên", step: -1 }, { dir: "down", label: "Xuống", step: 1 }],
  5: [{ dir: "left", label: "Sang trái", step: 1 }, { dir: "up", label: "Lên", step: -1 }],
  6: [{ dir: "left", label: "Sang trái", step: 1 }, { dir: "right", label: "Sang phải", step: -1 }],
  7: [{ dir: "up", label: "Lên", step: 1 }, { dir: "right", label: "Sang phải", step: -1 }],
  8: [{ dir: "down", label: "Xuống", step: -1 }, { dir: "up", label: "Lên", step: 1 }],
};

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

export function createTableView(root, { code, onAction, onMove, onKick, onPeek, onPrepareHand }) {
  let historyOpen = false;
  let lastModel = null;
  let pendingPlay = null;
  let feedbackHand = null;
  let feedbackTimer = 0;
  let reordering = false;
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
  const moveButton = document.createElement("button");
  moveButton.type = "button";
  iconButton(moveButton, "Đổi chỗ", "swap");
  moveButton.hidden = true;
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
  tools.append(redDeck, moveButton, historyButton);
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

  moveButton.addEventListener("click", () => {
    reordering = !reordering;
    detailId = null;
    if (overlayMode === "detail") closeOverlay();
    if (lastModel) render(lastModel);
  });
  historyButton.addEventListener("click", () => {
    historyOpen = !historyOpen;
    if (historyOpen) reordering = false;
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
    const focusedKey = board.contains(document.activeElement) ? document.activeElement.dataset.focusKey : null;
    lastModel = model;
    if (!model.canReorder) reordering = false;
    if (!screen.isConnected) root.replaceChildren(screen);
    const roundNumber = Math.max(1, model.history.length + (model.phase === "result" ? 0 : 1));
    round.textContent = `Ván ${String(roundNumber).padStart(2, "0")}`;
    const lobbyStatus = model.action === "ready" ? "Bấm Sẵn sàng tại chỗ của bạn."
      : model.canDeal ? "Khách đã sẵn sàng. Có thể chia bài."
      : "Đang chờ cả bàn bắt đầu.";
    status.textContent = model.notice || (model.phase === "lobby" ? lobbyStatus : "");
    status.hidden = false;
    if (historyOpen) reordering = false;
    moveButton.hidden = !model.canReorder || historyOpen;
    moveButton.setAttribute("aria-pressed", String(reordering));
    moveButton.title = reordering ? "Kết thúc đổi chỗ" : "Đổi chỗ";
    historyButton.setAttribute("aria-pressed", String(historyOpen));
    historyButton.title = historyOpen ? "Đóng lịch sử" : "Lịch sử";
    history.hidden = !historyOpen;
    board.hidden = historyOpen;
    board.dataset.phase = model.phase;
    board.classList.toggle("is-reordering", reordering);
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
      if (!seat) {
        cell.classList.add("is-empty");
        const empty = document.createElement("span");
        empty.className = "empty-seat-label";
        empty.textContent = "Chỗ trống";
        cell.append(empty);
        board.append(cell);
        continue;
      }
      if (seat.isHostSeat) cell.append(hostCrown());
      const canDealHere = seat.isMe && seat.isHostSeat && model.canDeal && !reordering;
      const seatAction = seat.isMe && !reordering
        && (canDealHere || ["ready", "replay", "replay-locked"].includes(model.action));
      const head = document.createElement(seatAction ? "button" : "div");
      head.className = "seat-head";
      if (seatAction) {
        head.type = "button";
        head.setAttribute("aria-label", `Chi tiết chỗ của ${seat.name}`);
        head.dataset.focusKey = `seat-${seat.id}`;
      }
      const name = document.createElement("strong");
      name.textContent = seat.name;
      const avatar = document.createElement("span");
      avatar.className = "seat-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.textContent = Array.from(seat.name.trim())[0]?.toLocaleUpperCase("vi") || "♠";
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
      const previousSeat = previousModel?.handId === model.handId
        ? previousModel.seats.find((item) => item.id === seat.id)
        : null;
      const freshlyDealt = model.phase === "dealing" && seat.fresh && seat.cards.length > (previousSeat?.cards.length || 0);
      cell.append(head, handRow(seat.cards, freshlyDealt));
      if (note.textContent) cell.append(note);
      if (seatAction) {
        const ready = document.createElement("button");
        ready.type = "button";
        ready.className = "seat-ready-button";
        ready.dataset.focusKey = `ready-${seat.id}`;
        ready.disabled = model.action === "replay-locked";
        ready.classList.toggle("is-deal-ready", canDealHere);
        labelButton(ready, canDealHere ? ACTION.deal : "Sẵn sàng", canDealHere ? "deal" : "check");
        ready.addEventListener("click", (event) => {
          event.stopPropagation();
          onAction(canDealHere ? "deal" : model.action);
        });
        cell.append(ready);
      }
      if (reordering) {
        if (!seat.isMe && onKick) {
          const remove = document.createElement("button");
          remove.type = "button";
          remove.className = "seat-kick";
          remove.dataset.focusKey = `kick-${seat.id}`;
          styleButton(remove, { tone: "red", shape: "square" });
          iconButton(remove, "Mời ra", "exit");
          remove.addEventListener("click", (event) => {
            event.stopPropagation();
            confirmKick(seat);
          });
          cell.append(remove);
        }
        const actions = document.createElement("div");
        actions.className = "seat-actions";
        for (const move of MOVE[place]) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "seat-move";
          button.dataset.focusKey = `move-${seat.id}-${move.step}`;
          styleButton(button, { tone: "green", shape: "square" });
          button.innerHTML = chevronIcon(move.dir);
          button.setAttribute("aria-label", move.label);
          button.title = move.label;
          button.addEventListener("click", (event) => {
            event.stopPropagation();
            onMove(seat.id, move.step);
          });
          actions.append(button);
        }
        cell.append(actions);
      } else {
        const showDetail = () => {
          detailId = seat.id;
          fillDetail(seat);
        };
        cell.addEventListener("click", showDetail);
        if (!seatAction) {
          cell.tabIndex = 0;
          cell.dataset.focusKey = `seat-${seat.id}`;
          cell.setAttribute("role", "button");
          cell.setAttribute("aria-label", `Chi tiết chỗ của ${seat.name}`);
          cell.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              showDetail();
            }
          });
        }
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
    deckCell.append(deck, deckLabel);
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
    if (!reordering && overlayMode === "kick") closeOverlay();
    if (overlayMode !== "kick" && overlayMode !== "history" && detailId) {
      const seat = model.seats.find((item) => item.id === detailId);
      if (seat) fillDetail(seat);
      else closeOverlay();
    }

    const readyAction = ["ready", "ready-done", "replay", "replay-done", "replay-locked"].includes(model.action);
    const labelText = ACTION[model.action];
    const doneText = {
      "ready-done": "Đã sẵn sàng",
      "flip-done": "Đã khui",
      "replay-done": "Đã sẵn sàng",
      "look-pending": "Đang lấy bài...",
    }[model.action];
    const locked = model.action === "replay-locked";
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
    action.hidden = readyAction || (!labelText && !doneText);
    action.disabled = Boolean(doneText) || locked;
    action.dataset.action = labelText && !doneText && !locked ? model.action : "";
    const actionIcon = { look: "eye", "look-pending": "eye", flip: "reveal", "flip-done": "reveal" }[model.action] || "check";
    labelButton(action, doneText || labelText || "", actionIcon);
    action.classList.toggle("is-emphasized", !model.canDeal && !action.disabled);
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
