import { metalPose, metalSweep } from "./metalTurn";
export const metalTurnMs = 1040;
import { paperPose } from "./paperTurn";
import { rim } from "./pearl";

// Cross-sections of the solid. Solve each end against the same contour as
// the editor, then taper the dome towards the top and bottom of the pearl.
function sections(w, h) {
  const rows = [];
  for (let j = 0; j < h; j++) {
    const y = (j + 0.5) / h;
    const depth = rim(0.5, y);
    if (depth <= 0) continue;
    function end(side) {
      let lo = 0,
        hi = 0.5;
      for (let k = 0; k < 14; k++) {
        const mid = (lo + hi) / 2;
        if (rim(0.5 + side * mid, y) > 0) lo = mid;
        else hi = mid;
      }
      return w * (0.5 + side * lo);
    }
    const left = end(-1),
      right = end(1);
    const taper = Math.sqrt(1 - Math.exp(-depth * 21));
    rows.push({
      j,
      center: (left + right) / 2,
      radius: (right - left) / 2,
      thick: w * (0.042 + 0.011 * Math.sin(y * Math.PI)) * taper,
    });
  }
  return rows;
}

// Flatten only the visible artwork. Game canvases are separate from the
// engraving, and have their own rotation and position in the editor.
function capture(card, w, h) {
  const layer = document.createElement("canvas");
  layer.width = w;
  layer.height = h;
  const ctx = layer.getContext("2d");
  ctx.drawImage(card.querySelector(":scope > canvas"), 0, 0, w, h);
  for (const game of card.querySelectorAll(".flight")) {
    const width = (parseFloat(game.style.width) * w) / 100;
    const height = (parseFloat(game.style.height) * h) / 100;
    ctx.save();
    ctx.translate(
      (parseFloat(game.style.left) * w) / 100,
      (parseFloat(game.style.top) * h) / 100,
    );
    ctx.rotate(
      (parseFloat(game.style.transform.match(/rotate\(([^d]+)/)?.[1] || 0) *
        Math.PI) /
        180,
    );
    ctx.drawImage(
      game.querySelector("canvas"),
      -width / 2,
      -height / 2,
      width,
      height,
    );
    ctx.restore();
  }
  return ctx.getImageData(0, 0, w, h).data;
}

// Orthographic ray intersections with a rotating elliptical cross-section.
// The visible root supplies both the artwork coordinate and the normal.
// The underside rolls into ivory at grazing angles, never mirrored lettering.
export function pearlTurn(card, direction, swap, done, pearl) {
  const w = Math.min(
    960,
    Math.max(400, Math.round(card.clientWidth * devicePixelRatio)),
  );
  const h = Math.round(w * 1.25);
  if (pearl && pearl.stockId !== 5) {
    const paper = pearl.stockId === 4 || pearl.stockId === 7;
    const shade = document.createElement("span");
    const duration = paper ? (pearl.stockId === 4 ? 780 : 680) : metalTurnMs;
    let id,
      start,
      swapped = false;
    const cancel = () => {
      cancelAnimationFrame(id);
      pearl.rotate(0);
      shade?.remove();
      card.classList.remove("sheet-turn", "paper-turn", "metal-turn");
      for (const name of ["--leaf", "--cast-shape", "--altitude"])
        card.style.removeProperty(name);
      card.style.removeProperty("--projection");
    };
    function tick(now) {
      start ??= now;
      const t = Math.min(1, (now - start) / duration);
      const sweep = paper
        ? (Math.PI * (1 - Math.cos(Math.PI * t))) / 2
        : Math.PI * metalSweep(t);
      if (sweep >= Math.PI / 2 && !swapped) {
        swapped = true;
        swap();
      }
      const angle = direction * (swapped ? Math.PI - sweep : -sweep);
      card.style.setProperty(
        "--projection",
        Math.max(0.004, Math.abs(Math.cos(angle))),
      );
      pearl.rotate(
        angle,
        paper
          ? paperPose(card, pearl.stockId, angle, t, direction)
          : metalPose(card, angle, t, direction),
      );
      if (t < 1) id = requestAnimationFrame(tick);
      else {
        cancel();
        done();
      }
    }
    card.classList.add("sheet-turn");
    {
      shade.className = "paper-shade";
      shade.setAttribute("aria-hidden", "true");
      card.insertBefore(shade, card.querySelector(".pearl-surface"));
      card.classList.add(paper ? "paper-turn" : "metal-turn");
      if (paper)
        pearl.rotate(0, paperPose(card, pearl.stockId, 0, 0, direction));
      else pearl.rotate(0, metalPose(card, 0, 0, direction));
    }
    id = requestAnimationFrame(tick);
    return { cancel };
  }
  const rows = sections(w, h);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.className = "turning-pearl";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(w, h),
    pixels = image.data;
  let texture = pearl ? null : capture(card, w, h);
  function draw(angle) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const turn = Math.abs(s);
    const left = [],
      right = [];
    pixels.fill(0);
    for (const { j, center, radius, thick } of rows) {
      const extent = Math.hypot(radius * c, thick * s);
      const mid = w / 2 + (center - w / 2) * c;
      // Project the contact shadow from the same cross-sections as the face.
      if (j % 6 === 0 || j === rows[0].j || j === rows[rows.length - 1].j) {
        const y = ((100 * j) / h).toFixed(3) + "%";
        left.push(((100 * (mid - extent)) / w).toFixed(3) + "% " + y);
        right.push(((100 * (mid + extent)) / w).toFixed(3) + "% " + y);
      }
      if (pearl) continue;
      const a = (radius * c) / extent,
        b = (thick * s) / extent;
      const end = Math.min(w, Math.ceil(mid + extent));
      const ripple = 0.045 * Math.sin(j * 0.035) + 0.016 * Math.sin(j * 0.123);
      const blue = 0.5 + 0.5 * Math.sin(j * 0.022 + 4 * s);
      for (let x = Math.max(0, Math.floor(mid - extent)); x < end; x++) {
        const t = Math.max(-1, Math.min(1, (x + 0.5 - mid) / extent));
        const root = Math.sqrt(1 - t * t);
        const u = a * t - b * root,
          z = b * t + a * root;
        const nx = u * thick,
          nz = z * radius;
        const normal = (nx * c + nz * s) / Math.sqrt(nx * nx + nz * nz);
        const gleam = 1 / (1 + 55 * (normal + 0.52 + ripple) ** 2);
        const sheen =
          (turn * (8 + blue * 11)) / (1 + 14 * (normal - 0.38 + ripple) ** 2);
        const light =
          turn *
          (gleam * 43 - 12 * normal - 19 * t * t + 4 * Math.sin(j * 0.036));
        const face = Math.min(1, Math.max(0, z * 6)) * Math.min(1, c * 5);
        const src =
          (j * w +
            Math.min(w - 1, Math.max(0, Math.floor(center + radius * u)))) *
          4;
        const dst = (j * w + x) * 4;
        const ivory = 219 + 9 * root + 2 * Math.sin(x * 3 + j * 7);
        pixels[dst] =
          texture[src] * face + ivory * (1 - face) + light - sheen * 0.43;
        pixels[dst + 1] =
          texture[src + 1] * face +
          (ivory - 3) * (1 - face) +
          light +
          sheen * 0.32;
        pixels[dst + 2] =
          texture[src + 2] * face +
          (ivory - 14) * (1 - face) +
          light +
          gleam * turn * 7 +
          sheen;
        pixels[dst + 3] =
          255 * Math.min(1, extent + 0.5 - Math.abs(x + 0.5 - mid));
      }
    }
    card.style.setProperty(
      "--turn-outline",
      "polygon(" + left.concat(right.reverse()).join(",") + ")",
    );
    if (pearl) pearl.rotate(angle);
    else ctx.putImageData(image, 0, 0);
  }
  let frame,
    start,
    incoming = false;
  function cancel() {
    cancelAnimationFrame(frame);
    pearl?.rotate(0);
    canvas.remove();
    card.style.removeProperty("--turn-outline");
    card.classList.remove("pearl-turn");
  }
  function tick(now) {
    start ??= now;
    const progress = Math.min(1, (now - start) / 260);
    if (incoming && progress === 1) {
      cancel();
      done();
      return;
    }
    const phase = incoming ? 1 - progress : progress;
    const sweep = (Math.PI / 2) * (1 - Math.cos((phase * Math.PI) / 2));
    draw(direction * (incoming ? sweep : -sweep));
    if (!incoming && progress === 1) {
      swap();
      incoming = true;
      start = undefined;
      frame = requestAnimationFrame(() => {
        if (!pearl) texture = capture(card, w, h);
        tick(performance.now());
      });
      return;
    }
    frame = requestAnimationFrame(tick);
  }
  draw(0);
  if (!pearl) card.append(canvas);
  card.classList.add("pearl-turn");
  frame = requestAnimationFrame(tick);
  return { cancel };
}
