// One continuous half-profile in 600 × 750 design units. The shadow, cutout
// and closed WebGL mesh all follow the same scallops.
const profile =
  "M300 4 C341 4 324 54 412 54 Q462 54 491 31 Q501 33 500 48 C534 27 580 58 556 90 C601 94 591 129 577 151 C540 219 608 260 565 313 Q608 356 570 391 C605 434 547 500 578 560 Q602 608 574 634 Q604 683 541 683 Q540 714 495 699 Q490 718 474 710 C416 688 380 710 364 733 Q360 746 341 746 L300 746";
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
  // Rounded ribs and chisel grooves. Brightness encodes elevation, not ink.
  function rib(d, w, h = 195, base = 65) {
    const p = new Path2D(d);
    for (let i = 0; i < 14; i++) {
      const v = Math.round(
        base + (h - base) * Math.sin(((i / 14) * Math.PI) / 2),
      );
      c.strokeStyle = "rgb(" + v + "," + v + "," + v + ")";
      c.lineWidth = w * (1 - i / 14);
      c.stroke(p);
    }
  }
  function leaf(d, w = 12) {
    const p = new Path2D(d + "Z");
    c.fillStyle = "#dedede";
    c.fill(p);
    c.save();
    c.clip(p);
    rib(d + "Z", w * 2, 46, 220);
    c.restore();
  }
  for (let side = 0; side < 2; side++) {
    c.save();
    if (side) {
      c.translate(600, 0);
      c.scale(-1, 1);
    }
    rib(profile, 19);
    rib("M301 13 C334 14 329 71 417 70 Q469 69 494 43", 10);
    rib(
      "M316 52 C364 101 464 61 502 141 C546 233 481 290 540 342 Q564 365 540 405 C493 494 553 558 506 621 C478 664 409 637 352 689",
      5,
      144,
    );
    // The folded blades spring from an inward curling volute.
    const spray = () => {
      leaf(
        "M556 275 C583 226 535 196 522 140 C505 88 578 66 552 117 C538 142 539 166 547 189 C539 132 568 84 585 116 C554 159 598 222 556 275",
        14,
      );
      leaf("M553 248 C547 162 453 135 476 101 C506 65 505 162 553 248", 11);
      leaf("M546 229 C513 171 465 195 460 164 C462 131 512 161 546 229", 10);
      leaf(
        "M523 142 C522 84 478 87 507 60 C532 40 557 52 551 74 Q522 77 523 142",
        10,
      );
      rib(
        "M559 161 C548 204 593 248 552 288 C532 304 517 271 538 269 Q548 269 544 277",
        12,
      );
      rib("M543 190 Q533 137 549 115", 4, 150);
      rib("M530 198 Q500 159 471 162", 3, 155);
    };
    spray();
    c.save();
    c.translate(0, 739);
    c.scale(1, -1);
    spray();
    c.restore();
    rib("M555 302 C500 348 591 374 549 427", 11);
    rib("M562 330 Q594 354 560 384", 9);
    rib("M355 722 C405 660 452 704 493 683", 14);
    rib("M299 19 Q355 50 305 84", 7);
    leaf("M300 79 Q299 36 316 37 Q338 44 300 79", 6);
    c.restore();
  }
  // Fluted scallop, with shorter lobes at the outer edges.
  for (let i = -4; i <= 4; i++) {
    c.save();
    c.translate(300, 738);
    c.rotate(i * 0.275);
    const h = 94 - i * i * 1.65;
    leaf(
      `M0 -2 Q-6 -30 -12 -${h - 16} C-17 -${h + 6} 17 -${h + 6} 12 -${h - 16} Q6 -30 0 -2`,
      9,
    );
    c.restore();
  }
  rib("M260 737 Q300 733 340 737", 10);
  cached = { rim, outline, canvas };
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
      219 +
      Math.sin((i / 4800) * 0.013 + (i % 4800) * 0.002) * 4 +
      0.42 * dx +
      0.54 * dy +
      0.12 * (src[i] - 85);
    a[i] = tone + 6;
    a[i + 1] = tone + 3;
    a[i + 2] = tone;
  }
  ctx.putImageData(img, 0, 0);
  return still;
}
