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
  const sock = die(
    "M-16 -18Q-19 -18 -19 -15V-10Q-19 -7 -16 -7V8Q-16 18 -5 18H10C22 18 22 2 11 2H4V-7Q7 -7 7 -10V-15Q7 -18 4 -18Z",
    ink,
    "M-16 -7H4 M-15 -15v5 M-10 -15v5 M-5 -15v5 M0 -15v5 M-16 7Q-5 7 -5 18 M11 2Q4 10 11 18 M-12 -3L-6 1L0 -3 M-12 1L-6 5L0 1",
  );
  const cookie = die(
    "M-5 -17Q0 -20 5 -17Q11 -18 13 -12Q19 -9 17 -3Q21 2 16 7Q16 13 10 14Q7 20 1 18Q-5 21 -9 16Q-16 16 -16 9Q-21 5 -18 0Q-20 -6 -15 -9Q-14 -15 -8 -15Z",
    ink,
    "M-13 0a13 13 0 1 0 26 0a13 13 0 1 0 -26 0 M0 -10L3 -3L10 -3L5 2L6 9L0 5L-6 9L-5 2L-10 -3L-3 -3Z",
  );
  return (ctx, { trail, cookie: target, direction }) => {
    const frame = new Path2D();
    frame.roundRect(4, 4, 592, 312, 12);
    const knit = new Path2D();
    knit.moveTo(...center(trail.at(-1)));
    for (let i = trail.length - 2; i > 0; i--) knit.lineTo(...center(trail[i]));
    const [x, y] = center(trail[0]);
    knit.lineTo(x - direction[0] * 21, y - direction[1] * 21);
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
    if (ink) stroke(knit, 16, "#000");
    else {
      stroke(knit, 17, "#45342570", 1.6);
      stroke(knit, 17, "#fffffffa", -1.4);
      stroke(knit, 15, "#dbd8d2");
      stroke(knit, 11, "#e9e7e3");
    }
    ctx.lineCap = "butt";
    ctx.setLineDash([5, 8]);
    if (ink) ctx.globalCompositeOperation = "destination-out";
    stroke(knit, 15, ink ? "#fffd" : "#554b403d");
    if (!ink) stroke(knit, 15, "#fffb", -1);
    ctx.restore();
    function stamp(sprite, cell, flip) {
      ctx.save();
      ctx.translate(...center(cell));
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(sprite, -40, -24, 80, 240);
      ctx.restore();
    }
    stamp(sock, trail[0], direction[0] < 0);
    stamp(cookie, target);
  };
}
