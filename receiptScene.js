import { envelopeStock } from "./cardstock";
import { waxImpression } from "./render";
import { initials } from "./sender";
import waxUrl from "./wax-stag.png";
import laceUrl from "./round-lace.png";
import giftUrl from "./tools/gift.png";
import grainUrl from "./base/brands/quiet-luxury/stock.png";

async function image(url) {
  const el = new Image();
  el.src = url;
  await el.decode();
  return el;
}

function layer(width, height) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  return el.getContext("2d");
}

function tint(image, color, mode) {
  const c = layer(image.width, image.height);
  c.drawImage(image, 0, 0);
  c.globalCompositeOperation = mode;
  c.fillStyle = color;
  c.fillRect(0, 0, image.width, image.height);
  c.globalCompositeOperation = "destination-in";
  c.drawImage(image, 0, 0);
  return c.canvas;
}

const ease = (t, start, end) => {
  const p = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return p * p * (3 - 2 * p);
};

// Use the editor's paper and wax artwork. Cache the folded pieces so a frame
// only needs to move the flap, pocket and letter in their respective planes.
export async function receiptScene(ctx, doc, motif) {
  const monogram = initials(doc.sender);
  const [wax, lace, grain, gift, die] = await Promise.all([
    image(waxUrl),
    image(laceUrl),
    image(grainUrl),
    doc.gift && image(giftUrl),
    (monogram || motif !== "Stag") && image(waxImpression(motif, monogram)),
  ]);
  const bg = layer(ctx.canvas.width, ctx.canvas.height);
  bg.fillStyle = getComputedStyle(
    document.querySelector("main"),
  ).backgroundColor;
  bg.fillRect(0, 0, bg.canvas.width, bg.canvas.height);
  bg.globalCompositeOperation = "luminosity";
  bg.fillStyle = bg.createPattern(grain, "repeat");
  bg.fillRect(0, 0, bg.canvas.width, bg.canvas.height);
  const plate = tint(
    lace,
    getComputedStyle(document.querySelector(".serving-paper")).backgroundColor,
    "multiply",
  );
  const paper = envelopeStock(doc.env);
  const back = layer(760, 608),
    front = layer(760, 608),
    flap = layer(760, 608);
  const sheet = new Path2D();
  sheet.roundRect(0, 0, 760, 608, 12);
  function fold(c, path, shade) {
    c.save();
    c.clip(sheet);
    c.clip(path);
    c.drawImage(paper, 114, 0, 812, 650, 0, 0, 760, 608);
    c.fillStyle = shade;
    c.fillRect(0, 0, 760, 608);
    c.strokeStyle = "#ffddbc80";
    c.lineWidth = 2;
    c.stroke(path);
    c.restore();
  }
  fold(back, sheet, "#31100730");
  fold(
    front,
    new Path2D(
      "M0 0 Q0 24 61 61 L296 280 H464 L699 61 Q760 24 760 0 V608 H0 Z",
    ),
    "#48060015",
  );
  fold(
    front,
    new Path2D(
      "M0 608 Q0 570 38 535 L258 310 Q281 286 304 286 H456 Q479 286 502 310 L722 535 Q760 570 760 608 Z",
    ),
    "#3f080009",
  );
  fold(
    flap,
    new Path2D(
      "M0 0 H760 Q760 30 730 61 L410 359 Q380 389 350 359 L30 61 Q0 30 0 0 Z",
    ),
    "#ffd2a610",
  );
  const seal = layer(200, 200);
  seal.drawImage(
    doc.wax === "#921518" ? wax : tint(wax, doc.wax, "color"),
    0,
    0,
    200,
    200,
  );
  if (die) {
    const color = seal.createRadialGradient(75, 65, 6, 100, 100, 74);
    color.addColorStop(0, monogram && doc.wax === "#921518" ? "#a50b0c" : doc.wax);
    color.addColorStop(1, monogram ? "#760608" : "#500404");
    seal.fillStyle = color;
    seal.beginPath();
    seal.arc(monogram ? 97.5 : 100, monogram ? 102.2 : 100, monogram ? 75.8 : 72, 0, Math.PI * 2);
    seal.fill();
    if (monogram) seal.drawImage(die, 21.7, 26.4, 151.6, 151.6);
    else seal.drawImage(tint(die, "#e68b79", "source-in"), 34, 34, 132, 132);
  }

  function letter(drawCard) {
    ctx.shadowColor = "#30201429";
    ctx.shadowOffsetY = 6;
    ctx.shadowBlur = 14;
    ctx.scale(560 / 736, 560 / 736);
    drawCard();
  }
  let settled;
  return (t, drawCard) => {
    if (settled) {
      ctx.drawImage(settled.canvas, 0, 0);
      ctx.save();
      ctx.translate(432, 540);
      letter(drawCard);
      ctx.restore();
      return;
    }
    ctx.drawImage(bg.canvas, 0, 0);
    const opening = ease(t, 0.68, 1.52);
    const hinge = Math.cos(opening * Math.PI);
    const lift = ease(t, 1.35, 2.25);
    const settle = ease(t, 2.25, 3.45);
    const drop = 100 * ease(t, 0.68, 1.48) + 294 * lift;
    // Pull back while the letter clears the pocket so its turning corners
    // and the lifted flap stay inside the portrait frame.
    const zoom = 1 - 0.27 * ease(t, 0.7, 2.12) * (1 - ease(t, 2.65, 3.55));
    ctx.save();
    ctx.translate(432, 540);
    ctx.scale(zoom, zoom);
    ctx.translate(-432, -540);
    const pocketY = 540 + drop * (1 - settle);
    const flapHeight = hinge + 2 * settle;
    const clear = t >= 2.25;
    if (settle) {
      ctx.save();
      ctx.globalAlpha = settle;
      ctx.drawImage(plate, 38, 146, 788, 788);
      ctx.restore();
    }
    function pocket(top) {
      ctx.save();
      ctx.translate(432, pocketY);
      ctx.rotate(0.044 * settle);
      ctx.translate(-380, -304);
      ctx.shadowColor = "#2c100523";
      ctx.shadowBlur = 9;
      ctx.shadowOffsetY = 4;
      if (!top) ctx.drawImage(back.canvas, 0, 0);
      if (top) ctx.drawImage(front.canvas, 0, 0);
      if (top ? flapHeight >= 0 : flapHeight < 0) {
        ctx.save();
        ctx.scale(1, flapHeight);
        ctx.drawImage(flap.canvas, 0, 0);
        ctx.restore();
      }
      if (top && t < 0.85) {
        ctx.globalAlpha = 1 - ease(t, 0.56, 0.85);
        ctx.drawImage(seal.canvas, 304, 267, 152, 152);
      }
      ctx.restore();
    }
    pocket(false);
    if (clear) pocket(true);
    ctx.save();
    ctx.translate(432, 540 + (drop - 625 * lift) * (1 - ease(t, 2.25, 3.1)));
    ctx.rotate((Math.PI / 2) * (1 - ease(t, 2.25, 3.21)));
    ctx.shadowColor = "#30201429";
    ctx.shadowOffsetY = 6;
    ctx.shadowBlur = 14;
    if (gift && lift) {
      ctx.save();
      ctx.translate(176 * settle, -96 * lift + 288 * settle);
      ctx.rotate(0.14);
      ctx.drawImage(gift, -126, -169, 252, 338);
      ctx.restore();
    }
    // Once the envelope settles only the letter moves during the flip.
    if (t >= 3.55) {
      settled = layer(ctx.canvas.width, ctx.canvas.height);
      settled.drawImage(ctx.canvas, 0, 0);
    }
    letter(drawCard);
    ctx.restore();
    if (!clear) pocket(true);
    ctx.restore();
  };
}
