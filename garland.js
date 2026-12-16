const cols = 19,
  rows = 10;
export const directions = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
export function freshGarland() {
  return {
    beads: [6, 5, 4, 3, 2].map((x) => [x, 5]),
    star: [11, 5],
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
export function advanceGarland(state, dt) {
  state.elapsed += dt;
  const interval = Math.max(0.105, 0.26 - state.score * 0.009);
  if (state.elapsed < interval) return true;
  state.elapsed -= interval;
  state.direction = state.turns.shift() || state.direction;
  const { beads, star, direction } = state;
  const x = beads[0][0] + direction[0],
    y = beads[0][1] + direction[1];
  if (x < 0 || x >= cols || y < 0 || y >= rows) return false;
  const eat = x === star[0] && y === star[1];
  if (!eat) beads.pop();
  if (beads.some(([a, b]) => x === a && y === b)) return false;
  beads.unshift([x, y]);
  if (eat) {
    state.score++;
    // Keep a free place for a star even if the garland fills the board.
    if (beads.length === rows * cols) beads.pop();
    const occupied = new Set(beads.map(([a, b]) => b * cols + a));
    const free = [];
    for (let i = 0; i < rows * cols; i++) if (!occupied.has(i)) free.push(i);
    const cell = free[Math.floor(Math.random() * free.length)];
    state.star = [cell % cols, Math.floor(cell / cols)];
  }
  return true;
}

export function garlandArt(die, ink) {
  const ball = "M-4 -10v-4h8v4 A11 11 0 1 1 -4 -10Z";
  const beads = [
    die(ball, ink, "M-10 -3 Q0 3 10 -3 M-10 2 Q0 8 10 2 M-4 -10 h8"),
    die(ball, ink, "M0 -10 Q-11 0 0 11 Q11 0 0 -10 M-4 -10 h8"),
  ];
  const bell = die(
    "M-13 7Q-9 4 -9 -2 Q-8 -11 0 -11 Q8 -11 9 -2 Q9 4 13 7 Q0 11 -13 7Z M-3 9Q0 17 3 9Z M-3 -11 C-5 -18 5 -18 3 -11Z",
    ink,
    "M-11 4 Q0 7 11 4 M-6 1 Q-6 -6 -3 -7",
  );
  const star = die(
    "M0 -15 L4 -5 15 -5 6 2 9 14 0 7 -9 14 -6 2 -15 -5 -4 -5Z",
    ink,
    "M0 -15V0 L9 14 M-9 14L0 0 15 -5 M0 0L-15 -5",
  );
  return (ctx, { beads: chain, star: target }) => {
    const center = ([x, y]) => [21 + x * 31, 20.5 + y * 31];
    const cord = new Path2D();
    cord.roundRect(4, 4, 592, 312, 11);
    cord.moveTo(...center(chain[0]));
    for (const part of chain.slice(1)) cord.lineTo(...center(part));
    ctx.save();
    ctx.strokeStyle = ink ? "#8c2229" : "#57473288";
    ctx.lineWidth = 1.6;
    ctx.stroke(cord);
    if (!ink) {
      ctx.translate(1.2, 1.5);
      ctx.strokeStyle = "#fffe";
      ctx.stroke(cord);
    }
    ctx.restore();
    function place(sprite, cell) {
      const [x, y] = center(cell);
      ctx.drawImage(sprite, x - 40, y - 24, 80, 240);
    }
    chain.forEach((cell, i) => place(i === 0 ? bell : beads[i % 2], cell));
    place(star, target);
  };
}
