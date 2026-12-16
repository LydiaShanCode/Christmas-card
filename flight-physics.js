export const width = 600,
  height = 320,
  birdX = 106,
  radius = 10;
export const opening = 119,
  spacing = 212;
export function fresh() {
  return {
    y: 160,
    speed: 0,
    time: 0,
    score: 0,
    gates: [
      { x: 332, y: 151 },
      { x: 544, y: 194 },
    ],
  };
}

export function advance(run, dt) {
  run.time += dt;
  run.speed += 665 * dt;
  run.y += run.speed * dt;
  if (run.y < radius || run.y > height - radius) return false;
  for (const gate of run.gates) {
    gate.x -= Math.min(179, 122 + run.score * 1.8) * dt;
    const depth = Math.abs(run.y - gate.y) - opening / 2;
    const reach = Math.min(27, Math.max(0, depth + radius) * 0.4);
    if (depth > -radius && Math.abs(gate.x - birdX) < radius + reach)
      return false;
    if (!gate.passed && gate.x < birdX - 37) {
      gate.passed = true;
      run.score++;
    }
  }
  if (run.gates[0].x < -32) run.gates.shift();
  const last = run.gates.at(-1);
  if (last.x < width + 32 - spacing) {
    run.gates.push({
      x: last.x + spacing,
      y: Math.max(105, Math.min(215, last.y + Math.random() * 130 - 65)),
    });
  }
  return true;
}
