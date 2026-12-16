import {
  freshGarland,
  advanceGarland,
  directions,
  steer,
  garlandArt,
} from "./garland";
import React, { useEffect, useRef, useState } from "react";
import { Button } from "./base";
import { W, H } from "./render";
import "./flight.css";

import {
  width,
  height,
  birdX,
  opening,
  fresh,
  advance,
} from "./flight-physics";

// Press each silhouette once. The transparent face lets the card grain show through.
function die(path, ink, detail = "", origin = 24) {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 720;
  const c = canvas.getContext("2d");
  c.scale(3, 3);
  c.translate(40, origin);
  const shape = new Path2D(path);
  if (ink) {
    c.fillStyle = "#8c2229";
    c.fill(shape);
  } else {
    for (const [offset, color] of [
      [1.8, "#25170945"],
      [0.9, "#3423108c"],
      [-0.9, "#fffffffa"],
    ]) {
      c.save();
      c.translate(offset * 0.7, offset);
      c.fillStyle = color;
      c.fill(shape);
      c.restore();
    }
    c.globalCompositeOperation = "destination-out";
    c.fill(shape);
    c.globalCompositeOperation = "source-over";
    const face = c.createLinearGradient(-24, 0, 24, 9);
    face.addColorStop(0, "#ffffff84");
    face.addColorStop(0.5, "#88776226");
    face.addColorStop(1, "#2e211450");
    c.fillStyle = face;
    c.fill(shape);
  }
  if (detail) {
    const etch = new Path2D(detail);
    c.lineWidth = 1.1;
    c.strokeStyle = ink ? "#fff9" : "#30211580";
    c.stroke(etch);
    c.translate(0, 1);
    c.strokeStyle = "#fffb";
    c.stroke(etch);
  }
  return canvas;
}

function artwork(ink) {
  const trees = [1, -1].map((direction) => {
    let path = "",
      detail = "";
    for (let i = 0; i < 7; i++) {
      const y = direction * i * 27,
        w = 15 + i * 2;
      const base = y + direction * 43;
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const branch = y + direction * (16 + j * 6);
          const tip = sign * w * (0.34 + j * 0.16);
          detail += `M0 ${branch} q${tip * 0.3} ${direction * 8} ${tip} ${direction * 10}`;
        }
      }
      path += `M0 ${y} Q${w * 0.4} ${y + direction * 24} ${w} ${base} Q0 ${base - direction * 9} ${-w} ${base} Q${-w * 0.4} ${y + direction * 24} 0 ${y}Z`;
      detail += `M${-w} ${base} Q0 ${base - direction * 9} ${w} ${base}`;
    }
    detail += `M0 ${direction * 6} v${direction * 205}`;
    return die(path, ink, detail, direction > 0 ? 24 : 216);
  });
  const body = die(
    "M-11 -4 L-25 -10 L-19 -1 L-24 3 L-12 3 Q0 18 12 4 L19 0 L13 -2 Q10 -15 0 -9 Z",
    ink,
    "M6 -4h2 M-9 3 Q0 9 8 3",
  );
  const wing = die(
    "M1 1 Q-2 -10 -20 -15 Q-15 6 -2 5Z",
    ink,
    "M-14 -9 Q-10 -2 -5 0",
  );
  return { trees, body, wing };
}

export function CardGame({ layer, ink, enabled }) {
  const garland = layer.kind === "Garland";
  const start = garland ? freshGarland : fresh;
  const stepGame = garland ? advanceGarland : advance;
  const gesture = useRef(null);
  const canvas = useRef(null),
    run = useRef(null);
  const [score, setScore] = useState(null);
  const [running, setRunning] = useState(false);
  const play = (direction) => {
    if (!enabled) return;
    if (!run.current) run.current = start();
    if (garland) steer(run.current, direction);
    else run.current.speed = -220;
    setRunning(true);
    setScore(null);
    canvas.current.focus({ preventScroll: true });
  };
  useEffect(() => {
    const ctx = canvas.current.getContext("2d");
    const drawGarland = garland && garlandArt(die, ink);
    const sprites = garland ? null : artwork(ink);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    function paint(state) {
      ctx.clearRect(0, 0, width, height);
      if (drawGarland) return drawGarland(ctx, state);
      const { trees, body, wing } = sprites;
      ctx.strokeStyle = ink ? "#921518" : "#49362666";
      for (const y of [1, height - 2]) {
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fillRect(0, y, width, 1);
        ctx.fillStyle = "#fffc";
        ctx.fillRect(0, y + 1, width, 1);
      }
      for (const { x, y } of state.gates) {
        ctx.drawImage(trees[0], x - 40, y + opening / 2 - 24, 80, 240);
        ctx.drawImage(trees[1], x - 40, y - opening / 2 - 216, 80, 240);
      }
      ctx.save();
      ctx.translate(birdX, state.y);
      ctx.rotate(Math.min(0.65, state.speed / 540));
      ctx.drawImage(body, -40, -24, 80, 240);
      ctx.rotate(Math.sin(state.time * 18) * 0.58);
      ctx.drawImage(wing, -40, -24, 80, 240);
      ctx.restore();
    }
    if (score !== null) {
      ctx.clearRect(0, 0, width, height);
      return;
    }
    paint(run.current || start());
    if (!enabled || !running) return;
    let frame, last;
    function tick(now) {
      let dt = Math.min(0.05, (now - (last ?? now)) / 1000);
      last = now;
      if (run.current) {
        while (dt > 0) {
          const step = Math.min(dt, 1 / 120);
          if (!stepGame(run.current, step)) {
            setRunning(false);
            setScore(run.current.score);
            run.current = null;
            return;
          }
          dt -= step;
        }
        paint(run.current);
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ink, enabled, score, running, garland]);
  return (
    <div
      className={"flight" + (ink ? " printed" : "")}
      style={{
        left: (layer.x / W) * 100 + "%",
        top: (layer.y / H) * 100 + "%",
        width: ((1200 * layer.s) / W) * 100 + "%",
        height: ((640 * layer.s) / H) * 100 + "%",
        transform: "translate(-50%, -50%) rotate(" + layer.rot + "deg)",
        pointerEvents: enabled ? "auto" : "none",
      }}
    >
      <canvas
        width="1200"
        height="640"
        ref={canvas}
        role="button"
        aria-label={
          garland
            ? "Garland. Swipe or use arrow keys to guide the bell to stars"
            : "Winter flight. Tap or press Space to flap"
        }
        tabIndex={enabled && score === null ? 0 : -1}
        aria-hidden={score !== null}
        onPointerDown={(e) => {
          if (e.button === 0 && score === null) {
            e.preventDefault();
            if (!garland) return play();
            e.currentTarget.setPointerCapture(e.pointerId);
            gesture.current = [e.clientX, e.clientY];
          }
        }}
        onPointerCancel={() => (gesture.current = null)}
        onPointerUp={(e) => {
          if (!garland || !gesture.current) return;
          const [x, y] = gesture.current;
          gesture.current = null;
          let dx = e.clientX - x,
            dy = e.clientY - y;
          if (Math.hypot(dx, dy) < 8) {
            if (!run.current) return play();
            const [a, b] = run.current.beads[0];
            dx =
              e.nativeEvent.offsetX -
              ((21 + a * 31) * e.currentTarget.clientWidth) / 600;
            dy =
              e.nativeEvent.offsetY -
              ((20.5 + b * 31) * e.currentTarget.clientHeight) / 320;
          } else {
            const angle = (layer.rot * Math.PI) / 180;
            [dx, dy] = [
              dx * Math.cos(angle) + dy * Math.sin(angle),
              dy * Math.cos(angle) - dx * Math.sin(angle),
            ];
          }
          play(
            Math.abs(dx) > Math.abs(dy)
              ? [Math.sign(dx), 0]
              : [0, Math.sign(dy) || 1],
          );
        }}
        onKeyDown={(e) => {
          const direction = garland ? directions[e.key] : null;
          if (direction || [" ", "Enter", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            if (!e.repeat && score === null) play(direction);
          }
        }}
      />
      {score !== null && (
        <div className="flight-result">
          <span role="status">Score {score}</span>
          <Button autoFocus onClick={() => play()}>
            Play again
          </Button>
        </div>
      )}
    </div>
  );
}
