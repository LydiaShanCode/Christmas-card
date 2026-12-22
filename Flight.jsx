import { gamePrinter } from "./embroidered";
import { freshSnowball, advanceSnowball, snowballArt } from "./snowball";
import { gameFinish, pressSprite } from "./gameRelief";
import { runnerArt } from "./reindeer";
import { freshCookies, advanceCookies, cookieArt } from "./cookies";
import React, { useEffect, useRef, useState } from "react";
import { Button } from "./base";
import { FlagTriangleRight, Play } from "lucide-react";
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
export function GameSample({ kind, material, color, texturedInk }) {
  const ref = useRef(null);
  React.useLayoutEffect(() => {
    const ctx = ref.current.getContext("2d");

    ctx.clearRect(0, 0, 240, 160);
    ctx.save();
    const stamp = texturedInk || material === 4 ? die : material === 5 ? engravedDie : embossedDie;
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
    (texturedInk ? gamePrinter(ctx) : gameFinish(ctx, material, color))();
    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    if (material === 7)
      ctx.drawImage(surface(material, color), (W - 240) / 2, (H - 160) / 2, 240, 160, 0, 0, 240, 160);
    else ctx.drawImage(surface(material, color, 240, 160), 0, 0);
    ctx.restore();
  }, [kind, material, color, texturedInk]);
  return <canvas ref={ref} width="240" height="160" aria-hidden="true" />;
}

// Stamp the character, starburst and score in one pass on the current stock.
function resultArt(ctx, draw, bounce, cookies) {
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
  ctx.restore();
}

// Measure the stamped silhouette once per game and finish. The sled is much
// shorter than Santa or the reindeer, so their canvas bounds aren't equivalent.
const resultIcons = new Map();
function resultIcon(key, draw, bounce, cookies) {
  if (resultIcons.has(key)) return resultIcons.get(key);
  const image = document.createElement("canvas");
  image.width = width * 2;
  image.height = height;
  const ctx = image.getContext("2d");
  ctx.scale(2, 2);
  resultArt(ctx, draw, bounce, cookies);
  const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
  let first = 3, last = pixels.length - 1;
  while (first < last && pixels[first] < 8) first += 4;
  while (last > first && pixels[last] < 8) last -= 4;
  const row = index => Math.floor(index / (4 * image.width));
  const icon = { image, top: row(first), height: row(last) - row(first) + 1 };
  resultIcons.set(key, icon);
  return icon;
}

// Leave room for the score strip without changing collision coordinates.
const playScale = .84;
const gutter = width * (1 - playScale) / 2;
function steerX(e) {
  return (e.nativeEvent.offsetX * width / e.currentTarget.clientWidth - gutter) / playScale;
}

// Metal, pearl and cardstock use the scene depth mask so the entire strip catches the same light.
function drawReliefStrip(ctx, points, goal, cue) {
  ctx.save();
  // Alpha sets height. Keep red at zero to avoid adding contact shadow across the face.
  ctx.fillStyle = ctx.strokeStyle = "black";
  ctx.font = '600 23px "Inter Variable", Inter, sans-serif';
  ctx.textBaseline = "middle";
  ctx.fillText("Score " + points, 26, 29);
  if (cue) {
    const x = (width - ctx.measureText(cue).width - 24) / 2;
    ctx.beginPath();
    ctx.moveTo(x, 19);
    ctx.lineTo(x + 16, 29);
    ctx.lineTo(x, 39);
    ctx.closePath();
    ctx.fill();
    ctx.fillText(cue, x + 24, 29);
  }
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(558, 40);
  ctx.lineTo(558, 18);
  ctx.lineTo(573, 24);
  ctx.lineTo(558, 30);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(457, 25, 90, 8, 4);
  ctx.globalAlpha = .45;
  ctx.fill();
  if (points) {
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.roundRect(457, 25, 90 * Math.min(points / goal, 1), 8, 4);
    ctx.fill();
  }
  ctx.restore();
}

export function CardGame({ layer, texturedInk, pearl, material, color, light, rise, enabled, testing, onWin, fx }) {
  const ink = texturedInk || material === 4;
  const reliefStrip = material === 2 || material === 5 || material === 7;
  useEffect(() => () => pearl?.game(null), [pearl]);
  const cookies = layer.kind === "Cookie Invasion";
  const bounce = layer.kind === "Snowball Bounce";
  const start = bounce ? freshSnowball : cookies ? freshCookies : fresh;
  const stepGame = bounce ? advanceSnowball : cookies ? advanceCookies : advance;
  const [opening] = useState(start);
  const steers = bounce || cookies;
  const cue = bounce ? "Drag to move" : cookies ? "Drag to aim" : "Tap to jump";
  const [goal] = useState(() => cookies ? opening.cookies.length : bounce ? opening.gifts.length : finishScore);
  const [points, setPoints] = useState(0);
  const lastTick = useRef(null);
  const canvas = useRef(null),
    run = useRef(null);
  const [won, setWon] = useState(false);
  const [score, setScore] = useState(null);
  const [running, setRunning] = useState(false);
  const keyboardPlay = useRef(false);
  const play = (direction, keyboard = false) => {
    keyboardPlay.current = keyboard;
    if (!enabled) return;
    if (!run.current) {
      run.current = score === null ? opening : start();
      setPoints(0);
      if (steers) fx("tap");
    }
    if (steers) {
      if (typeof direction === "number") run.current.target = direction;
    } else {
      if (run.current.lift === 0) fx("tap");
      jump(run.current);
    }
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
    const placement = {...layer, W, H, pearl};
    const finish = texturedInk ? gamePrinter(ctx, placement) : gameFinish(ctx, material, color, light, rise, placement);
    const draw = bounce ? snowballArt(stamp) : cookies ? cookieArt(stamp) : runnerArt(stamp);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    function paint(state) {
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, 0, width, height, 20);
      ctx.clip();
      if (steers) {
        ctx.translate(gutter, 46);
        ctx.scale(playScale, playScale);
      } else ctx.translate(0, 32);
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      draw(ctx, state);
      ctx.restore();
      if (reliefStrip) drawReliefStrip(ctx, state.score, goal, running ? null : cue);
      finish();
    }
    if (score !== null) {
      const icon = resultIcon(layer.kind + material, draw, bounce, cookies);
      const label = won ? "You won! · " + score + " points" : "Score " + score;
      const game = ctx.canvas.parentElement;
      const replay = game.querySelector(".b-button__label");
      function layout() {
        const px = game.clientWidth / width;
        if (!px) return;
        ctx.clearRect(0, 0, width, height);
        ctx.save();
        ctx.textAlign = "center";
        ctx.font = '400 42px "Inter Variable", Inter, sans-serif';
        ctx.letterSpacing = "-3px";
        const metrics = ctx.measureText(label);
        const scale = .89;
        const artHeight = icon.height * scale / 2;
        const textHeight = (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent) * scale;
        const buttonHeight = replay.offsetHeight / px;
        const gap = Math.max(0, Math.min(24 / px, (height - artHeight - textHeight - buttonHeight - 40) / 2));
        const top = Math.max(2, (height - artHeight - textHeight - buttonHeight - gap * 2) / 2);
        const baseline = top + artHeight + gap + metrics.actualBoundingBoxAscent * scale;
        ctx.drawImage(icon.image, 0, icon.top, icon.image.width, icon.height,
          width * (1 - scale) / 2, top, width * scale, artHeight);
        ctx.translate(width / 2, baseline);
        ctx.scale(scale, scale);
        ctx.fillText(label, 0, 0, 530);
        ctx.restore();
        const center = top + artHeight + textHeight + 2 * gap + buttonHeight / 2;
        game.style.setProperty("--replay-center", center / height * 100 + "%");
        finish();
      }
      const observer = new ResizeObserver(layout);
      observer.observe(game);
      observer.observe(replay);
      return () => observer.disconnect();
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
          const before = run.current.score;
          const active = stepGame(run.current, step);
          if (run.current.score !== before) {
            setPoints(run.current.score);
            if (active) fx("material");
          }
          if (!active) {
            fx(run.current.won ? "enabled" : "collapse");
            // Only transfer focus when the player is still using the game keyboard controls.
            keyboardPlay.current = keyboardPlay.current && document.activeElement === canvas.current;
            canvas.current.blur();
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
  }, [texturedInk, pearl, material, color, light, rise, enabled, score, won, running, cookies, bounce, layer.x, layer.y, layer.s, layer.rot]);
  return (
    <div
      className={"flight" + (ink ? " printed" : "")}
      data-stock={material} data-textured-ink={texturedInk || undefined}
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
              return play(steerX(e));
            }
            play();
          }
        }}
        onPointerMove={(e) => {
          if (steers && run.current && (e.pointerType === "mouse" || e.buttons))
            run.current.target = steerX(e);
        }}
        onKeyDown={(e) => {
          if (steers && score === null && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            const target = run.current?.target ?? width / 2;
            play(Math.max(0, Math.min(width, target + (e.key === "ArrowLeft" ? -34 : 34))), true);
            return;
          }
          if ([" ", "Enter", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            if (!e.repeat && score === null) play(undefined, true);
          }
        }}
      />
      {score === null && !reliefStrip && (
        <div className="game-strip" aria-hidden="true">
          <span className="game-count">Score {points}</span>
          {!running && <span className="game-cue">
            <Play fill="currentColor" />
            {cue}
          </span>}
          <span className="game-goal">
            <span className="game-track"><span style={{width: (100 * points / goal) + "%"}} /></span>
            <FlagTriangleRight />
          </span>
        </div>
      )}
      {score !== null && (
        <div className="flight-result">
          <span role="status" aria-label={layer.kind}>{won && "You won! "}Score {score}</span>
          <Button autoFocus={keyboardPlay.current} onClick={(e) => play(undefined, e.detail === 0)}>
            Play again
          </Button>
        </div>
      )}
    </div>
  );
}

// A keepsake shows the opening artwork, without interactive controls.
export function gameArtwork(layer, material, color, pearl, texturedInk) {
  const canvas=document.createElement("canvas");
  canvas.width=2*width;
  canvas.height=2*height;
  const ctx=canvas.getContext("2d");
  const placement = {...layer,W,H,pearl};
  const finish = texturedInk ? gamePrinter(ctx, placement) : gameFinish(ctx,material,color,0,0,placement);
  const stamp=texturedInk || material===4?die:material===5?engravedDie:embossedDie;
  ctx.save();
  ctx.scale(2,2);
  if(layer.kind==="Reindeer run"){
    ctx.translate(0,32);
    runnerArt(stamp)(ctx,fresh());
  }else{
    ctx.translate(gutter,46);
    ctx.scale(playScale,playScale);
    if(layer.kind==="Cookie Invasion")cookieArt(stamp)(ctx,freshCookies());
    else snowballArt(stamp)(ctx,freshSnowball());
  }
  ctx.restore();
  if (texturedInk) {
    ctx.save();
    ctx.scale(2,2);
    drawReliefStrip(ctx, 0, 0, null);
    ctx.restore();
  }
  finish();
  return canvas;
}
