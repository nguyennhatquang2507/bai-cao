import { canvasContext, cardPalette, drawCard, drawFold } from "./card-canvas.js";
import { iconButton, labelButton } from "./shared/index.js";

const SUIT_NAME = { spades: "bích", hearts: "cơ", diamonds: "rô", clubs: "tép" };

export function createPrivateHand({ renderCard, onPeek, onReveal, onPrepareHand }) {
  const element = document.createElement("dialog");
  element.className = "private-hand";
  element.setAttribute("aria-label", "Nặn bài");
  element.innerHTML = `
    <header class="private-header">
      <button type="button" data-back aria-label="Úp bài và về bàn">‹</button>
      <div><h2>Nặn bài</h2><span data-round></span></div>
    </header>
    <div class="private-progress" aria-live="polite"></div>
    <div class="private-stage">
      <canvas class="private-canvas" role="img"></canvas>
      <p data-hint aria-live="polite"></p>
    </div>
    <div class="private-navigation">
      <div role="group" aria-label="Chọn lá bài"></div>
      <button type="button" data-peek>Lật lá</button>
    </div>
    <div class="private-actions">
      <button type="button" data-cover>Úp bài · Chờ mở</button>
      <button type="button" data-reveal>Khui bài</button>
    </div>`;
  const find = (selector) => element.querySelector(selector);
  const canvas = find("canvas");
  const peek = find("[data-peek]");
  const reveal = find("[data-reveal]");
  iconButton(find("[data-back]"), "Úp bài và về bàn", "back");
  labelButton(find("[data-cover]"), "Úp bài", "back");
  labelButton(reveal, "Khui bài", "reveal");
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

  function draw(now) {
    frame = 0;
    if (!element.open || !element.isConnected) return;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const w = Math.min(bounds.width * 0.56, bounds.height * 0.48, 245);
    const h = w * 1.4;
    const x = (bounds.width - w) / 2;
    const y = (bounds.height - h) / 2;
    const ctx = canvasContext(canvas, bounds.width, bounds.height);
    ctx.translate(x, y);
    const card = hand[index];
    const face = card.rank ? card : null;
    let offset = drag || motion;

    if (motion && !drag) {
      const t = Math.min(1, (now - motion.start) / motion.duration);
      const scale = motion.demo ? Math.sin(t * Math.PI) * 0.85
        : motion.revealed ? 1 + t * 0.55
        : (1 - t) ** 3;
      offset = { ...motion, dx: motion.dx * scale, dy: motion.dy * scale, opacity: 1 - t };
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
    find("[data-round]").textContent = `Ván ${String(roundNumber).padStart(2, "0")}`;
    find(".private-progress").textContent = `Lá ${index + 1} / 3 · ${seen}/3 đã xem`;
    const description = (i) => open[i] ? `đã xem, ${hand[i].rank} ${SUIT_NAME[hand[i].suit]}` : "chưa xem";
    canvas.setAttribute("aria-label", `Lá ${index + 1}, ${description(index)}`);
    canvas.classList.toggle("can-drag", model.canPeek && !open[index]);
    find("[data-hint]").textContent = model.notice || (pending ? "Đang lấy bài…" : open[index]
      ? "Đã xem · Chọn lá khác"
      : "Kéo thân lá theo hướng bạn muốn, hoặc kéo từ góc để nặn.");
    labelButton(peek, open[index] ? "Lá tiếp" : "Lật lá", "eye");
    peek.disabled = pending || seen === 3;
    reveal.disabled = model.action !== "flip";
    selectors.forEach((button, i) => {
      const thumbnail = renderCard(hand[i]);
      thumbnail.setAttribute("aria-hidden", "true");
      button.replaceChildren(thumbnail);
      button.setAttribute("aria-label", `Lá ${i + 1}, ${description(i)}`);
      button.setAttribute("aria-pressed", String(i === index));
    });
    schedule();
  }

  function select(i) {
    drag = null;
    motion = null;
    index = i;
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

  peek.addEventListener("click", () => {
    if (!model.peeked[index]) peekCurrent();
    else select(model.peeked.indexOf(false));
  });
  reveal.addEventListener("click", onReveal);
  for (const selector of ["[data-back]", "[data-cover]"]) {
    find(selector).addEventListener("click", () => element.close());
  }
  element.addEventListener("close", () => {
    resize.disconnect();
    clearTimeout(hintTimer);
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
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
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
    schedule();
  });

  function finish(event, canceled) {
    if (drag?.id !== event.pointerId) return;
    const movement = drag;
    drag = null;
    const pull = Math.hypot(movement.dx, movement.dy);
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
      model = nextModel;
      hand = nextHand;
      roundNumber = nextRoundNumber;
      if (!element.open) return;
      if (!sameRound || model?.phase !== "play" || model.action === "flip-done" || hand?.length !== 3) {
        element.close();
      } else {
        paint();
        if (wasPending && model.action !== "look-pending") startHint();
      }
    },
  };
}
