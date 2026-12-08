import { DEAL_FLIGHT_MS } from "./round.js";

const SUITS = { spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" };
const PIP_LAYOUTS = {
  2: [[0, -2], [0, 2]],
  3: [[0, -2], [0, 0], [0, 2]],
  4: [[-1, -2], [1, -2], [-1, 2], [1, 2]],
  5: [[-1, -2], [1, -2], [0, 0], [-1, 2], [1, 2]],
  6: [[-1, -2], [1, -2], [-1, 0], [1, 0], [-1, 2], [1, 2]],
  7: [[-1, -2], [1, -2], [0, -1], [-1, 0], [1, 0], [-1, 2], [1, 2]],
  8: [[-1, -2], [1, -2], [0, -1], [-1, 0], [1, 0], [0, 1], [-1, 2], [1, 2]],
  9: [[-1, -2], [1, -2], [-1, -0.67], [1, -0.67], [0, 0], [-1, 0.67], [1, 0.67], [-1, 2], [1, 2]],
  10: [[-1, -2], [1, -2], [0, -1.33], [-1, -0.67], [1, -0.67], [-1, 0.67], [1, 0.67], [0, 1.33], [-1, 2], [1, 2]],
};

export function cardPalette(element) {
  const css = getComputedStyle(element);
  return Object.fromEntries(["face", "ink", "red", "edge", "back-a", "back-b"].map((name) =>
    [name, css.getPropertyValue(`--card-${name}`).trim()]));
}

export function drawCard(ctx, w, h, palette, card) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, w * 0.06);
  ctx.clip();
  ctx.fillStyle = card ? palette.face : palette.edge;
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (!card) {
    ctx.beginPath();
    ctx.roundRect(w * 0.045, w * 0.045, w * 0.91, h - w * 0.09, w * 0.035);
    ctx.clip();
    ctx.fillStyle = palette["back-a"];
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = palette["back-b"];
    ctx.lineWidth = w * 0.025;
    ctx.beginPath();
    for (let n = -h; n < w; n += w * 0.065) {
      ctx.moveTo(n, 0);
      ctx.lineTo(n + h, h);
    }
    ctx.stroke();
    ctx.fillStyle = palette.edge;
    ctx.font = `bold ${w * 0.47}px serif`;
    ctx.fillText("♠", w / 2, h / 2);
  } else {
    const suit = SUITS[card.suit];
    ctx.fillStyle = card.suit === "hearts" || card.suit === "diamonds" ? palette.red : palette.ink;
    const pips = PIP_LAYOUTS[card.rank];
    if (pips) {
      ctx.font = `bold ${w * 0.24}px serif`;
      for (const [column, row] of pips) {
        ctx.save();
        ctx.translate(w * (0.5 + column * 0.21), h * (0.5 + row * 0.145));
        if (row > 0) ctx.rotate(Math.PI);
        ctx.fillText(suit, 0, 0);
        ctx.restore();
      }
    } else {
      ctx.font = `bold ${w * 0.57}px serif`;
      ctx.fillText(suit, w / 2, h / 2);
    }
    ctx.font = `bold ${w * 0.19}px serif`;
    ctx.fillText(card.rank, w * 0.14, h * 0.11);
    ctx.translate(w, h);
    ctx.rotate(Math.PI);
    ctx.fillText(card.rank, w * 0.14, h * 0.11);
  }
  ctx.restore();
}

export function canvasContext(canvas, width, height) {
  const scale = Math.min(devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * scale);
  const pixelHeight = Math.round(height * scale);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, width, height);
  return ctx;
}

export function drawFold(ctx, w, h, palette, face, corner, dx, dy) {
  const distance = Math.hypot(dx, dy);
  if (distance < 0.5 || !face) {
    drawCard(ctx, w, h, palette);
    return;
  }
  const angle = Math.atan2(dy, dx);
  const span = Math.hypot(w, h) * 3;
  const creaseX = corner.x + dx / 2;
  const creaseY = corner.y + dy / 2;
  drawCard(ctx, w, h, palette, face);

  function clipHalf(start, end) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.beginPath();
    for (const [x, y] of [[start,-span], [end,-span], [end,span], [start,span]]) {
      ctx.lineTo(creaseX + x * cos - y * sin, creaseY + x * sin + y * cos);
    }
    ctx.closePath();
    ctx.clip();
  }

  ctx.save();
  clipHalf(0, span);
  drawCard(ctx, w, h, palette);
  ctx.restore();

  ctx.save();
  ctx.translate(creaseX, creaseY);
  ctx.rotate(angle);
  ctx.scale(-1, 1);
  ctx.rotate(-angle);
  ctx.translate(-creaseX, -creaseY);
  clipHalf(-span, 0);
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, w * 0.06);
  ctx.clip();
  ctx.fillStyle = palette.edge;
  ctx.fillRect(0, 0, w, h);
  ctx.translate(creaseX, creaseY);
  ctx.rotate(angle);
  const shade = ctx.createLinearGradient(-distance / 2, 0, 0, 0);
  shade.addColorStop(0, "#ffffff77");
  shade.addColorStop(0.65, "#ffffff00");
  shade.addColorStop(1, "#14241c66");
  ctx.fillStyle = shade;
  ctx.fillRect(-span, -span, span, span * 2);
  ctx.restore();
}

export function animateDeal(board, deck, card, onLand) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  canvas.className = "deal-canvas";
  canvas.setAttribute("aria-hidden", "true");
  board.append(canvas);
  const bounds = canvas.getBoundingClientRect();
  const target = card.getBoundingClientRect();
  const source = deck.getBoundingClientRect();
  const palette = cardPalette(card);
  card.style.visibility = "hidden";
  const start = performance.now();
  function frame(now) {
    if (!canvas.isConnected) return;
    const t = Math.min(1, (now - start) / DEAL_FLIGHT_MS);
    const progress = 1 - (1 - t) ** 2;
    const ctx = canvasContext(canvas, bounds.width, bounds.height);
    const x = source.left + source.width / 2;
    const y = source.top + source.height / 2;
    ctx.translate(
      x + (target.left + target.width / 2 - x) * progress - bounds.left,
      y + (target.top + target.height / 2 - y) * progress - bounds.top - Math.sin(Math.PI * t) * 16,
    );
    ctx.rotate(-0.2 * (1 - t));
    ctx.translate(-target.width / 2, -target.height / 2);
    drawCard(ctx, target.width, target.height, palette);
    if (t < 1) requestAnimationFrame(frame);
    else {
      card.style.removeProperty("visibility");
      canvas.remove();
      onLand();
    }
  }
  requestAnimationFrame(frame);
}
