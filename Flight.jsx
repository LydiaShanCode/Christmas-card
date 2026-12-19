import { freshSnowball, advanceSnowball, snowballArt } from "./snowball";
import { gameFinish, pressSprite } from "./gameRelief";
import { runnerArt } from "./reindeer";
import { freshCookies, advanceCookies, cookieArt } from "./cookies";
import React, { useEffect, useRef, useState } from "react";
import { Button } from "./base";
import { W, H, surface } from "./render";
import "./flight.css";

import { width, height, deerX, ground, jump, fresh, advance, finishScore } from "./flight-physics";

// Keep the original ink drawing and the pressed die separate.
const sprites = new Map();
function engravedDie(path, detail, origin) {
  return die(path, detail, origin, "Engrave");
}
function embossedDie(path, detail, origin) {
  return die(path, detail, origin, "Emboss");
}
function die(path, detail = "", origin = 24, pressed = false) {
  const key = [path, detail, origin, pressed].join("|");
  if (sprites.has(key)) return sprites.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 720;
  const c = canvas.getContext("2d");
  c.scale(3, 3);
  c.translate(40, origin);
  const shape = new Path2D(path);
  c.fill(shape);
  if (detail) {
    c.lineWidth = pressed ? 1.6 : 1.3;
    c.globalCompositeOperation = pressed ? "source-atop" : "destination-out";
    c.strokeStyle = pressed ? "#00ff00" : "#fffc";
    c.stroke(new Path2D(detail));
  }
  if (pressed) pressSprite(c, pressed);
  sprites.set(key, canvas);
  return canvas;
}

// Frame a pose from each game on the same paper used in the material picker.
export function GameSample({ kind, material, color }) {
  const ref = useRef(null);
  React.useLayoutEffect(() => {
    const ctx = ref.current.getContext("2d");

    ctx.clearRect(0, 0, 240, 160);
    ctx.save();
    const stamp = material === 4 ? die : material === 5 ? engravedDie : embossedDie;
    function frame(x, y, scale) {
      ctx.translate(120, 80);
      ctx.scale(scale, scale);
      ctx.translate(-x, -y);
    }
    if (kind === "Snowball Bounce") {
      const state = freshSnowball();
      frame(state.sled, state.y + 11, 1.8);
      snowballArt(stamp)(ctx, state);
    } else if (kind === "Cookie Invasion") {
      frame(0, 0, 3.6);
      cookieArt(stamp)(ctx, null);
    } else {
      const state = { ...fresh(), lift: 48, items: [] };
      frame(deerX, ground - 38 - state.lift - 16, 1.32);
      runnerArt(stamp)(ctx, state);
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

// Stamp the character, starburst and score in one pass on the current stock.
function resultArt(ctx, draw, bounce, cookies, score, title, won) {
  ctx.save();
  ctx.translate(width / 2, 72);
  const state = bounce ? freshSnowball() : cookies ? freshCookies() : fresh();
  if (bounce) {
    state.gifts = [];
    state.y -= 12;
    ctx.translate(-state.sled, -state.y - 14);
  } else if (cookies) {
    state.cookies = [];
    ctx.scale(1.35, 1.35);
    ctx.translate(-state.santa, -277);
  } else {
    state.items = [];
    state.lift = 48;
    ctx.beginPath();
    ctx.rect(-60, -65, 120, 125);
    ctx.clip();
    ctx.translate(-deerX, -(ground - 38 - state.lift - 16));
  }
  draw(ctx, state);
  ctx.restore();

  ctx.save();
  ctx.translate(width / 2, 72);
  for (const sign of [-1, 1]) {
    for (const [x, y, r] of [[88,-13,17],[129,12,10],[146,-29,6],[73,30,6],[195,5,5]]) {
      ctx.save();
      ctx.translate(sign * x, y);
      ctx.scale(r, r);
      ctx.beginPath();
      ctx.moveTo(0, -1);
      for (let i = 0; i < 4; i++) {
        ctx.quadraticCurveTo(.13, -.13, 1, 0);
        ctx.rotate(Math.PI / 2);
      }
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.textAlign = "center";
  ctx.save();
  ctx.font = "bold 21px Inter, sans-serif";
  ctx.letterSpacing = "1.8px";
  ctx.fillText(title.toUpperCase() + (won ? " · " + score + " POINTS" : ""), 0, 76, 530);
  ctx.restore();
  ctx.font = "bold 58px Georgia, serif";
  ctx.fillText(won ? "You won!" : "Score " + score, 0, 148, 530);
  ctx.restore();
}

export function CardGame({ layer, pearl, material, color, light, rise, enabled, testing, onWin }) {
  const ink = material === 4;
  useEffect(() => () => pearl?.game(null), [pearl]);
  const cookies = layer.kind === "Cookie Invasion";
  const bounce = layer.kind === "Snowball Bounce";
  const start = bounce ? freshSnowball : cookies ? freshCookies : fresh;
  const stepGame = bounce ? advanceSnowball : cookies ? advanceCookies : advance;
  const [opening] = useState(start);
  const steers = bounce || cookies;
  const lastTick = useRef(null);
  const canvas = useRef(null),
    run = useRef(null);
  const [won, setWon] = useState(false);
  const [score, setScore] = useState(null);
  const [running, setRunning] = useState(false);
  const play = (direction) => {
    if (!enabled) return;
    if (!run.current) run.current = score === null ? opening : start();
    if (steers) {
      if (typeof direction === "number") run.current.target = direction;
    } else jump(run.current);
    setRunning(true);
    setScore(null);
    setWon(false);
    canvas.current.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (testing && !run.current) play();
  }, [testing]);
  useEffect(() => {
    const ctx = canvas.current.getContext("2d");
    const stamp = ink ? die : material === 5 ? engravedDie : embossedDie;
    const finish = gameFinish(ctx, material, color, light, rise, {...layer, W, H, pearl});
    const draw = bounce ? snowballArt(stamp) : cookies ? cookieArt(stamp) : runnerArt(stamp);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    function paint(state) {
      ctx.clearRect(0, 0, width, height);
      draw(ctx, state);
      if (running && !steers) {
        ctx.save();
        ctx.textAlign = "right";
        ctx.font = "bold 24px Georgia, serif";
        ctx.fillText(state.score + " / " + finishScore, width - 14, 30);
        ctx.restore();
      }
      finish();
    }
    if (score !== null) {
      ctx.clearRect(0, 0, width, height);
      // Reserve the lower quarter for replay, including the score’s descenders.
      ctx.save();
      ctx.translate(width / 2, 0);
      ctx.scale(.89, .89);
      ctx.translate(-width / 2, 0);
      resultArt(ctx, draw, bounce, cookies, score, layer.kind, won);
      ctx.restore();
      finish();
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
        while (dt > 0) {
          const step = Math.min(dt, 1 / 120);
          if (!stepGame(run.current, step)) {
            setRunning(false);
            setScore(run.current.score);
            setWon(run.current.won);
            if (run.current.won) onWin?.();
            lastTick.current = null;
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
  }, [pearl, material, color, light, rise, enabled, score, won, running, cookies, bounce, layer.x, layer.y, layer.s, layer.rot]);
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
    >
      <canvas
        width="1200"
        height="640"
        ref={canvas}
        role={enabled ? "button" : "img"}
        aria-label={
          !enabled ? layer.kind : bounce ? "Snowball Bounce. Tap to launch, then drag or use left and right arrows to steer the sled" : cookies
            ? "Cookie Invasion. Drag or use arrow keys to steer Santa. His beam fires automatically. Dodge barbed icicles."
            : "Reindeer run. Tap or press Space to jump"
        }
        tabIndex={enabled && score === null ? 0 : -1}
        aria-hidden={score !== null}
        onPointerDown={(e) => {
          if (e.button === 0 && score === null) {
            e.preventDefault();
            if (steers) {
              e.currentTarget.setPointerCapture(e.pointerId);
              return play(e.nativeEvent.offsetX * width / e.currentTarget.clientWidth);
            }
            play();
          }
        }}
        onPointerMove={(e) => {
          if (steers && run.current && (e.pointerType === "mouse" || e.buttons))
            run.current.target = e.nativeEvent.offsetX * width / e.currentTarget.clientWidth;
        }}
        onKeyDown={(e) => {
          if (steers && score === null && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            const target = run.current?.target ?? width / 2;
            play(Math.max(0, Math.min(width, target + (e.key === "ArrowLeft" ? -34 : 34))));
            return;
          }
          if ([" ", "Enter", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            if (!e.repeat && score === null) play();
          }
        }}
      />
      {score !== null && (
        <div className="flight-result">
          <span role="status" aria-label={layer.kind}>{won && "You won! "}Score {score}</span>
          <Button autoFocus onClick={() => play()}>
            Play again
          </Button>
        </div>
      )}
    </div>
  );
}
