import { freshSnowball, advanceSnowball, snowballArt } from "./snowball";
import { gameFinish } from "./gameRelief";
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
function die(path, detail = "", origin = 24) {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 720;
  const c = canvas.getContext("2d");
  c.scale(3, 3);
  c.translate(40, origin);
  const shape = new Path2D(path);
  c.fill(shape);
  if (detail) {
    c.lineWidth = 1.3;
    c.globalCompositeOperation = "destination-out";
    c.strokeStyle = "#fffc";
    c.stroke(new Path2D(detail));
  }
  return canvas;
}

// Frame a pose from each game on the same paper used in the material picker.
export function GameSample({ kind, material, color }) {
  const ref = useRef(null);
  React.useLayoutEffect(() => {
    const ctx = ref.current.getContext("2d");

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
      snowballArt(die)(ctx, state, true);
    } else if (kind === "Stocking") {
      const state = freshStocking();
      state.trail = state.trail.slice(0, 3);
      const [x, y] = center(state.trail[1]);
      frame(x, y - 17, 1.95);
      stockingArt(die)(ctx, state);
    } else {
      const state = { ...fresh(), lift: 48, items: [] };
      frame(deerX, ground - 38 - state.lift - 16, 1.32);
      runnerArt(die)(ctx, state);
    }
    ctx.restore();
    gameFinish(ctx, material, color)();
    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    if (material === 7)
      ctx.drawImage(surface(material, color), (W - 240) / 2, (H - 160) / 2, 240, 160, 0, 0, 240, 160);
    else ctx.drawImage(surface(material, color, 240, 160), 0, 0);
    ctx.restore();
  }, [kind, material, color]);
  return <canvas ref={ref} width="240" height="160" aria-hidden="true" />;
}

export function CardGame({ layer, material, color, light, rise, enabled, onDelete }) {
  const ink = material === 4;
  const stocking = layer.kind === "Stocking";
  const bounce = layer.kind === "Snowball Bounce";
  const start = bounce ? freshSnowball : stocking ? freshStocking : fresh;
  const stepGame = bounce ? advanceSnowball : stocking ? advanceStocking : advance;
  const [opening] = useState(start);
  const gesture = useRef(null);
  const lastTick = useRef(null);
  const canvas = useRef(null),
    run = useRef(null);
  const [score, setScore] = useState(null);
  const [running, setRunning] = useState(false);
  const play = (direction) => {
    if (!enabled) return;
    if (!run.current) run.current = score === null ? opening : start();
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
    const finish = gameFinish(ctx, material, color, light, rise);
    const draw = bounce ? snowballArt(die) : stocking ? stockingArt(die) : runnerArt(die);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    function paint(state) {
      ctx.clearRect(0, 0, width, height);
      draw(ctx, state);
      finish();
    }
    if (score !== null) {
      ctx.clearRect(0, 0, width, height);
      return;
    }
    paint(run.current || opening);
    if (!enabled || !running) {
      lastTick.current = null;
      return;
    }
    let frame;
    function tick(now) {
      let dt = Math.min(0.05, (now - (lastTick.current ?? now)) / 1000);
      lastTick.current = now;
      if (run.current) {
        const head = run.current.trail?.[0];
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
        if (!stocking || head !== run.current.trail[0]) paint(run.current);
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [material, color, light, rise, enabled, score, running, stocking, bounce]);
  return (
    <div
      className={"flight" + (ink ? " printed" : "")}
      data-stock={material}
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
