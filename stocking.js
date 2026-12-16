const cols = 15,
  rows = 8;
export const directions = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
export function freshStocking() {
  return {
    trail: [5, 4, 3, 2, 1].map((x) => [x, 4]),
    cookie: [10, 4],
    direction: [1, 0],
    turns: [],
    elapsed: 0,
    score: 0,
  };
}
export function steer(state, direction) {
  const previous = state.turns.at(-1) || state.direction;
  if (
    direction &&
    state.turns.length < 2 &&
    direction[0] * previous[0] + direction[1] * previous[1] === 0
  )
    state.turns.push(direction);
}
export function advanceStocking(state, dt) {
  state.elapsed += dt;
  const interval = Math.max(0.105, 0.26 - state.score * 0.009);
  if (state.elapsed < interval) return true;
  state.elapsed -= interval;
  state.direction = state.turns.shift() || state.direction;
  const { trail, cookie, direction } = state;
  const x = trail[0][0] + direction[0],
    y = trail[0][1] + direction[1];
  if (x < 0 || x >= cols || y < 0 || y >= rows) return false;
  const eat = x === cookie[0] && y === cookie[1];
  if (!eat) trail.pop();
  if (trail.some(([a, b]) => x === a && y === b)) return false;
  trail.unshift([x, y]);
  if (eat) {
    state.score++;
    // Keep a free place for a cookie even if the stocking fills the board.
    if (trail.length === rows * cols) trail.pop();
    const occupied = new Set(trail.map(([a, b]) => b * cols + a));
    const free = [];
    for (let i = 0; i < rows * cols; i++) if (!occupied.has(i)) free.push(i);
    const cell = free[Math.floor(Math.random() * free.length)];
    state.cookie = [cell % cols, Math.floor(cell / cols)];
  }
  return true;
}

export const center = ([x, y]) => [27 + x * 39, 23.5 + y * 39];

export function stockingArt(die, ink) {
  const cookie = die(
    "M-5 -17Q0 -20 5 -17Q11 -18 13 -12Q19 -9 17 -3Q21 2 16 7Q16 13 10 14Q7 20 1 18Q-5 21 -9 16Q-16 16 -16 9Q-21 5 -18 0Q-20 -6 -15 -9Q-14 -15 -8 -15Z",
    ink,
    "M-13 0a13 13 0 1 0 26 0a13 13 0 1 0 -26 0 M0 -10L3 -3L10 -3L5 2L6 9L0 5L-6 9L-5 2L-10 -3L-3 -3Z",
  );
  return (ctx, { trail, cookie: target, direction }) => {
    const frame = new Path2D();
    frame.roundRect(4, 4, 592, 312, 12);
    // The heel follows the last segment, even while the cuff turns a corner.
    const tail = trail.at(-1);
    const [hx, hy] = center(tail);
    const dx = trail.at(-2)[0] - tail[0], dy = trail.at(-2)[1] - tail[1];
    function available(side) {
      const x = tail[0] + side * dy, y = tail[1] - side * dx;
      return x >= 0 && x < cols && y >= 0 && y < rows &&
        ![target, ...trail].some(([a, b]) => a === x && b === y);
    }
    const side = available(1) ? 1 : available(-1) ? -1 : 0;
    const length = side ? 38 : 10;
    const heel = new DOMMatrix([dx, dy, -dy * (side || 1), dx * (side || 1), hx, hy]);
    const knit = new Path2D();
    const start = heel.transformPoint({x: 0, y: -length});
    knit.moveTo(start.x, start.y);
    for (let i = trail.length - 1; i > 0; i--) {
      const [x, y] = center(trail[i]);
      const radius = i === trail.length - 1 ? Math.min(12, length) : 14;
      knit.arcTo(x, y, ...center(trail[i - 1]), radius);
    }
    const [x, y] = center(trail[0]);
    knit.lineTo(x, y);
    const lead = new DOMMatrix([direction[0], direction[1], -direction[1], direction[0], x, y]);
    const cuff = new Path2D();
    const band = new Path2D();
    band.roundRect(-7, -13, 18, 26, 3);
    cuff.addPath(band, lead);
    const seams = new Path2D();
    seams.addPath(new Path2D("M-10 -4 Q3 -5 4 10"), heel);
    if (length > 15) {
      const toe = new Path2D();
      toe.moveTo(-10, -length + 6);
      toe.quadraticCurveTo(0, -length + 12, 10, -length + 6);
      seams.addPath(toe, heel);
    }
    const ribs = new Path2D();
    for (let v = -9; v <= 9; v += 4.5) {
      ribs.moveTo(-3, v);
      ribs.lineTo(7, v);
    }
    seams.addPath(ribs, lead);
    const stitches = new Path2D();
    for (let i = 1; i < trail.length; i++) {
      const [u, v] = center(trail[i]);
      const [a, b] = center(trail[i - 1]);
      const angle = Math.atan2(b - v, a - u) * 180 / Math.PI;
      const along = new DOMMatrix().translate(u, v).rotate(angle);
      stitches.addPath(new Path2D("M15 -7L19 0L15 7 M21 -7L25 0L21 7"), along);
    }
    ctx.save();
    ctx.lineJoin = ctx.lineCap = "round";
    function stroke(path, size, color, offset = 0) {
      ctx.save();
      ctx.translate(offset, offset);
      ctx.lineWidth = size;
      ctx.strokeStyle = color;
      ctx.stroke(path);
      ctx.restore();
    }
    stroke(frame, 1.4, ink ? "#000" : "#57473266");
    if (!ink) stroke(frame, 1.4, "#fffe", 1);
    // Cut away the middle of each relief pass so the actual card grain
    // remains visible between the illuminated and shadowed edges.
    function press(paint) {
      if (ink) return paint("#000");
      for (const [offset, color] of [[2,"#271e1850"], [1,"#241b16ac"], [-1.2,"#ffffff"]]) {
        ctx.save();
        ctx.translate(offset * .72, offset);
        paint(color);
        ctx.restore();
      }
      ctx.globalCompositeOperation = "destination-out";
      paint("#000");
      ctx.globalCompositeOperation = "source-over";
      paint("#4b392918");
    }
    press(color => stroke(knit, 21, color));
    if (!ink) {
      press(color => stroke(knit, 18, color));
      stroke(knit, 15, "#ffffff20");
    }
    press(color => {
      ctx.fillStyle = color;
      ctx.fill(cuff);
    });
    if (ink) ctx.globalCompositeOperation = "destination-out";
    stroke(stitches, 1, ink ? "#fff8" : "#30211570");
    stroke(seams, 1.2, ink ? "#fffd" : "#30211599");
    if (!ink) {
      stroke(stitches, 1, "#fffc", .85);
      stroke(seams, 1, "#fffe", 1);
    }
    ctx.restore();
    function stamp(sprite, cell) {
      ctx.save();
      ctx.translate(...center(cell));
      ctx.drawImage(sprite, -40, -24, 80, 240);
      ctx.restore();
    }
    stamp(cookie, target);
  };
}
