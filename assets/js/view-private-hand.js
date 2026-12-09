import { canvasContext, cardPalette, drawCard, drawFold } from "./card-canvas.js";
import { iconButton, labelButton } from "./shared/index.js?v=20261209-squeeze";

const SUIT_NAME = { spades: "bích", hearts: "cơ", diamonds: "rô", clubs: "tép" };

export function createPrivateHand({ renderCard, onPeek, onPrepareHand, onReveal }) {
  const element = document.createElement("dialog");
  element.className = "private-hand";
  element.setAttribute("aria-label", "Nặn bài");
  element.innerHTML = `
    <header class="private-header">
      <button type="button" data-back aria-label="Úp bài và về bàn">‹</button>
      <div><span data-round></span></div>
    </header>
    <div class="private-progress" aria-live="polite"></div>
    <div class="private-stage">
      <canvas class="private-canvas" role="img"></canvas>
      <button type="button" data-peek>Lật lá</button>
      <div class="private-review-actions">
        <button type="button" data-cover></button>
        <button type="button" data-reveal></button>
      </div>
      <p data-hint aria-live="polite"></p>
    </div>
    <div class="private-navigation">
      <div role="group" aria-label="Chọn lá bài"></div>
      <button type="button" data-all></button>
    </div>`;
  const find = (selector) => element.querySelector(selector);
  const canvas = find("canvas");
  const peek = find("[data-peek]");
  const reveal = find("[data-reveal]");
  iconButton(find("[data-back]"), "Úp bài và về bàn", "back");
  const cover = find("[data-cover]");
  labelButton(cover, "Úp bài", "eye-off");
  cover.setAttribute("aria-label", "Úp bài – Chờ khui");
  labelButton(reveal, "Khui bài", "reveal");
  iconButton(find("[data-all]"), "Lật toàn bộ", "layers");
  labelButton(peek, "Lật lá", "eye");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let model;
  let hand;
  let roundNumber;
  let palette;
  let index = 0;
  let drag = null;
  let motion = null;
  let frame = 0;
  let hintTimer = 0;
  let previewed = false;
  let flipTimer = 0;
  let nextCardTimer = 0;
  let flippingAll = false;
  let reviewHand = null;
  let reviewStart = 0;
  let reviewDone = false;
  let reviewTimer = 0;

  function startReview() {
    if (reviewHand === model.handId) {
      reviewDone = true;
      reviewStart = 0;
      return;
    }
    reviewHand = model.handId;
    reviewDone = reduced.matches;
    reviewStart = reduced.matches ? 0 : performance.now();
    motion = null;
    drag = null;
    clearTimeout(hintTimer);
    if (!reviewDone) {
      reviewTimer = setTimeout(() => {
        if (!element.open || model?.handId !== reviewHand) return;
        reviewDone = true;
        paint();
      }, 750);
    }
  }

  function drawReview(ctx, bounds, originalWidth, now) {
    const elapsed = reviewStart ? Math.max(0, now - reviewStart) : 750;
    const gather = Math.min(1, elapsed / 180);
    const width = Math.min(originalWidth * (1 - 0.15 * gather), bounds.width / 3.12);
    const height = width * 1.4;
    const centerX = bounds.width / 2;
    const centerY = bounds.height / 2;
    const eased = (value) => {
      const t = Math.max(0, Math.min(1, value));
      return 1 - (1 - t) ** 3 + 0.025 * Math.sin(Math.PI * t) * t;
    };
    const order = elapsed < 180 ? [0, 1, 2].filter((i) => i !== index).concat(index) : [0, 1, 2];
    for (const i of order) {
      const direction = i - 1;
      const spread = eased((elapsed - 180 - i * 70) / 400);
      ctx.save();
      ctx.globalAlpha = i === index ? 1 : Math.min(1, elapsed / 140);
      ctx.translate(centerX + direction * width * 0.82 * spread, centerY + height * 0.39 - (i === 1 ? height * 0.08 * spread : 0));
      ctx.rotate(direction * (13 * Math.PI / 180) * spread);
      ctx.translate(-width / 2, -height * 0.89);
      ctx.save();
      ctx.shadowColor = "#071a1355";
      ctx.shadowBlur = width * 0.09;
      ctx.shadowOffsetY = width * 0.035;
      ctx.fillStyle = palette.face;
      ctx.beginPath();
      ctx.roundRect(0, 0, width, height, width * 0.06);
      ctx.fill();
      ctx.restore();
      drawCard(ctx, width, height, palette, hand[i]);
      ctx.restore();
    }
    if (elapsed < 750) schedule();
  }

  function draw(now) {
    frame = 0;
    if (!element.open || !element.isConnected) return;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const w = Math.min(bounds.width * 0.56, bounds.height * 0.48, 245);
    const h = w * 1.4;
    const x = (bounds.width - w) / 2;
    const y = (bounds.height - h) / 2;
    peek.style.left = `${Math.min(x + w - 8, bounds.width - 48)}px`;
    peek.style.top = `${y + h + 16}px`;
    const ctx = canvasContext(canvas, bounds.width, bounds.height);
    if (model.peeked.every(Boolean)) {
      drawReview(ctx, bounds, w, now);
      return;
    }
    ctx.translate(x, y);
    const card = hand[index];
    const face = card.rank ? card : null;
    let offset = drag || motion;

    if (motion && !drag) {
      const t = Math.max(0, Math.min(1, (now - motion.start) / motion.duration));
      const eased = t * t * (3 - 2 * t);
      const scale = motion.demo ? Math.sin(t * Math.PI) * 0.85
        : motion.revealed ? 1 + eased * 0.55
        : 1 - eased;
      offset = { ...motion, dx: motion.dx * scale, dy: motion.dy * scale, opacity: 1 - eased };
      if (t < 1) schedule();
      else motion = null;
    }

    if (card.up) {
      drawCard(ctx, w, h, palette, face);
      if (offset?.revealed) {
        ctx.globalAlpha = offset.opacity;
        if (offset.corner) {
          drawFold(ctx, w, h, palette, face, {
            x: offset.corner.right ? w : 0,
            y: offset.corner.bottom ? h : 0,
          }, offset.dx, offset.dy);
        } else {
          ctx.translate(offset.dx, offset.dy);
          ctx.rotate(offset.dx / w * 0.13);
          drawCard(ctx, w, h, palette);
        }
      }
    } else if (offset?.corner) {
      drawFold(ctx, w, h, palette, face, {
        x: offset.corner.right ? w : 0,
        y: offset.corner.bottom ? h : 0,
      }, offset.dx, offset.dy);
    } else if (offset) {
      if (!offset.demo) drawCard(ctx, w, h, palette, face);
      ctx.translate(offset.dx, offset.dy);
      ctx.rotate(offset.dx / w * 0.13);
      drawCard(ctx, w, h, palette);
    } else {
      drawCard(ctx, w, h, palette);
    }
    return { bounds, x, y, w, h };
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function startHint() {
    clearTimeout(hintTimer);
    if (previewed || reduced.matches || !model?.canPeek || hand[index].up) return;
    hintTimer = setTimeout(() => {
      if (!element.open || !element.isConnected || drag) return;
      previewed = true;
      motion = { dx: 24, dy: 16, demo: true, start: performance.now(), duration: 850 };
      schedule();
    }, 5000);
  }

  const resize = new ResizeObserver(() => {
    if (element.isConnected) schedule();
    else resize.disconnect();
  });

  function paint() {
    const open = model.peeked;
    const seen = open.filter(Boolean).length;
    const pending = model.action === "look-pending";
    if (seen === 3 && reviewHand !== model.handId) startReview();
    const inReview = seen === 3;
    element.classList.toggle("is-review", inReview);
    find("[data-round]").textContent = `Ván ${String(roundNumber).padStart(2, "0")}`;
    find(".private-progress").textContent = inReview ? "Đã xem 3 lá" : `Lá ${index + 1} / 3 · ${seen}/3 đã xem`;
    const description = (i) => open[i] ? `đã xem, ${hand[i].rank} ${SUIT_NAME[hand[i].suit]}` : "chưa xem";
    canvas.setAttribute("aria-label", inReview ? `Ba lá bài: ${hand.map((card) => `${card.rank} ${SUIT_NAME[card.suit]}`).join(", ")}` : `Lá ${index + 1}, ${description(index)}`);
    canvas.classList.toggle("can-drag", model.canPeek && !open[index]);
    find("[data-hint]").textContent = model.notice || (pending ? "Đang lấy bài…" : open[index]
      ? (seen === 3 ? "Chọn úp bài hoặc khui bài" : "Đã xem · Chọn lá khác")
      : "Kéo thân lá theo hướng bạn muốn, hoặc kéo từ góc để nặn.");
    peek.hidden = open[index] || pending || flippingAll;
    peek.disabled = pending || flippingAll;
    find("[data-cover]").classList.toggle("is-visible", inReview && reviewDone);
    reveal.classList.toggle("is-visible", inReview && reviewDone);
    reveal.disabled = !inReview || !reviewDone || model.action !== "flip";
    find("[data-all]").classList.toggle("is-visible", seen < 3);
    find("[data-cover]").disabled = !inReview || !reviewDone;
    find("[data-all]").disabled = pending || seen === 3 || flippingAll;
    selectors.forEach((button, i) => {
      const thumbnail = renderCard(hand[i]);
      thumbnail.setAttribute("aria-hidden", "true");
      button.replaceChildren(thumbnail);
      button.setAttribute("aria-label", `Lá ${i + 1}, ${description(i)}`);
      button.setAttribute("aria-pressed", String(i === index));
      button.classList.toggle("is-viewed", Boolean(open[i]));
      button.disabled = flippingAll;
    });
    schedule();
  }

  function select(i) {
    clearTimeout(nextCardTimer);
    drag = null;
    motion = null;
    index = i;
    element.classList.remove("show-context");
    paint();
    startHint();
  }

  const selectors = Array.from({ length: 3 }, (_, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.addEventListener("click", () => select(i));
    find("[role=group]").append(button);
    return button;
  });

  function peekCurrent() {
    if (model?.canPeek && !model.peeked[index]) onPeek(index);
  }

  peek.addEventListener("click", peekCurrent);
  reveal.addEventListener("click", onReveal);
  find("[data-all]").addEventListener("click", () => {
    if (!model?.canPeek || model.action === "look-pending") return;
    clearTimeout(nextCardTimer);
    flippingAll = true;
    element.classList.remove("show-context");
    const step = () => {
      if (!element.open || model?.phase !== "play") { flippingAll = false; return; }
      if (model.action === "look-pending") { flipTimer = setTimeout(step, 120); return; }
      const next = model.peeked.indexOf(false);
      if (model.notice && next >= 0 && !hand[next]?.rank) { flippingAll = false; paint(); return; }
      if (next < 0) { flippingAll = false; paint(); return; }
      select(next);
      onPeek(next);
      flipTimer = setTimeout(step, reduced.matches ? 0 : 140);
    };
    step();
  });
  for (const selector of ["[data-back]", "[data-cover]"]) {
    find(selector).addEventListener("click", () => element.close());
  }
  element.addEventListener("close", () => {
    resize.disconnect();
    clearTimeout(hintTimer);
    clearTimeout(flipTimer);
    clearTimeout(nextCardTimer);
    clearTimeout(reviewTimer);
    flippingAll = false;
    element.classList.remove("show-context", "is-dragging");
    cancelAnimationFrame(frame);
    frame = 0;
    drag = null;
    motion = null;
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || !model.canPeek || hand[index].up) return;
    motion = null;
    cancelAnimationFrame(frame);
    const area = draw(performance.now());
    if (!area) return;
    const localX = event.clientX - area.bounds.left - area.x;
    const localY = event.clientY - area.bounds.top - area.y;
    if (localX < 0 || localX > area.w || localY < 0 || localY > area.h) return;
    clearTimeout(hintTimer);
    previewed = true;
    const right = localX > area.w / 2;
    const bottom = localY > area.h / 2;
    const edge = Math.min(34, area.w * 0.28);
    const fromCorner = Math.min(localX, area.w - localX) < edge && Math.min(localY, area.h - localY) < edge;
    drag = {
      id: event.pointerId, startX: event.clientX, startY: event.clientY,
      dx: 0, dy: 0, width: area.w,
      corner: fromCorner ? { right, bottom } : null,
    };
    element.classList.remove("show-context");
    element.classList.add("is-dragging");
    canvas.setPointerCapture(event.pointerId);
  });

  function updatePull(event) {
    let dx = event.clientX - drag.startX;
    let dy = event.clientY - drag.startY;
    if (drag.corner) {
      dx = drag.corner.right ? Math.min(0, dx) : Math.max(0, dx);
      dy = drag.corner.bottom ? Math.min(0, dy) : Math.max(0, dy);
    }
    const distance = Math.hypot(dx, dy);
    const limit = drag.width * 1.15;
    const stretch = distance > 0 ? limit * (1 - Math.exp(-distance / limit)) / distance : 1;
    drag.dx = dx * stretch;
    drag.dy = dy * stretch;
  }

  canvas.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    updatePull(event);
    schedule();
  });

  function finish(event, canceled) {
    if (drag?.id !== event.pointerId) return;
    if (!canceled) updatePull(event);
    const movement = drag;
    drag = null;
    element.classList.remove("is-dragging");
    const pull = Math.hypot(movement.dx, movement.dy);
    if (!canceled && pull < 6 && event.pointerType !== "mouse") element.classList.add("show-context");
    const revealed = !canceled && pull >= movement.width * 0.36 && Boolean(hand[index].rank);
    motion = reduced.matches ? null : { ...movement, revealed, start: performance.now(), duration: 250 };
    if (revealed) peekCurrent();
    schedule();
  }

  canvas.addEventListener("pointerup", (event) => finish(event, false));
  canvas.addEventListener("pointercancel", (event) => finish(event, true));
  canvas.addEventListener("lostpointercapture", (event) => finish(event, true));

  return {
    element,
    open(selected = model?.peeked.indexOf(false)) {
      if (element.open || model?.phase !== "play" || hand?.length !== 3) return;
      index = Math.max(0, selected);
      previewed = false;
      if (model.peeked.every(Boolean) && reviewHand === model.handId) {
        reviewDone = true;
        reviewStart = 0;
      }
      palette = cardPalette(element);
      element.showModal();
      resize.observe(canvas);
      paint();
      if (!hand[index].rank) onPrepareHand?.();
      startHint();
    },
    update(nextModel, nextHand, nextRoundNumber) {
      const sameRound = model?.handId === nextModel?.handId;
      const wasPending = model?.action === "look-pending";
      const previouslySeen = Boolean(model?.peeked?.[index]);
      model = nextModel;
      hand = nextHand;
      roundNumber = nextRoundNumber;
      if (!element.open) return;
      if (!sameRound || model?.phase !== "play" || model.action === "flip-done" || hand?.length !== 3) {
        element.close();
      } else {
        paint();
        if (!flippingAll && !previouslySeen && model.peeked[index] && !model.peeked.every(Boolean)) {
          const viewedIndex = index;
          const handId = model.handId;
          clearTimeout(nextCardTimer);
          find("[data-hint]").textContent = "Đã xem · Tự chuyển sau 4 giây";
          nextCardTimer = setTimeout(() => {
            if (!element.open || model?.handId !== handId || index !== viewedIndex) return;
            const next = [1, 2, 3].map((offset) => (viewedIndex + offset) % 3)
              .find((candidate) => !model.peeked[candidate]);
            if (next !== undefined) select(next);
          }, 4000);
        }
        if (wasPending && model.action !== "look-pending") startHint();
      }
    },
  };
}
