import { noise } from "./pearl";
export const eyelet = { x: 300, y: 42, r: 6.5 };

// The same edge defines the mesh, cast shadow, and banks of the carving.
const shoulder = "C348 6 347 78 422 78 C470 78 481 46 504 46";
const bud = "C513 46 516 56 516 63 C554 41 591 79 567 119";
const scroll =
  "C580 116 590 124 590 134 C590 151 550 170 550 222 C550 273 586 291 586 328 C586 347 574 360 564 365";
const middle = "C590 382 589 418 563 437";
const lower =
  "C578 445 585 461 585 477 C585 506 557 533 557 574 C557 621 590 626 590 652 Q590 668 571 669";
const foot = "C577 704 546 717 520 701 C508 729 477 705 444 705";
const base = "C398 705 391 744 350 744";
const profile = [
  "M300 6",
  shoulder,
  bud,
  scroll,
  middle,
  lower,
  foot,
  base,
  "L300 744",
].join(" ");
// Sample by travel distance. As the point rolls into the cut, its width
// and depth increase together. A lighter exit leaves a polished tip.
function engrave(pixels, width) {
  const guide = document.createElementNS("http://www.w3.org/2000/svg", "path");
  function cut(curve, radius, strength) {
    guide.setAttribute("d", curve);
    const length = guide.getTotalLength();
    for (let s = 0; s < length; s += 0.35) {
      const t = s / length;
      const pressure = Math.sin(Math.PI * t) * (0.48 + 0.96 * t);
      const r = 2 * radius * pressure;
      if (r < 0.25) continue;
      const point = guide.getPointAtLength(s);
      const x = point.x * 2,
        y = point.y * 2;
      for (let v = Math.ceil(y - r); v <= y + r; v++) {
        for (let u = Math.ceil(x - r); u <= x + r; u++) {
          const depth =
            strength * pressure * (1 - Math.hypot(u - x, v - y) / r);
          if (depth <= 0) continue;
          // Green is scratch space until the occlusion pass. At joins
          // retain the deepest sample so overlapping strokes never gouge.
          for (const col of [u, width - 1 - u]) {
            const i = 4 * (v * width + col) + 1;
            pixels[i] = Math.max(pixels[i], depth);
          }
        }
      }
    }
  }
  // Long bright cuts track the outer scrolls, clear of the pointed ends.
  cut("M349 51 C383 95 447 100 489 64", 1.65, 51);
  cut("M541 229 C546 283 609 338 547 362", 2, 61);
  cut("M550 454 C585 476 535 530 553 597", 1.9, 57);
  cut("M569 385 Q580 413 557 433", 1.45, 43);
  // Sparse, graduated shading in the folds of the upper spray.
  cut("M515 186 Q510 121 546 81", 2.65, 85);
  cut("M519 161 Q523 117 550 92", 1.35, 44);
  cut("M522 155 Q528 124 548 104", 1.05, 32);
  cut("M507 186 Q482 146 454 140", 2, 71);
  cut("M503 177 Q482 145 466 139", 1.15, 42);
  cut("M519 207 Q481 172 443 188", 1.8, 62);
  cut("M509 196 Q483 175 458 181", 1.1, 39);
  // Shorter cuts follow the lower leaves and the fan's radiating flutes.
  cut("M539 530 Q514 552 481 554", 1.55, 49);
  cut("M534 569 Q505 606 467 609", 2.1, 67);
  cut("M523 586 Q503 607 479 612", 1.25, 40);
  cut("M539 578 Q530 614 494 655", 1.9, 57);
  cut("M545 580 Q541 649 548 684", 1.8, 56);
  for (let i = 0; i <= 4; i++) {
    const a = 0.25 * i;
    const end = 66 - i * i * 0.83;
    const ray = (r) => [300 + r * Math.sin(a), 742 - r * Math.cos(a)].join(" ");
    cut("M" + ray(20) + " L" + ray(end), 1.25, 36);
  }
}

let cached;
export function carving() {
  if (cached) return cached;
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", profile);
  const length = path.getTotalLength();
  const rim = Array.from({ length: 640 }, (_, i) => {
    const { x, y } = path.getPointAtLength(
      (length * Math.min(i, 640 - i)) / 320,
    );
    return [(i > 320 ? 600 - x : x) / 600, y / 750];
  });
  const outline =
    "polygon(" +
    rim.map(([x, y]) => x * 100 + "% " + y * 100 + "%").join(",") +
    ")";
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1500;
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  c.fillStyle = "#555";
  c.fillRect(0, 0, 600, 750);
  c.lineCap = c.lineJoin = "round";
  // Each closed facet has a wide satin face and a narrow cut bank.
  // The bevel runs inside its boundary so neighbouring cuts share a seam.
  function facet(path, radius, height, lip = 0) {
    const shape = new Path2D(path + " Z");
    c.save();
    c.clip(shape);
    const grey = (z) => "rgb(" + [z, z, z].join(",") + ")";
    c.fillStyle = grey(height);
    c.fill(shape);
    for (let j = 32; j >= 1; j--) {
      const t = (j - 1) / 32;
      const z =
        73 +
        (height - 73) * Math.sqrt(2 * t - t * t) +
        lip * Math.exp(-((t - 0.22) ** 2) / 0.01);
      c.strokeStyle = grey(Math.round(z));
      c.lineWidth = (2 * radius * j) / 32;
      c.stroke(shape);
    }
    c.restore();
  }
  for (let side = 0; side < 2; side++) {
    c.save();
    if (side) {
      c.translate(600, 0);
      c.scale(-1, 1);
    }
    // Each flourish splits from a common stem, with a tangent at the join.
    facet(
      "M300 6 " + shoulder + " C488 53 480 97 421 97 C349 97 338 37 300 6",
      10,
      190,
      12,
    );
    facet(
      "M504 46 " +
        bud +
        " C531 126 528 177 514.52 198.56 C514 164 493 112 516 63 Q514 51 504 46",
      24,
      210,
    );
    facet(
      "M567 119 " +
        scroll +
        " C539 378 516 359 526 341 C536 325 554 336 546 345 C542 350 535 346 538 339 C526 346 536 362 551 355 C592 337 531 280 531 220 C531 175 546 131 567 119",
      10,
      200,
      12,
    );
    facet(
      "M564 365 " +
        middle +
        " Q551 447 540 443 C574 430 585 396 555 368 Q561 367 564 365",
      7,
      167,
    );
    facet(
      "M563 437 " +
        lower +
        " C555 660 536 611 544 557 C551 504 587 470 551 452 C541 447 527 457 535 466 C534 459 544 456 546 465 C548 478 525 479 525 463 C525 446 546 451 563 437",
      11,
      188,
      12,
    );
    facet(
      "M514.52 198.56 C497 149 475 116 454 128 C438 138 445 153 465 158 C488 163 502 187 514.52 198.56",
      14,
      214,
    );
    facet(
      "M531 220 C501 172 455 159 436 182 C428 193 441 202 453 196 C477 184 505 198 531 220",
      10,
      196,
    );
    facet(
      "M536 253 C511 212 464 201 450 222 C442 235 462 244 465 233 C466 228 460 226 457 229 C464 209 511 225 536 253",
      6,
      178,
    );
    facet("M539 244 C527 178 569 144 578 136 C557 160 535 189 539 244", 4, 215);
    // Leave the corner panel continuous below the leaves. No closing chord
    // between the underside of the spray and the adjacent shell scroll.
    facet(
      "M544 557 C541 603 574 663 554 688 C541 703 530 688 534 671 C540 642 548 598 544 557",
      12,
      188,
    );
    facet(
      "M557.68 508.20 C537 547 479 533 473 553 C467 575 519 574 557.68 508.20",
      9,
      193,
    );
    facet(
      "M544 557 C509 594 455 583 460 610 C465 635 512 615 544 557",
      13,
      206,
    );
    facet(
      "M544 557 C532 619 475 636 488 657 C509 683 534 616 544 557",
      10,
      189,
    );
    facet(
      "M444 705 " +
        base +
        " C391 733 398 673 456 677 C470 678 471 696 459 695 C453 694 451 685 460 684 C438 681 418 694 411 710 Q429 705 444 705",
      7,
      184,
    );
    facet(
      "M303 91 C312 66 341 54 344 76 C346 86 336 89 333 79 Q320 75 303 91",
      5,
      175,
    );
    facet("M315 97 Q344 76 358 101 Q344 91 315 97", 4, 166);
    c.restore();
  }
  // Taper the flutes to a common hinge.
  for (let i = -5; i <= 5; i++) {
    c.save();
    c.translate(300, 742);
    c.rotate(0.25 * i);
    const h = 78 - 0.83 * i * i + 2 * Math.sin(5 * i);
    facet(
      `M0 0 Q-6 -34 -10 -${h - 14} C-11 -${h + 4} 10 -${h + 6} 10 -${h - 13} Q6 -36 0 0`,
      12,
      186,
    );
    c.restore();
  }
  // One shallow concentric cut around the polished opening.
  const { x, y, r } = eyelet;
  const outer = r + 7;
  const bevel = c.createRadialGradient(x, y, r - 1, x, y, outer);
  bevel.addColorStop(0, "#222");
  bevel.addColorStop(.36, "#555");
  bevel.addColorStop(.5, "#555");
  bevel.addColorStop(.74, "#282828");
  bevel.addColorStop(1, "#555");
  c.fillStyle = bevel;
  c.beginPath();
  c.arc(x, y, outer, 0, Math.PI * 2);
  c.fill();
  // Smooth the relief before computing normals, keeping the outline crisp.
  c.save();
  c.resetTransform();
  c.filter = "blur(0.48px)";
  c.drawImage(canvas, 0, 0);
  c.restore();
  const image = c.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = image.data;
  for (let i = 1; i < pixels.length; i += 4) pixels[i] = 0;
  engrave(pixels, canvas.width);
  // Break up the polished facets with fine striations along the shell layers.
  for (let i = 0; i < pixels.length; i += 4) {
    const x = (i / 4) % canvas.width,
      y = Math.floor(i / 4 / canvas.width);
    const amount = Math.min(1, Math.abs(pixels[i] - 85) / 44);
    if (amount)
      pixels[i] +=
        amount *
        (6 * noise(x * 0.035, y * 0.039) +
          3 * noise(0.078 * x, 0.34 * y + 0.075 * x));
    // Let the graver lift as it approaches a thin bank or the plain panel.
    pixels[i] -=
      pixels[i + 1] * Math.max(0, Math.min(1, (pixels[i] - 100) / 62));
    pixels[i + 1] = 0;
  }
  // Bake short-range occlusion into green so narrow recesses shade naturally
  // without an extra texture lookup per neighbour during every flip.
  const stride = canvas.width * 4;
  // Closely spaced radial samples keep the shaded band at the base
  // of a cut, including along diagonals. The grain stays on the shell.
  const offsets = [8, 2 * stride, stride + 4, stride - 4,
    16, 4 * stride, 3 * stride + 12, 3 * stride - 12];
  for (let y = 4; y < canvas.height - 4; y++) {
    for (let x = 4; x < canvas.width - 4; x++) {
      const i = y * stride + 4 * x;
      let shade = 0;
      for (const offset of offsets) {
        shade += Math.max(0, pixels[i - offset] + pixels[i + offset] - 2 * pixels[i]);
      }
      if (shade > 0) {
        const grain = 0.48 * noise(x * .42, y * .42)
          + 0.31 * noise(x * .13, y * .51 + x * .11);
        pixels[i + 1] = shade * .163 * (1 + grain);
      }
    }
  }
  c.putImageData(image, 0, 0);
  const mask = `radial-gradient(ellipse ${r / 6}% ${r / 7.5}% at ${x / 6}% ${y / 7.5}%, transparent 90%, black 110%)`;
  cached = { rim, outline, canvas, mask };
  return cached;
}

// Precompute the satin relief for swatches and devices without WebGL.
let still;
export function carvedStill() {
  if (still) return still;
  const { canvas } = carving();
  still = canvas.cloneNode();
  const ctx = still.getContext("2d");
  const img = canvas.getContext("2d").getImageData(0, 0, 1200, 1500);
  const a = img.data,
    src = a.slice();
  for (let i = 0; i < a.length; i += 4) {
    const dx = (src[i + 8] ?? 85) - (src[i - 8] ?? 85),
      dy = (src[i + 9600] ?? 85) - (src[i - 9600] ?? 85);
    const tone =
      228 -
      src[i + 1] * 0.14 +
      Math.sin((i / 4800) * 0.013 + (i % 4800) * 0.002) * 4 +
      0.42 * dx +
      0.54 * dy +
      0.055 * (src[i] - 85);
    a[i] = tone + 9;
    a[i + 1] = tone + 1;
    a[i + 2] = tone;
  }
  ctx.putImageData(img, 0, 0);
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(eyelet.x * 2, eyelet.y * 2, eyelet.r * 2, 0, Math.PI * 2);
  ctx.fill();
  return still;
}
