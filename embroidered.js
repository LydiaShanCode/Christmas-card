import { paperGrain } from "./cardstock";

export const embroideredStock = "Embroidered cardstock";
let plate, rim;

// Repeat a pair of punches around the perimeter. The corner rosette belongs
// to both adjacent runs, so each run skips its last flower.
export function lacePlate() {
  if (plate) return plate;
  plate = document.createElement("canvas");
  plate.width = 1200;
  plate.height = 1500;
  const c = plate.getContext("2d");
  function oval(x, y, a, b = a) {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    c.fill();
  }
  function radial(count, draw) {
    c.save();
    for (let i = 0; i < count; i++) {
      draw(i);
      c.rotate(Math.PI * 2 / count);
    }
    c.restore();
  }
  function edge(draw) {
    c.save();
    for (const count of [6, 8, 6, 8]) {
      const length = count === 6 ? 1200 : 1500;
      const pitch = (length - 200) / count;
      for (let i = 0; i < count; i++) {
        c.save();
        c.translate(100 + pitch * i, 100);
        c.scale(pitch / 165, 1);
        draw(i, count);
        c.restore();
      }
      c.translate(length, 0);
      c.rotate(Math.PI / 2);
    }
    c.restore();
  }
  c.beginPath();
  c.roundRect(32, 32, 1136, 1436, 80);
  c.fill();
  edge(i => {
    oval(0, 0, 90);
    radial(24, () => oval(0, -84, 14, 12));
    if (!i) {
      c.save();
      c.rotate(-Math.PI / 4);
      oval(0, -105, 22, 22);
      oval(0, -125, 10);
      c.restore();
    }
  });
  c.globalCompositeOperation = "destination-out";
  edge((i, count) => {
    radial(24, j => {
      if (j === 6 || j === 18 || (!i && j === 12)) return;
      if (i || j < 10 || j > 14) oval(0, -86, 4.6, 5);
      c.fill(new Path2D("M-5 -72 Q0 -75 5 -72 L6 -61 Q0 -58 -6 -61Z"));
    });
    if (i % 2) {
      // Diamond mesh inside a solid ring.
      c.save();
      c.rotate(Math.PI / 4);
      for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) {
        if (x*x + y*y > 10) continue;
        c.fillRect(x*12-3.8,y*12-3.8,7.6,7.6);
      }
      c.restore();
    } else {
      oval(0, 0, 7);
      radial(10, () => {
        c.fill(new Path2D("M0 -13 C-4 -19 -13 -33 0 -43 C13 -33 4 -19 0 -13"));
        c.rotate(Math.PI / 10);
        oval(0,-43,5,9);
      });
    }
    if (!i) oval(-77, -77, 6);
    // The little fans bridge the spaces between the larger wheel motifs.
    for (const side of [-1,1]) {
      c.save();
      c.translate(82.5,0);
      c.scale(side,1);
      for (const path of [
        "M3 -16 Q6 -34 14 -46 Q15 -32 3 -16",
        "M3 -4 Q7 30 24 54 Q13 51 3 36Z",
        "M3 44 Q15 61 39 68 Q18 69 3 59Z",
        "M3 66 Q11 74 24 76 Q16 82 3 80Z",
      ]) {
        if ((!i && side < 0) || (i === count-1 && side > 0)) continue;
        c.fill(new Path2D(path));
      }
      c.restore();
    }
    if (i && i !== count-1) oval(82.5,-27,3.5,7);
  });
  // A narrow pressed lip follows each perforation, lit from upper left.
  rim = document.createElement("canvas");
  rim.width = plate.width;
  rim.height = plate.height;
  const r = rim.getContext("2d");
  const edgePixels = r.createImageData(rim.width, rim.height);
  const a = c.getImageData(0, 0, rim.width, rim.height).data;
  const stride = 4 * (rim.width + 1);
  for (let i = 3; i < a.length; i += 4) {
    if (!a[i]) continue;
    const slope = a[i+stride] - a[i-stride];
    if (!slope) continue;
    const value = slope > 0 ? 255 : 48;
    edgePixels.data.fill(value, i-3, i);
    edgePixels.data[i] = Math.abs(slope) * (slope > 0 ? .78 : .24);
  }
  r.putImageData(edgePixels,0,0);
  return plate;
}

export function cutLace(c) {
  c.save();
  c.globalCompositeOperation = "destination-in";
  c.drawImage(lacePlate(), 0, 0);
  c.globalCompositeOperation = "source-atop";
  c.drawImage(rim, 0, 0);
  c.restore();
}

// A dry impression skips raised fibres in clusters. Leave a dense black
// core so hairlines remain visible at phone size.
export function uptake(tooth) {
  return Math.max(.09, Math.min(.995, .95 - .037*tooth - .16*Math.max(0,tooth-1.8)));
}

export function usesTexturedInk(doc) {
  return doc.m === 7 && (doc.embroidered === true || doc.scalloped === true);
}

export function gamePrinter(ctx, placement) {
  const {width, height} = ctx.canvas;
  const paper = document.createElement("canvas");
  paper.width = width;
  paper.height = height;
  const c = paper.getContext("2d");
  const ink = c.createImageData(width, height);
  const pulp = paperGrain(width, height);
  for (let i=0; i<pulp.length; i++) {
    ink.data[i*4+3] = 255 * uptake(pulp[i]);
  }
  c.putImageData(ink, 0, 0);
  return () => {
    ctx.save();
    ctx.resetTransform();
    ctx.globalCompositeOperation = "source-in";
    ctx.drawImage(paper,0,0);
    ctx.restore();
    placement?.pearl?.game(ctx.canvas, placement);
  };
}
