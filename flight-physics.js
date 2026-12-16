export const width = 600,
  height = 320,
  deerX = 98,
  ground = 265;
const obstacles = [
  { kind: "gift", half: 22, height: 54 },
  { kind: "tree", half: 23, height: 78 },
  { kind: "cane", half: 13, height: 60 },
  { kind: "gingerbread", half: 20, height: 54 },
];
const gravity = 1140;
export function fresh() {
  return {
    lift: 0,
    speed: 0,
    distance: 0,
    score: 0,
    next: 2,
    items: [
      { ...obstacles[0], x: 241 },
      { ...obstacles[1], x: 590 },
    ],
  };
}
export function jump(run) {
  if (run.lift === 0) run.speed = 555;
}
export function advance(run, dt) {
  const pace = Math.min(405, 285 + run.score * 5);
  run.distance += pace * dt;
  run.lift += run.speed * dt - (gravity * dt * dt) / 2;
  run.speed -= gravity * dt;
  if (run.lift <= 0) run.lift = run.speed = 0;
  for (const item of run.items) {
    item.x -= pace * dt;
    // The crown narrows near the tip. Leave the antlers and tail out of collisions.
    const half =
      item.kind === "tree"
        ? Math.max(3, item.half * (1 - run.lift / item.height))
        : item.half;
    if (Math.abs(item.x - deerX) < half + 21 && run.lift < item.height - 3)
      return false;
    if (!item.passed && item.x + item.half < deerX - 21) {
      item.passed = true;
      run.score++;
    }
  }
  if (run.items[0].x < -40) run.items.shift();
  const last = run.items.at(-1);
  // Always allow time to land before the next takeoff, even at full pace.
  if (last.x < width) {
    run.items.push({
      ...obstacles[run.next],
      x: last.x + (pace + 5) * (1.21 + Math.random() * 0.38),
    });
    run.next = (run.next + 1) % obstacles.length;
  }
  return true;
}
