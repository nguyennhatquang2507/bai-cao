import { handLabel } from "./cards.js";
import { chevronIcon, createRoomCluster, styleButton } from "./shell.js";

const SUIT = { spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" };
const ACTION = {
  ready: "Sẵn sàng",
  deal: "Chia bài",
  look: "Xem bài",
  flip: "Lật bài",
  replay: "Sẵn sàng",
};
const OUTCOME = { win: "Thắng", draw: "Hòa", loss: "Thua" };

function playerLabel(player) {
  return handLabel(player.cards, player.score);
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

function cardFace(card, fresh, large, peeking) {
  const el = document.createElement("div");
  el.className = `card${card.up ? " is-up" : " is-down"}${fresh ? " is-fresh" : ""}${large ? " is-large" : ""}${peeking ? " is-peeking" : ""}`;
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

function handRow(cards, freshLast, large, peekOpts) {
  const row = document.createElement("div");
  row.className = large ? "mini-cards is-large" : "mini-cards";
  cards.forEach((card, index) => {
    const peeking = Boolean(peekOpts?.justOpened?.has(index));
    const el = cardFace(card, freshLast && index === cards.length - 1, large, peeking);
    if (large && peekOpts?.canPeek && !card.up && typeof peekOpts.onPeek === "function") {
      el.classList.add("is-peekable");
      el.setAttribute("role", "button");
      el.tabIndex = 0;
      el.setAttribute("aria-label", `Xem lá ${index + 1}`);
      el.addEventListener("click", () => peekOpts.onPeek(index));
      el.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          peekOpts.onPeek(index);
        }
      });
    }
    row.append(el);
  });
  return row;
}

export function createTableView(root, { code, onAction, onMove, onKick, onPeek }) {
  let historyOpen = false;
  let lastModel = null;
  let reordering = false;
  let detailId = null;
  let overlayMode = null;
  let kickId = null;
  let kickGuard = 0;
  let resultHandId = null;
  let resultTimer = null;
  let prevPeeked = [false, false, false];

  const screen = document.createElement("section");
  screen.className = "table-screen";
  const top = document.createElement("header");
  top.className = "topbar";
  const codeLine = document.createElement("div");
  codeLine.className = "code-line";
  const tools = document.createElement("div");
  tools.className = "code-tools";
  const moveButton = document.createElement("button");
  moveButton.type = "button";
  moveButton.textContent = "Đổi chỗ";
  moveButton.hidden = true;
  const historyButton = document.createElement("button");
  historyButton.type = "button";
  historyButton.textContent = "Lịch sử";
  tools.append(moveButton, historyButton);
  codeLine.append(createRoomCluster(code), tools);
  top.append(codeLine);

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
  const myHand = document.createElement("div");
  myHand.className = "my-hand";
  myHand.hidden = true;
  felt.append(board, myHand, history);

  const bar = document.createElement("div");
  bar.className = "action-bar";
  const deal = document.createElement("button");
  deal.type = "button";
  deal.className = "primary";
  deal.textContent = ACTION.deal;
  deal.hidden = true;
  const action = document.createElement("button");
  action.type = "button";
  action.className = "primary";
  bar.append(deal, action);

  const overlay = document.createElement("div");
  overlay.className = "overlay";
  overlay.hidden = true;
  const sheet = document.createElement("div");
  sheet.className = "sheet";
  overlay.append(sheet);
  screen.append(top, status, felt, bar, overlay);

  function closeOverlay() {
    overlay.hidden = true;
    overlayMode = null;
    detailId = null;
    kickId = null;
    sheet.classList.remove("is-history");
    clearTimeout(resultTimer);
  }

  function showSheet() {
    overlay.hidden = false;
  }

  function confirmKick(seat) {
    overlayMode = "kick";
    kickId = seat.id;
    kickGuard = Date.now();
    detailId = null;
    sheet.classList.remove("is-history");
    sheet.replaceChildren();
    const title = document.createElement("strong");
    title.textContent = `Mời ${seat.name} ra khỏi phòng?`;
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
    yes.textContent = "Mời ra";
    yes.addEventListener("click", () => {
      onKick(seat.id, box.checked);
      closeOverlay();
    });
    const no = document.createElement("button");
    no.type = "button";
    styleButton(no, { tone: "green", shape: "wide" });
    no.textContent = "Hủy";
    no.addEventListener("click", () => closeOverlay());
    sheet.append(title, choice, yes, no);
    showSheet();
  }

  function fillDetail(seat) {
    overlayMode = "detail";
    sheet.classList.remove("is-history");
    sheet.replaceChildren();
    const title = document.createElement("strong");
    title.textContent = seat.name;
    const wins = document.createElement("p");
    wins.textContent = `Thắng: ${seat.wins}`;
    sheet.append(title, wins);
    if (seat.label && !seat.replayed) {
      const score = document.createElement("p");
      score.textContent = seat.label;
      sheet.append(score);
    }
    if (seat.publicCards.length > 0) sheet.append(handRow(seat.publicCards, false, true));
    showSheet();
  }

  function showResult(popup) {
    overlayMode = "result";
    detailId = null;
    sheet.classList.remove("is-history");
    sheet.replaceChildren();
    const label = document.createElement("p");
    label.textContent = "Người chiến thắng";
    const title = document.createElement("strong");
    title.textContent = popup.names.join(", ");
    const score = document.createElement("p");
    score.textContent = popup.label;
    sheet.append(label, title, score);
    if (!popup.draw && popup.cards.length > 0) sheet.append(handRow(popup.cards, false, true));
    showSheet();
    clearTimeout(resultTimer);
    resultTimer = setTimeout(() => {
      if (overlayMode === "result") closeOverlay();
    }, 5000);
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
  deal.addEventListener("click", () => onAction("deal"));
  action.addEventListener("click", () => {
    const name = action.dataset.action;
    if (name) onAction(name);
  });
  overlay.addEventListener("click", () => {
    if (overlayMode === "kick" && Date.now() - kickGuard < 400) return;
    closeOverlay();
  });
  sheet.addEventListener("click", (event) => event.stopPropagation());

  function showHistory(entry, handNumber) {
    overlayMode = "history";
    detailId = null;
    kickId = null;
    sheet.classList.add("is-history");
    sheet.replaceChildren();
    const title = document.createElement("strong");
    title.textContent = entry.draw ? `${handNumber} · Hòa` : `${handNumber} · ${entry.winnerName} thắng`;
    const list = document.createElement("div");
    list.className = "history-list";
    for (const player of entry.players) {
      const row = document.createElement("article");
      row.className = "history-player";
      const name = document.createElement("strong");
      name.textContent = `${player.name} · ${playerLabel(player)} · ${OUTCOME[player.outcome]}`;
      row.append(name, handRow(player.cards.map((card) => ({ ...card, up: true })), false));
      list.append(row);
    }
    sheet.append(title, list);
    showSheet();
  }

  function fillHistory(model) {
    history.replaceChildren();
    if (model.history.length === 0) {
      const empty = document.createElement("p");
      empty.className = "hint";
      empty.textContent = "Chưa có hiệp nào.";
      history.append(empty);
      return;
    }
    const list = document.createElement("div");
    list.className = "history-list";
    model.history.forEach((item, index) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "history-row";
      const handNumber = model.history.length - index;
      const text = document.createElement("span");
      text.textContent = item.draw ? `${handNumber} · Hòa` : `${handNumber} · ${item.winnerName} thắng`;
      row.append(text);
      if (!item.draw) row.append(handRow(item.winnerCards.map((card) => ({ ...card, up: true })), false));
      row.addEventListener("click", () => showHistory(item, handNumber));
      list.append(row);
    });
    history.append(list);
  }

  function render(model) {
    lastModel = model;
    if (!model.canReorder) reordering = false;
    if (!screen.isConnected) root.replaceChildren(screen);
    status.hidden = !model.notice;
    status.textContent = model.notice || "";
    if (historyOpen) reordering = false;
    moveButton.hidden = !model.canReorder || historyOpen;
    moveButton.textContent = reordering ? "Xong" : "Đổi chỗ";
    moveButton.classList.toggle("is-on", reordering);
    historyButton.textContent = historyOpen ? "Đóng" : "Lịch sử";
    history.hidden = !historyOpen;
    board.hidden = historyOpen;
    if (historyOpen) fillHistory(model);
    const mine = model.seats.find((seat) => seat.isMe);
    const peeked = model.peeked || [false, false, false];
    const justOpened = new Set();
    if (model.phase === "play" && mine?.hand?.length) {
      peeked.forEach((open, index) => {
        if (open && !prevPeeked[index]) justOpened.add(index);
      });
      prevPeeked = peeked.map(Boolean);
    } else {
      prevPeeked = [false, false, false];
    }
    myHand.replaceChildren();
    myHand.hidden = historyOpen || !mine || mine.hand.length === 0;
    if (!myHand.hidden) {
      myHand.append(handRow(mine.hand, mine.fresh, true, {
        canPeek: Boolean(model.canPeek),
        justOpened,
        onPeek,
      }));
    }
    board.replaceChildren();
    const byPlace = new Map(model.seats.map((seat) => [seat.place, seat]));
    for (const place of PLACES) {
      const seat = byPlace.get(place);
      const cell = document.createElement("article");
      const waiting = model.phase === "lobby" || model.phase === "result";
      const readySeat = waiting && seat && ((model.phase === "lobby" && seat.ready) || seat.replayed);
      const resultSeat = waiting && seat && model.phase === "result" && !seat.replayed ? seat.outcome : "";
      const border = readySeat ? " is-ready" : resultSeat === "win" || resultSeat === "draw" ? " is-win" : "";
      cell.className = `seat place-${place}${seat?.isMe ? " is-me" : ""}${seat?.isHostSeat ? " is-host" : ""}${border}`;
      if (!seat) {
        cell.classList.add("is-empty");
        board.append(cell);
        continue;
      }
      if (seat.isHostSeat) {
        const crown = document.createElement("span");
        crown.className = "seat-crown";
        crown.setAttribute("aria-hidden", "true");
        crown.innerHTML = `<svg viewBox="0 0 24 16" width="14" height="10" aria-hidden="true"><path fill="currentColor" d="M2 14h20l-1.5-8-4.5 4L12 2 8 10 3.5 6 2 14zm1.2 1.5h17.6V16H3.2z"/></svg>`;
        cell.append(crown);
      }
      const head = document.createElement("div");
      head.className = "seat-head";
      const name = document.createElement("strong");
      name.textContent = seat.name;
      const mark = document.createElement("span");
      mark.textContent = `Thắng: ${seat.wins}`;
      head.append(name, mark);
      const note = document.createElement("p");
      note.className = "meta";
      if (model.phase === "result") {
        if (!seat.replayed && seat.label) note.textContent = seat.label;
      } else if (!seat.inHand) note.textContent = "Chờ hiệp sau";
      else if (seat.label) note.textContent = seat.label;
      cell.append(head, handRow(seat.cards, seat.fresh));
      if (note.textContent) cell.append(note);
      if (reordering) {
        if (!seat.isMe && onKick) {
          const remove = document.createElement("button");
          remove.type = "button";
          remove.className = "seat-kick";
          styleButton(remove, { tone: "red", shape: "square" });
          remove.textContent = "×";
          remove.setAttribute("aria-label", "Mời ra");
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
          styleButton(button, { tone: "green", shape: "square" });
          button.innerHTML = chevronIcon(move.dir);
          button.setAttribute("aria-label", move.label);
          button.addEventListener("click", (event) => {
            event.stopPropagation();
            onMove(seat.id, move.step);
          });
          actions.append(button);
        }
        cell.append(actions);
      } else {
        cell.addEventListener("click", () => {
          detailId = seat.id;
          fillDetail(seat);
        });
      }
      board.append(cell);
    }
    const deckCell = document.createElement("div");
    deckCell.className = `deck-cell${model.shuffling ? " is-shuffling" : ""}`;
    const deck = document.createElement("div");
    deck.className = "deck";
    for (let index = 0; index < 3; index += 1) deck.append(cardFace({ up: false }, false, false));
    deckCell.append(deck);
    board.append(deckCell);

    if (model.resultPopup && model.resultPopup.handId !== resultHandId) {
      resultHandId = model.resultPopup.handId;
      showResult(model.resultPopup);
    } else if (!model.resultPopup) {
      resultHandId = null;
      if (overlayMode === "result") closeOverlay();
    }
    if (overlayMode === "kick" && kickId && !model.seats.some((item) => item.id === kickId)) closeOverlay();
    if (!reordering && overlayMode === "kick") closeOverlay();
    if (overlayMode !== "result" && overlayMode !== "kick" && overlayMode !== "history" && detailId) {
      const seat = model.seats.find((item) => item.id === detailId);
      if (seat) fillDetail(seat);
      else closeOverlay();
    }

    deal.hidden = !model.showDeal;
    deal.disabled = !model.canDeal;
    const labelText = ACTION[model.action];
    const doneText = {
      "ready-done": "Đã sẵn sàng",
      "flip-done": "Đã lật",
      "replay-done": "Đã sẵn sàng",
      "look-pending": "Đang lấy bài...",
    }[model.action];
    action.hidden = !labelText && !doneText;
    action.disabled = Boolean(doneText);
    action.dataset.action = labelText ? model.action : "";
    action.textContent = doneText || labelText || "";
  }

  function renderWaiting() {
    if (!screen.isConnected) root.replaceChildren(screen);
    status.hidden = false;
    status.textContent = "Đang vào phòng...";
    board.replaceChildren();
    myHand.replaceChildren();
    myHand.hidden = true;
    history.hidden = true;
    deal.hidden = true;
    action.hidden = true;
    closeOverlay();
  }

  return { render, renderWaiting };
}
