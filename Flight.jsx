import { freshSnowball, advanceSnowball, snowballArt } from "./snowball";
import {printGame} from "./vellum";
import { runnerArt } from "./reindeer";
import {
  center,
  freshStocking,
  advanceStocking,
  directions,
  steer,
  stockingArt,
} from "./stocking";
import React, { useEffect, useRef, useState } from "react";
import { Button, IconButton } from "./base";
import { X } from "lucide-react";
import { W, H, surface } from "./render";
import "./flight.css";

import { width, height, deerX, ground, jump, fresh, advance } from "./flight-physics";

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
    c.fillStyle = "#000";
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
    if (ink) c.globalCompositeOperation = "destination-out";
    c.strokeStyle = ink ? "#fff9" : "#30211580";
    c.stroke(etch);
    if (ink) return canvas;
    c.translate(0, 1);
    c.strokeStyle = "#fffb";
    c.stroke(etch);
  }
  return canvas;
}

// Frame a pose from each game on the same paper used in the material picker.
export function GameSample({ kind, material, color }) {
  const ref = useRef(null);
  React.useLayoutEffect(() => {
    const ctx = ref.current.getContext("2d");
    const ink = material === 4;
    ctx.clearRect(0, 0, 240, 160);
    ctx.save();
    function frame(x, y, scale) {
      ctx.translate(120, 80);
      ctx.scale(scale, scale);
      ctx.translate(-x, -y);
    }
    if (kind === "Snowball Bounce") {
      const state = freshSnowball();
      frame(state.sled, state.y + 11, 1.8);
      snowballArt(die, ink)(ctx, state, true);
    } else if (kind === "Stocking") {
      const state = freshStocking();
      state.trail = state.trail.slice(0, 3);
      const [x, y] = center(state.trail[1]);
      frame(x, y - 17, 1.95);
      stockingArt(die, ink)(ctx, state);
    } else {
      const state = { ...fresh(), lift: 48, items: [] };
      frame(deerX, ground - 38 - state.lift - 16, 1.32);
      runnerArt(die, ink)(ctx, state);
    }
    ctx.restore();
    if (ink) printGame(ctx);
    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    ctx.drawImage(surface(material, color, 240, 160), 0, 0);
    ctx.restore();
  }, [kind, material, color]);
  return <canvas ref={ref} width="240" height="160" aria-hidden="true" />;
}

export function CardGame({ layer, ink, enabled, onDelete }) {
  const stocking = layer.kind === "Stocking";
  const bounce = layer.kind === "Snowball Bounce";
  const start = bounce ? freshSnowball : stocking ? freshStocking : fresh;
  const stepGame = bounce ? advanceSnowball : stocking ? advanceStocking : advance;
  const gesture = useRef(null);
  const canvas = useRef(null),
    run = useRef(null);
  const [score, setScore] = useState(null);
  const [running, setRunning] = useState(false);
  const play = (direction) => {
    if (!enabled) return;
    if (!run.current) run.current = start();
    if (stocking) steer(run.current, direction);
    else if (bounce) {
      if (typeof direction === "number") run.current.target = direction;
    } else jump(run.current);
    setRunning(true);
    setScore(null);
    canvas.current.focus({ preventScroll: true });
  };
  useEffect(() => {
    const ctx = canvas.current.getContext("2d");
    const draw = bounce ? snowballArt(die, ink) : stocking ? stockingArt(die, ink) : runnerArt(die, ink);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    function paint(state) {
      ctx.clearRect(0, 0, width, height);
      draw(ctx, state);
      if (ink) printGame(ctx);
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
  }, [ink, enabled, score, running, stocking, bounce]);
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
      onKeyDown={(e) => {
        if (enabled && onDelete && ["Delete", "Backspace"].includes(e.key)) {
          e.preventDefault();
          e.stopPropagation();
          onDelete();
        }
      }}
    >
      <canvas
        width="1200"
        height="640"
        ref={canvas}
        role="button"
        aria-label={
          bounce ? "Snowball Bounce. Tap to launch, then drag or use left and right arrows to steer the sled" : stocking
            ? "Stocking. Swipe or use arrow keys to guide the stocking to cookies"
            : "Reindeer run. Tap or press Space to jump"
        }
        tabIndex={enabled && score === null ? 0 : -1}
        aria-hidden={score !== null}
        onPointerDown={(e) => {
          if (e.button === 0 && score === null) {
            e.preventDefault();
            if (bounce) {
              e.currentTarget.setPointerCapture(e.pointerId);
              return play(e.nativeEvent.offsetX * width / e.currentTarget.clientWidth);
            }
            if (!stocking) return play();
            e.currentTarget.setPointerCapture(e.pointerId);
            gesture.current = [e.clientX, e.clientY];
          }
        }}
        onPointerMove={(e) => {
          if (bounce && run.current && (e.pointerType === "mouse" || e.buttons))
            run.current.target = e.nativeEvent.offsetX * width / e.currentTarget.clientWidth;
        }}
        onPointerCancel={() => (gesture.current = null)}
        onPointerUp={(e) => {
          if (!stocking || !gesture.current) return;
          const [x, y] = gesture.current;
          gesture.current = null;
          let dx = e.clientX - x,
            dy = e.clientY - y;
          if (Math.hypot(dx, dy) < 8) {
            if (!run.current) return play();
            const [a, b] = center(run.current.trail[0]);
            dx =
              e.nativeEvent.offsetX - (a * e.currentTarget.clientWidth) / 600;
            dy =
              e.nativeEvent.offsetY - (b * e.currentTarget.clientHeight) / 320;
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
          if (bounce && score === null && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            const target = run.current?.target ?? width / 2;
            play(Math.max(0, Math.min(width, target + (e.key === "ArrowLeft" ? -34 : 34))));
            return;
          }
          const direction = stocking ? directions[e.key] : null;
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
      {enabled && onDelete && !running && score === null && (
        <IconButton
          className="delete-game"
          label="Delete game"
          onClick={onDelete}
        >
          <X />
        </IconButton>
      )}
    </div>
  );
}
