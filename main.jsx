import { games, isGame } from "./games";
import { CardGame } from "./Flight";
import { envelopeStock } from "./cardstock";
import { ToolIcon, ToolMaterials } from "./ToolIcons";
import { Selection, transformLayer } from "./Selection";
import { Lettering } from "./Lettering";
import { contact, interactive, nextUpdate, touchesHead } from "./reaction";
import { animated, durations } from "./motion";
import { satin } from "./liner";
import React, { useState as use, useEffect, useRef } from "react";
import { useDeviceTilt, lighting } from "./orientation";
import { createRoot } from "react-dom/client";
import {
  Button,
  Input,
  IconButton,
  Menu,
  MenuItem,
  Pressable,
  Dropdown,
  useBrand,
} from "./base";
import * as I from "lucide-react";
import "@fontsource/great-vibes/latin.css";
import "@fontsource/pinyon-script/latin.css";
import "@fontsource/caveat/latin.css";
import { strToU8, strFromU8, zlibSync, unzlibSync } from "fflate";
import {
  mask,
  clearMasks,
  finishFor,
  stagReady,
  materials,
  colors,
  fonts,
  shapes,
  render,
  surface,
  hit,
  W,
  H,
} from "./render";
import "@fontsource/mrs-saint-delafield/latin.css";
import "@fontsource/ms-madi/latin.css";
import stampUrl from "./stag.png";
import "./style.css";
import "./stationery.css";
const red = "#921518",
  base = {
    s: 1,
    x: 750,
    y: 480,
    rot: 0,
    color: red,
    finish: "Emboss",
    depth: 3,
    stitch: 6,
    style: "Satin",
  },
  type = {
    font: "Correspondence",
    size: 109,
    align: "center",
    spacing: 0,
    line: 1.2,
    curve: 0,
  };
const initial = {
  name: "Untitled card",
  m: 7,
  palette: colors.map((a) => a[0]),
  format: "Flat",
  to: "",
  from: "",
  address: "",
  env: "#ad302b",
  wax: red,
  stamp: "None",
  pages: [
    [
      {
        ...base,
        kind: "Stag",
        autoInk: true,
        y: 379,
        x: 742,
        depth: 1,
      },
      {
        ...base,
        ...type,
        text: "Merry Christmas",
        autoInk: true,
        y: 748,
        rot: -3,
        depth: 1,
        stitch: 4,
      },
    ],
    [],
  ],
};
let recipient = location.hash.startsWith("#card="),
  start = initial;
try {
  start = recipient
    ? JSON.parse(
        strFromU8(
          unzlibSync(
            Uint8Array.from(atob(location.hash.slice(6)), (a) =>
              a.charCodeAt(0),
            ),
          ),
        ),
      )
    : JSON.parse(localStorage.imprint);
} catch {
  if (recipient) alert("Incomplete card link");
  recipient = false;
}
// Only retire the untouched starter. Never replace an edited card or a recipient link.
if (!recipient && start !== initial) {
  const legacy = {
    ...initial,
    m: 1,
    format: "Folded",
    pop: "Tree",
    env: "#eee1ca",
    stamp: "Star",
    wax: "#981527",
    palette: [
      "#75182a",
      "#faf1dc",
      "#c2c4c5",
      "#254e3d",
      "#ede8dc",
      "#f0e6db",
      "#f6edd8",
      "#a4b7cf",
    ],
    pages: [
      [
        { ...base, kind: "Border", color: "#bf995e", finish: "Ink" },
        { ...base, kind: "Stars", color: "#ba8737", finish: "Foil" },
        { ...base, color: "#981527", kind: "Bow", s: 1.22, y: 248 },
        {
          ...base,
          ...type,
          color: "#981527",
          font: "Elegant cursive",
          size: 198,
          text: "Merry Christmas",
          y: 582,
        },
      ],
      [],
      [],
    ],
  };
  if (JSON.stringify(start) === JSON.stringify(legacy)) start = initial;
}
// Preserve placement when opening cards made with the earlier flying game.
for (const layers of start?.pages || []) {
  for (const layer of layers) {
    if (layer.kind === "Garland") layer.kind = "Stocking";
    if (layer.kind === "Winter flight") layer.kind = "Reindeer run";
  }
}
// Retire Cotton in local drafts while preserving previously shared cards.
if (!recipient && start?.m === 1) {
  const palette = [...start.palette];
  palette[7] = palette[1] === colors[1][0] ? colors[7][0] : palette[1];
  start = { ...start, m: 7, palette };
}
// Update the former stock stationery only for local drafts. Keep received
// cards and individually chosen envelope colours intact.
if (
  !recipient &&
  !start?.customEnvelope &&
  ["#eee1ca", "#ffffff"].includes(start?.env)
) {
  start = { ...start, env: initial.env };
}
// Older links and drafts stored [front, inside, back]. Keep both sets
// of artwork visible, arranging two occupied faces side by side.
if (start?.pages?.length === 3) {
  const [front, inside, back] = start.pages;
  const half = (layers, offset) =>
    layers.map((o) => ({
      ...o,
      x: offset + o.x / 2,
      y: H / 4 + o.y / 2,
      s: o.s / 2,
    }));
  const reverse =
    inside.length && back.length
      ? [...half(inside, 0), ...half(back, W / 2)]
      : inside.length
        ? inside
        : back;
  const { pop, ...card } = start;
  start = {
    ...card,
    format: ["Folded", "Pop-up"].includes(card.format) ? "Flat" : card.format,
    pages: [front, reverse],
  };
}
const sealLetters = (value) =>
  Array.from(value.toUpperCase().replace(/[^\p{L}\p{N}]/gu, ""))
    .slice(0, 3)
    .join("");
const name = (o) => o.text ?? o.kind ?? o.pen;
let audio;
function play(mode = "click") {
  try {
    audio ??= new AudioContext();
    audio.resume();
    let dur = mode === "paper" ? 0.45 : mode === "pen" ? 0.1 : 0.07,
      b = audio.createBuffer(1, audio.sampleRate * dur, audio.sampleRate),
      a = b.getChannelData(0);
    for (let i = 0; i < a.length; i++)
      a[i] =
        (Math.random() - 0.5) *
        Math.exp((-4 * i) / a.length) *
        (mode === "pen" ? 0.06 : 0.27);
    let source = audio.createBufferSource(),
      filter = audio.createBiquadFilter();
    filter.frequency.value =
      mode === "click" ? 1350 : mode === "pen" ? 3200 : 750;
    source.buffer = b;
    source.connect(filter).connect(audio.destination);
    source.start();
  } catch {}
}
function Icon({ title, icon: C, active, onClick, disabled }) {
  return (
    <IconButton
      title={title}
      label={title}
      disabled={disabled}
      className={active ? "active" : ""}
      onClick={onClick}
    >
      {React.isValidElement(C) ? C : <C />}
    </IconButton>
  );
}
function Sample({ m, color }) {
  return (
    <canvas
      width="180"
      height="140"
      ref={(e) =>
        e?.getContext("2d").drawImage(surface(m, color, 180, 140), 0, 0)
      }
    />
  );
}
function App() {
  useBrand("imprint-brand", "quiet-luxury");
  const [appearance] = use(() => {
    try {
      return localStorage.getItem("imprint-appearance") || "Light";
    } catch {
      return "Light";
    }
  });
  React.useLayoutEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme =
        appearance === "Dark" || (appearance === "System" && media.matches)
          ? "dark"
          : "light";
    };
    apply();
    media.addEventListener("change", apply);
    try {
      localStorage.setItem("imprint-appearance", appearance);
    } catch {}
    return () => media.removeEventListener("change", apply);
  }, [appearance]);

  let [doc, set] = use(start),
    [side, page] = use(0),
    [sel, select] = use(-1),
    [tool, choose] = use("Select"),
    [panel, show] = use(""),
    [pen, settings] = use({
      ...base,
      pen: "Fountain",
      width: 9,
      smooth: 35,
      angle: 45,
    }),
    [zoom, Z] = use(1),
    [pan, P] = use([0, 0]),
    [light, L] = use(0),
    [tilt, T] = use([0, 0]),
    [sound, S] = use(true),
    [preview, V] = use(recipient),
    [stage, E] = use(recipient ? 1 : 0),
    [link, U] = use(""),
    [msg, M] = use(""),
    [saved, A] = use(true),
    [ready, R] = use(false),
    [guide, G] = use([]),
    [initials, setInitials] = use("");
  let cv = useRef(),
    history = useRef([]).current,
    future = useRef([]).current,
    drag = useRef(),
    touch = useRef(new Map()).current,
    frame = useRef(),
    turning = useRef(null),
    replayStart = useRef(null);
  let { m, palette, pages } = doc,
    list = pages[side],
    obj = list[sel],
    activePen =
      m === 2 && !pen.explicitFinish
        ? { ...pen, pen: "Stylus", finish: "Emboss" }
        : pen,
    target = obj || activePen;
  const metal = m === 2;
  const finish = finishFor(target, m);
  const sensor = useDeviceTilt(stage > 0 || (!preview && tool !== "Select"));
  const [lightX, lightY] = lighting(light, tilt, sensor.offset);

  const deviceControl = sensor.supported && (
    <>
      <Button
        className="deviceTilt"
        icon={<I.Smartphone />}
        aria-pressed={sensor.enabled}
        disabled={sensor.pending}
        onClick={sensor.toggle}
        variant={sensor.enabled ? "primary" : "secondary"}
      >
        Device tilt
      </Button>
      {sensor.message && <small role="status">{sensor.message}</small>}
    </>
  );
  const fx = (mode) => sound && play(mode);
  function record() {
    history.push(doc);
    if (history.length > 60) history.shift();
    future.length = 0;
    U("");
  }
  function change(p, save = true) {
    if (save) record();
    set({ ...doc, ...p });
  }
  function layers(l, save = true) {
    change({ pages: pages.map((a, i) => (i === side ? l : a)) }, save);
  }
  function edit(p) {
    if (obj && p.color) p.autoInk = false;
    if (!obj) settings({ ...pen, ...p });
    else if (!obj.lock)
      layers(list.map((a, i) => (i === sel ? { ...a, ...p } : a)));
  }
  function reset(t = "Select", p = "") {
    choose(t);
    show(p);
    select(-1);
    G([]);
  }
  function go(i) {
    turning.current?.cancel();
    turning.current = null;
    page(i);
    reset();
    Z(1);
    P([0, 0]);
    T([0, 0]);
  }
  function undo(a, b) {
    if (a.length) {
      b.push(doc);
      set(a.pop());
      reset();
      U("");
    }
  }
  function remove(i, face = side) {
    const item = pages[face][i];
    if (item && !item.lock) {
      change({
        pages: pages.map((page, index) =>
          index === face ? page.filter((_, j) => j !== i) : page,
        ),
      });
      select(-1);
      if (tool === "Select") show("");
    }
  }
  function add(o) {
    layers([...list, o]);
    select(list.length);
    choose("Select");
    show("Edit");
  }
  const gameSide = side === 0 && list.length && !pages[1].length ? 1 : side;
  function addGame(kind) {
    const game = { ...base, kind };
    change({ pages: pages.map((items, i) => i === gameSide ? [...items, game] : items) });
    go(gameSide);
  }
  const reaction = useRef(new WeakMap());
  const hovered = useRef(null);
  function respond(e, tap = false) {
    if (
      (!preview && tool !== "Select") ||
      !ready ||
      stage ||
      replayStart.current != null ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const [x, y] = point(e);
    const layer = list.findLast(
      (o) => interactive(o) && hit(o, x, y, reaction.current.get(o)),
    );
    const prior = layer && reaction.current.get(layer);
    if (
      !tap &&
      hovered.current === layer &&
      (layer?.kind !== "Stag" || prior?.head === touchesHead(layer, x, y))
    )
      return;
    hovered.current = layer;
    if (!layer) return;

    const action = contact(layer, x, y, prior);
    if (action === prior) return;
    reaction.current.set(layer, action);
    restartReplay((id) => id + 1);
  }
  const [replayID, restartReplay] = use(0);
  const [playing, setPlaying] = use(false);
  const hasMotion = list.length > 0;
  const playControl = (
    <Button
      icon={playing ? <I.Square /> : <I.Play />}
      onClick={playing ? stop : replay}
    >
      {playing ? "Stop" : "Replay"}
    </Button>
  );
  function stop() {
    replayStart.current = null;
    setPlaying(false);
    restartReplay((id) => id + 1);
  }
  function replay() {
    reaction.current = new WeakMap();
    if (!preview && matchMedia("(max-width: 760px)").matches) reset();
    replayStart.current = performance.now();
    setPlaying(true);
    restartReplay((id) => id + 1);
  }
  useEffect(() => {
    Promise.allSettled([
      stagReady,
      ...Object.values(fonts).map((f) =>
        document.fonts.load('100px "' + f + '"'),
      ),
    ]).finally(() => {
      clearMasks();
      R(true);
    });
  }, []);
  useEffect(() => {
    if (!recipient)
      try {
        localStorage.imprint = JSON.stringify(doc);
        A(true);
      } catch {
        A(false);
      }
  }, [doc]);
  useEffect(() => {
    hovered.current = null;
    const autoplay =
      ready &&
      preview &&
      !stage &&
      hasMotion &&
      (recipient || list.some(animated)) &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches;
    replayStart.current = autoplay ? performance.now() : null;
    setPlaying(autoplay);
  }, [doc, side, preview, stage, ready, hasMotion]);
  useEffect(() => {
    let timer;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    function paintCard() {
      const start = replayStart.current;
      const progress =
        start == null
          ? 1
          : Math.min(
              1,
              (performance.now() - start) /
                (durations[doc.pace] || durations.Natural),
            );
      const live =
        !stage && !reduced.matches && progress === 1 ? reaction.current : null;
      render(cv.current, doc, side, lightX, progress, lightY, live);
      let wait = Infinity;
      if (live) {
        const now = performance.now();
        for (const o of list) {
          const a = live.get(o);
          if (a) wait = Math.min(wait, nextUpdate(o.kind, a, now));
        }
      }
      if (progress === 1 && start != null) {
        replayStart.current = null;
        setPlaying(false);
      }
      const schedule = () => {
        frame.current = requestAnimationFrame(paintCard);
      };
      if (progress < 1 || wait === 0) schedule();
      else if (Number.isFinite(wait)) timer = setTimeout(schedule, wait);
    }
    function cancel() {
      clearTimeout(timer);
      cancelAnimationFrame(frame.current);
    }
    function motionChange() {
      cancel();
      if (reduced.matches) reaction.current = new WeakMap();
      paintCard();
    }
    reduced.addEventListener("change", motionChange);
    paintCard();
    return () => {
      cancel();
      reduced.removeEventListener("change", motionChange);
    };
  }, [doc, side, ready, lightX, lightY, replayID, preview, stage]);
  function exit() {
    E(0);
    V(false);
    cv.current.parentElement.classList.remove("dragging");
    cv.current.parentElement.style.removeProperty("--travel");
    drag.current = null;
    touch.clear();
    go(0);
  }
  function zoomBy(factor) {
    Z((value) => Math.max(0.5, Math.min(4, value * factor)));
  }
  useEffect(() => {
    if (preview) return;
    const surface = cv.current.closest("section");
    function wheel(e) {
      if (!e.deltaY || drag.current || e.target.closest("input, [contenteditable]")) return;
      e.preventDefault();
      const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 800 : 1);
      const rate = e.ctrlKey ? 0.01 : 0.002;
      zoomBy(Math.exp(-pixels * rate));
    }
    surface.addEventListener("wheel", wheel, { passive: false });
    return () => surface.removeEventListener("wheel", wheel);
  }, [preview]);
  useEffect(() => {
    function key(e) {
      if (e.key === "Escape") {
        if (preview && !recipient) exit();
        else {
          reset();
        }
      }
      if (preview || e.target.matches?.(
        "textarea, select, input:not([type=checkbox],[type=radio],[type=range],[type=button])",
      )) return;
      const key = e.key.toLowerCase();
      const redoY = e.ctrlKey && !e.shiftKey && key === "y";
      if (!e.altKey && (((e.metaKey || e.ctrlKey) && key === "z") || redoY)) {
        e.preventDefault();
        if (e.shiftKey || redoY) undo(future, history);
        else undo(history, future);
        return;
      }
      if (e.target.isContentEditable) return;
      if (!e.altKey && ["+", "=", "-", "0"].includes(key)) {
        e.preventDefault();
        if (key === "0") {
          Z(1);
          P([0, 0]);
          T([0, 0]);
        } else zoomBy(key === "-" ? 1 / 1.1 : 1.1);
        return;
      }
      if (["Delete", "Backspace"].includes(e.key)) remove(sel);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function point(e) {
    let r = cv.current.getBoundingClientRect();
    return [
      Math.round(((e.clientX - r.left) * W) / r.width),
      Math.round(((e.clientY - r.top) * H) / r.height),
      e.pointerType === "pen"
        ? +Math.max(0.12, e.pressure * 1.7).toFixed(2)
        : 1,
    ];
  }
  function pick(x, y) {
    return list.findLastIndex(
      (o) => !o.lock && hit(o, x, y, reaction.current.get(o)),
    );
  }
  function down(e, handle = false) {
    if (stage || turning.current || e.button !== 0 || (mailing && touch.size))
      return;
    if (tool === "Text" || tool === "Select") e.preventDefault();
    if (e.pointerType === "touch" && drag.current?.stylus) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    touch.set(e.pointerId, e);
    if (touch.size === 2) {
      let [a, b] = [...touch.values()];
      if (drag.current?.drawing) set(drag.current.before);
      drag.current = {
        pinch: true,
        zoom,
        pan,
        x: a.clientX + b.clientX,
        y: a.clientY + b.clientY,
        d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
      };
      return;
    }
    let [x, y, r] = point(e),
      d = (drag.current = {
        x,
        y,
        cx: e.clientX,
        cy: e.clientY,
        pan,
        tilt,

        stylus: e.pointerType === "pen",
      });
    if (handle) {
      if (handle !== true) d.handle = handle;
      d.i = sel;
      d.list = list;
      return;
    }
    respond(e, true);
    if (preview) {
      d.flip = !list.some(
        (o) => interactive(o) && hit(o, x, y, reaction.current.get(o)),
      );
      return;
    }
    if (tool === "Pan") return;
    if (tool === "Draw") {
      show("");
      fx("pen");
      record();
      d.before = doc;
      d.drawing = { ...activePen, x, y, pts: [[0, 0, r]] };
      layers([...list, d.drawing], false);
      return;
    }
    let i = pick(x, y);
    if (tool === "Erase") {
      remove(i);
      return;
    }
    if (tool === "Text" && list[i]?.text == null) {
      add({
        ...base,
        ...type,
        x,
        y,
        size: 96,
        text: "Your text",
        color: pen.color,
        finish: activePen.finish,
      });
      return;
    }
    if (i >= 0) {
      select(i);
      choose("Select");
      show("Edit");
      d.i = i;
      d.list = list;
    } else {
      d.flip = tool === "Select" && !panel && sel < 0;
      reset();
    }
  }
  function move(e) {
    let d = drag.current;
    if (!d || !touch.has(e.pointerId)) {
      if (!d && e.pointerType !== "touch" && !e.buttons) respond(e);
      return;
    }
    touch.set(e.pointerId, e);
    if (d.pinch) {
      if (touch.size === 2) {
        let [a, b] = [...touch.values()];
        Z(
          Math.max(
            0.5,
            Math.min(
              4,
              (d.zoom *
                Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) /
                d.d,
            ),
          ),
        );
        P([
          d.pan[0] + (a.clientX + b.clientX - d.x) / 2,
          d.pan[1] + (a.clientY + b.clientY - d.y) / 2,
        ]);
      }
      return;
    }
    let dx = e.clientX - d.cx,
      dy = e.clientY - d.cy;
    if (Math.hypot(dx, dy) > 5) d.flip = false;
    if (preview) {
      if (Math.hypot(dx, dy) < 5 && !d.gesture) return;
      d.gesture ??= mailing && dy > Math.abs(dx) * 0.65 ? "insert" : "tilt";
      if (d.gesture === "insert") {
        const el = cv.current.parentElement;
        el.classList.add("dragging");
        const h = el.offsetHeight;
        d.travel = Math.min(1, Math.max(0, dy / (h * 1.13)));
        el.style.setProperty("--travel", d.travel);
        return;
      }
      T([
        Math.max(-85, Math.min(85, d.tilt[0] + dx / 5)),
        Math.max(-65, Math.min(65, d.tilt[1] - dy / 5)),
      ]);
      return;
    }
    if (tool === "Pan") {
      P([d.pan[0] + dx, d.pan[1] + dy]);
      return;
    }
    let [x, y, r] = point(e);
    if (tool === "Erase") {
      remove(pick(x, y));
      return;
    }
    if (d.drawing) {
      let o = d.drawing,
        p = o.pts.at(-1),
        k = 1 - o.smooth / 120;
      d.drawing = {
        ...o,
        pts: [
          ...o.pts,
          [
            Math.round(p[0] + (x - d.x - p[0]) * k),
            Math.round(p[1] + (y - d.y - p[1]) * k),
            r,
          ],
        ],
      };
      layers([...d.before.pages[side], d.drawing], false);
      if (e.timeStamp - (d.last || 0) > 85) {
        fx("pen");
        d.last = e.timeStamp;
      }
    }
    if (d.i != null) {
      if (!d.moved && Math.hypot(dx, dy) < 2) return;
      if (!d.moved) record();
      if (d.handle) {
        d.moved = true;
        layers(
          d.list.map((o, i) => (i === d.i ? transformLayer(o, d, x, y) : o)),
          false,
        );
        return;
      }
      d.moved = true;
      let a = d.list[d.i],
        X = a.x + x - d.x,
        Y = a.y + y - d.y,
        g = [];
      if (Math.abs(X - 750) < 10) {
        X = 750;
        g.push("x");
      }
      if (Math.abs(Y - 480) < 10) {
        Y = 480;
        g.push("y");
      }
      G(g);
      layers(
        d.list.map((o, i) =>
          i === d.i || (a.group && a.group === o.group && !o.lock)
            ? { ...o, x: o.x + X - a.x, y: o.y + Y - a.y }
            : o,
        ),
        false,
      );
    }
  }
  function up(e) {
    const d = drag.current;
    touch.delete(e.pointerId);
    if (!touch.size) drag.current = null;
    if (d?.gesture === "insert") {
      const el = cv.current.parentElement;
      el.classList.remove("dragging");
      el.style.removeProperty("--travel");
      if (e.type === "pointerup" && d.travel > 0.34) sealCard();
      return;
    }
    G([]);
    if (
      e.type === "pointerup" &&
      d?.flip &&
      Math.hypot(e.clientX - d.cx, e.clientY - d.cy) <= 5
    )
      flipCard();
  }
  async function flipCard() {
    if (!ready || stage || turning.current) return;
    fx("paper");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      go(1 - side);
      return;
    }
    const el = cv.current.parentElement;
    const edge = side ? 90 : -90;
    const turn = (from, to, easing) =>
      el.animate(
        [{ rotate: "y " + from + "deg" }, { rotate: "y " + to + "deg" }],
        { duration: 220, easing, fill: "forwards" },
      );
    const out = turn(0, edge, "ease-in");
    turning.current = out;
    try {
      await out.finished;
      if (turning.current !== out) return;
      go(1 - side);
      const incoming = turn(-edge, 0, "ease-out");
      turning.current = incoming;
      await incoming.finished;
      incoming.cancel();
      if (turning.current === incoming) turning.current = null;
    } catch (error) {
      if (error.name !== "AbortError") throw error;
    }
  }
  function cardLink() {
    let data = zlibSync(strToU8(JSON.stringify(doc))),
      s = "";
    for (let b of data) s += String.fromCharCode(b);
    return location.href.split("#")[0] + "#card=" + btoa(s);
  }
  function share() {
    const url = cardLink();
    M("Select the link to copy");
    U(url);
    navigator.clipboard
      ?.writeText(url)
      .then(() => M("Copied"))
      .catch(() => M("Select the link to copy"));
  }
  const mailing = preview && !recipient;
  const packing = stage >= 4;
  // 0 interactive, 1–3 recipient opening, 4 closing, 6 signing, 7 stamping, 5 delivery.
  const sealed = stage === 7 || stage === 5;
  const names = doc.from.trim().split(/\s+/).map(sealLetters).filter(Boolean);
  const monogram =
    sealLetters(doc.initials || "") ||
    (names.length > 1
      ? Array.from(names[0])[0] + Array.from(names.at(-1))[0]
      : Array.from(names[0] || "")[0] || "");
  function beginShare() {
    go(0);
    M("");
    U("");
    setInitials("");
    V(true);
    fx("paper");
  }
  const envelopePaper = React.useMemo(
    () => "url(" + envelopeStock(doc.env).toDataURL() + ")",
    [doc.env],
  );
  const subject = doc.from ? "A card from " + doc.from : "A card for you";
  async function sendCard() {
    try {
      await navigator.share({ title: subject, text: subject, url: link });
    } catch (error) {
      if (error.name !== "AbortError")
        M("Sharing unavailable. Copy the link instead.");
    }
  }
  function sealCard() {
    if (!mailing || stage || turning.current) return;
    T([0, 0]);
    E(4);
    fx("paper");
  }
  useEffect(() => {
    if (stage !== 4 && stage !== 7) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stamp = stage === 7;
    const sound = setTimeout(
      () => fx(stamp ? "click" : "paper"),
      reduced ? 0 : stamp ? 620 : 500,
    );
    const done = setTimeout(
      () => {
        if (stamp) {
          U(cardLink());
          E(5);
        } else E(monogram ? 7 : 6);
      },
      reduced ? 0 : stamp ? 1360 : 1240,
    );
    return () => {
      clearTimeout(done);
      clearTimeout(sound);
    };
  }, [stage, monogram]);
  const linkField = link && (
    <>
      <Input
        readOnly
        aria-label="Card link"
        value={link}
        onFocus={(e) => e.target.select()}
      />
      <small role="status">{msg}</small>
    </>
  );
  const postage =
    doc.stamp === "None" ? null : doc.stamp === "Stag" ? (
      <img className="stamp" src={stampUrl} alt="Stag stamp" />
    ) : (
      <svg viewBox="-120 -120 240 240" aria-hidden="true">
        <path d={shapes[doc.stamp]} />
      </svg>
    );
  const wax = (
    <span
      className="seal"
      role="img"
      aria-label={monogram ? monogram + " wax seal" : "Stag wax seal"}
    >
      <span
        className="wax-face"
        style={{ "--wax": doc.wax === red ? "transparent" : doc.wax }}
      >
        {monogram && (
          <span className="monogram" style={{ "--seal-color": doc.wax }}>
            {monogram}
          </span>
        )}
      </span>
    </span>
  );
  const range = (label, value, min, max, fn, step = 1) => (
    <label>
      {label}
      <input
        aria-label={label}
        type="range"
        {...{ min, max, step, value }}
        onChange={(e) => fn(+e.target.value)}
      />
    </label>
  );
  const options = (label, value, values, fn) => (
    <div className="option-row">
      <span title={label}>{label}</span>
      <Dropdown
        label={label}
        value={value}
        options={Object.fromEntries(values.map((x) => [x, x]))}
        onChange={fn}
      />
    </div>
  );
  const tint = (label, value, fn) => (
    <label>
      {label}
      <input type="color" value={value} onChange={(e) => fn(e.target.value)} />
    </label>
  );
  const btn = (title, icon, fn, active, disabled) => (
    <Icon key={title} {...{ title, icon, active, disabled }} onClick={fn} />
  );
  function material(index) {
    if (m === index) return;
    fx("paper");
    const color = palette[index];
    const [r, g, b] = color
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16));
    const ink = r * 0.2126 + g * 0.7152 + b * 0.0722 < 128 ? "#faedcd" : red;
    change({
      ...(index === 2 && doc.studs == null
        ? { studs: pages[0].some((o) => o.kind === "Stag" && o.autoInk) }
        : {}),
      m: index,

      pages: pages.map((page) =>
        page.map((o) =>
          o.autoInk && ink !== o.color ? { ...o, color: ink } : o,
        ),
      ),
    });
  }
  const studs = metal && doc.format !== "Die-cut" && (
    <label>
      Corner studs
      <input
        type="checkbox"
        checked={!!doc.studs}
        onChange={(e) => change({ studs: e.target.checked })}
      />
    </label>
  );
  const finishDetails =
    finish === "Ink"
      ? tint("Color", target.color, (color) => edit({ color }))
      : range("Depth", target.depth, 1, 10, (depth) => edit({ depth }));
  const editingText = !preview && panel === "Edit" && obj?.text != null;
  function motionControl(layer, label, apply) {
    const choices = ["Auto", "Fade"];
    if (layer.animation === "Mixed") choices.unshift("Mixed");
    if (layer.pts || layer.pen) choices.push("Draw on");
    else {
      if (layer.text != null) choices.push("Write on");
      if (finishFor(layer, m) === "Emboss") choices.push("Press");
    }
    return options(
      label,
      choices.includes(layer.animation) ? layer.animation : "Auto",
      choices,
      (value) => {
        if (value !== "Mixed") apply(value);
      },
    );
  }
  const strokes = list.filter((o) => o.pts && !o.lock);
  const drawing = strokes.some((o) => o.animation !== strokes[0].animation)
    ? { ...strokes[0], animation: "Mixed" }
    : strokes[0];
  return (
    <main className="ql-grain" style={{ "--satin": satin }}>
      {!preview && (
        <header>
          <div className="row">
            <span className="watermark ql-deboss">Imprint</span>
            <input
              className="name"
              aria-label="Card name"
              value={doc.name}
              style={{
                width: Math.min(24, doc.name.length * 0.88 + 1) + "ch",
              }}
              onChange={(e) => change({ name: e.target.value })}
            />
          </div>

          <div className="row">
            {btn("Sound", sound ? I.Volume2 : I.VolumeX, () => {
              S(!sound);
              if (!sound) play();
            })}
            <Button
              aria-label="Share"
              variant="primary"
              trailing={<I.ArrowUpRight />}
              disabled={!ready}
              onClick={beginShare}
            >
              Share
            </Button>
          </div>
        </header>
      )}
      <section
        className={mailing ? "preview mailing" : preview ? "preview" : ""}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) reset();
        }}
      >
        <div
          className={
            "holder" + (packing ? " packing" : "") + (sealed ? " stamped" : "")
          }
          style={{
            transform:
              "translate(" +
              pan[0] +
              "px," +
              pan[1] +
              "px) scale(" +
              zoom +
              ")",
          }}
        >
          <div className="serving-paper" aria-hidden="true" />
          {mailing && (
            <div
              className="stationery lining"
              aria-hidden="true"
              style={{ "--stock": envelopePaper }}
            >
              <div className="pocket-back" />
              <div className="pocket-flap" />
            </div>
          )}
          <div
            className="stationery pocket"
            aria-hidden="true"
            style={{ "--stock": envelopePaper }}
          >
            <div className="pocket-back" />
            <div className="pocket-front" />
            <div className="pocket-flap" />
            {packing && (
              <>
                {sealed && (
                  <>
                    {wax}
                    <div className="seal-press" />
                  </>
                )}
                {postage && <div className="postage">{postage}</div>}
                <div className="mail-name">
                  {doc.to}
                  <br />
                  {doc.address}
                </div>
                {doc.from && <small>From {doc.from}</small>}
              </>
            )}
          </div>
          <div
            className={
              "card " +
              doc.format +
              (metal ? " metal" : m === 4 ? " vellum" : "") +
              (ready ? " ready" : "")
            }
            style={{
              "--paper": palette[m],
              transform:
                "rotateX(" + tilt[1] + "deg) rotateY(" + tilt[0] + "deg)",
            }}
          >
            <canvas
              width={W}
              height={H}
              ref={cv}
              style={{
                cursor:
                  preview || tool === "Pan"
                    ? "grab"
                    : tool === "Select"
                      ? "default"
                      : tool === "Text"
                        ? "text"
                        : "crosshair",
              }}
              onPointerDown={down}
              onPointerMove={move}
              onPointerLeave={() => {
                hovered.current = null;
              }}
              tabIndex={stage ? -1 : 0}
              role="button"
              aria-label={
                side
                  ? "Back of card. Flip to front"
                  : "Front of card. Flip to back"
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (!e.repeat) flipCard();
                }
              }}
              title={
                mailing
                  ? "Click to flip · Drag down to seal"
                  : preview
                    ? "Click to flip · Drag to tilt"
                    : tool === "Select"
                      ? "Click blank space to flip"
                      : undefined
              }
              onPointerUp={up}
              onPointerCancel={up}
            />
            {list.map((layer, i) => isGame(layer) && (
              <CardGame key={layer.kind + side + "-" + i + "-" + preview} layer={layer} ink={m === 4}
                onDelete={!preview && !layer.lock ? () => remove(i) : undefined}
                enabled={ready && !stage && (preview || (tool === "Select" && !panel))} />
            ))}
            {editingText && (
              <Lettering
                key={sel}
                layer={obj}
                edit={edit}
                close={() => reset()}
                move={down}
                drag={move}
                release={up}
                remove={() => remove(sel)}
                duplicate={() => add({ ...obj, x: obj.x + 45, y: obj.y + 45 })}
                adjustments={
                  <>
                    {range("Spacing", obj.spacing, -10, 35, (spacing) =>
                      edit({ spacing }),
                    )}
                    {range(
                      "Leading",
                      obj.line,
                      0.6,
                      2,
                      (line) => edit({ line }),
                      0.05,
                    )}
                    {range("Curve", obj.curve, -100, 100, (curve) =>
                      edit({ curve }),
                    )}
                  </>
                }
                details={
                  <>
                    {finishDetails}
                    {motionControl(obj, "Animation", (animation) =>
                      edit({ animation }),
                    )}
                    {playControl}
                  </>
                }
              />
            )}
            {!preview && panel === "Edit" && obj && !obj.lock && (
              <Selection
                o={obj}
                {...{ down, move, up, ready }}
                close={() => reset()}
                duplicate={() => add({ ...obj, x: obj.x + 45, y: obj.y + 45 })}
                remove={() => remove(sel)}
              >
                {!isGame(obj) && finishDetails}
              </Selection>
            )}
            {guide.map((g) => (
              <div key={g} className={g} />
            ))}
          </div>
        </div>
      </section>
      {!preview && (
        <>
          <ToolMaterials />
          <nav className="editor-tools" aria-label="Card tools">
            {[
              "Select",
              "Draw",
              "Erase",
              "Text",
              "Decorate",
              "Games",
              "Pan",
              "Animate",
              "Layers",
              "Card",
            ].map((t) =>
              btn(
                t,
                <ToolIcon name={t} />,
                () =>
                  reset(
                    ["Draw", "Erase", "Text", "Pan"].includes(t) ? t : "Select",
                    ["Draw", "Decorate", "Games", "Animate", "Layers", "Card"].includes(
                      t,
                    ) && panel !== t
                      ? t
                      : "",
                  ),
                panel === t || (tool === t && (!panel || panel === "Edit")),
              ),
            )}
            <Menu
              className="material-picker"
              align="end"
              width={184}
              label="Material"
              trigger={
                <Pressable
                  className="material-trigger"
                  title="Material"
                  aria-label={"Material: " + materials[m]}
                >
                  <span className="stock-fan" aria-hidden="true">
                    {[...[2, 4, 5, 7].filter(j => j !== m), m].map(j => (
                      <span key={j} data-stock={materials[j]}>
                        <Sample m={j} color={palette[j]} />
                      </span>
                    ))}
                  </span>
                </Pressable>
              }
            >
              {[2, 4, 5, 7].map((j) => (
                <MenuItem
                  key={j}
                  role="menuitemradio"
                  aria-checked={m === j}
                  checked={m === j}
                  active={m === j}
                  tabIndex={-1}
                  icon={<Sample m={j} color={palette[j]} />}
                  onSelect={() => material(j)}
                >
                  {materials[j]}
                </MenuItem>
              ))}
            </Menu>
          </nav>
          {panel && panel !== "Edit" && (
            <aside className={panel}>
              <div className="row head">
                <span>{panel}</span>
                {btn("Close", I.X, () => reset())}
              </div>
              {panel === "Card" && (
                <>
                  {options(
                    "Format",
                    doc.format,
                    ["Flat", "Layered", "Die-cut"],
                    (format) => change({ format }),
                  )}
                  {studs}
                  {range("Lighting", light, -1, 1, L, 0.05)}
                  {deviceControl}
                  <hr />
                  <strong>Envelope</strong>
                  {["to", "from", "address"].map((k) => (
                    <Input
                      aria-label={
                        k === "address"
                          ? "Address on envelope"
                          : k === "to"
                            ? "Recipient"
                            : "Sender"
                      }
                      key={k}
                      placeholder={
                        k === "address"
                          ? "Address"
                          : k === "to"
                            ? "Recipient"
                            : "Sender"
                      }
                      value={doc[k]}
                      onChange={(e) =>
                        change({
                          [k]: e.target.value,
                          ...(k === "from" ? { initials: "" } : {}),
                        })
                      }
                    />
                  ))}
                  <Input
                    aria-label="Seal initials"
                    placeholder={
                      monogram ? "Seal initials · " + monogram : "Seal initials"
                    }
                    value={doc.initials || ""}
                    onChange={(e) =>
                      change({ initials: sealLetters(e.target.value) })
                    }
                  />
                  {tint("Envelope", doc.env, (env) =>
                    change({ env, customEnvelope: true }),
                  )}
                  {tint("Wax seal", doc.wax, (wax) => change({ wax }))}
                  {options(
                    "Stamp",
                    doc.stamp,
                    ["None", "Stag", "Star", "Tree", "Heart"],
                    (stamp) => change({ stamp }),
                  )}

                  <small>
                    {saved ? "Saved on this device" : "Storage full"}
                  </small>
                </>
              )}
              {panel === "Games" && (
                <>
                  <div className="grid game-picker">
                    {games.map(kind => (
                      <Button key={kind} onClick={() => addGame(kind)} disabled={pages[gameSide].some(isGame)}>
                        {kind === "Stocking" ? <I.Cookie size={29} /> : <I.Trees size={29} />}
                        {kind}{gameSide !== side ? " · back" : ""}
                      </Button>
                    ))}
                  </div>
                  {pages.map((items, face) => items.map((item, index) =>
                    isGame(item) && (
                      <Button key={face + "-" + index} icon={<I.Trash2 />}
                        disabled={item.lock}
                        onClick={() => remove(index, face)}>
                        {item.lock ? "Locked" : "Delete"} {item.kind} · {face ? "back" : "front"}
                      </Button>
                    )
                  ))}
                </>
              )}
              {panel === "Decorate" && (
                <div className="grid">
                  {["Stag", ...Object.keys(shapes), "Border"].map((kind) => (
                    <Button
                      key={kind}
                      onClick={() =>
                        add(
                          kind === "Stag"
                            ? { ...initial.pages[0][0], y: 480 }
                            : { ...base, kind },
                        )
                      }
                    >
                      <canvas
                        width="150"
                        height="96"
                        ref={(c) => {
                          if (!c) return;
                          const ctx = c.getContext("2d");
                          ctx.clearRect(0, 0, 150, 96);
                          if (kind === "Border") {
                            ctx.strokeStyle = red;
                            ctx.lineWidth = 3;
                            ctx.setLineDash([7, 4]);
                            ctx.strokeRect(17, 10, 116, 76);
                            return;
                          }
                          ctx.drawImage(
                            mask({
                              ...base,
                              kind,
                              s:
                                kind === "Stag"
                                  ? 1.7
                                  : kind === "Bow"
                                    ? 4
                                    : 4.5,
                              y: kind === "Bow" ? 365 : 480,
                            }).canvas,
                            0,
                            0,
                            150,
                            96,
                          );
                          ctx.globalCompositeOperation = "source-in";
                          ctx.fillStyle = red;
                          ctx.fillRect(0, 0, 150, 96);
                          ctx.globalCompositeOperation = "source-over";
                        }}
                      />
                      {kind}
                    </Button>
                  ))}
                </div>
              )}
              {panel === "Animate" && (
                <>
                  {!list.length && (
                    <small>
                      Add artwork, text or a drawing to this side first.
                    </small>
                  )}
                  {list.map(
                    (layer, i) =>
                      !isGame(layer) && !layer.pts &&
                      !layer.lock && (
                        <React.Fragment key={i}>
                          {motionControl(
                            layer,
                            name(layer) || "Text",
                            (animation) =>
                              layers(
                                list.map((o) =>
                                  o === layer ? { ...o, animation } : o,
                                ),
                              ),
                          )}
                        </React.Fragment>
                      ),
                  )}
                  {strokes.length > 0 &&
                    motionControl(drawing, "Drawing", (animation) =>
                      layers(
                        list.map((o) =>
                          o.pts && !o.lock ? { ...o, animation } : o,
                        ),
                      ),
                    )}
                  {list.length > 0 && (
                    <>
                      <hr />
                      {options(
                        "Speed",
                        doc.pace || "Natural",
                        Object.keys(durations),
                        (pace) => change({ pace }),
                      )}
                      {playControl}
                    </>
                  )}
                </>
              )}
              {panel === "Layers" &&
                (!list.length
                  ? "Empty side"
                  : list
                      .map((o, i) => (
                        <div key={i} className="row">
                          <button
                            disabled={o.lock}
                            onClick={() => {
                              select(i);
                              choose("Select");
                              show("Edit");
                            }}
                          >
                            {name(o)}
                          </button>
                          {btn(
                            "Group with below",
                            o.group ? I.Unlink : I.Link,
                            () =>
                              layers(
                                list.map((a, j) =>
                                  o.group && a.group === o.group
                                    ? { ...a, group: null }
                                    : !o.group && (i === j || i === j + 1)
                                      ? {
                                          ...a,
                                          group:
                                            list[i - 1]?.group || Date.now(),
                                        }
                                      : a,
                                ),
                              ),
                            !!o.group,
                            !i && !o.group,
                          )}
                          {btn(
                            "Raise",
                            I.ArrowUp,
                            () => {
                              let l = list.slice();
                              l.splice(i + 1, 0, ...l.splice(i, 1));
                              layers(l);
                            },
                            false,
                            i === list.length - 1,
                          )}
                          {btn("Lock", o.lock ? I.Lock : I.Unlock, () =>
                            layers(
                              list.map((a, j) =>
                                j === i ? { ...a, lock: !o.lock } : a,
                              ),
                            ),
                          )}
                        </div>
                      ))
                      .reverse())}
              {panel === "Draw" && (
                <>
                  {motionControl(activePen, "Animation", (animation) =>
                    edit({ animation }),
                  )}
                  {options(
                    "Tool",
                    activePen.pen,
                    [
                      "Fountain",
                      "Calligraphy",
                      "Fine liner",
                      "Pencil",
                      "Brush",
                      "Chalk",
                      "Metallic",
                      "Needle",
                      "Stylus",
                    ],
                    (p) =>
                      settings({
                        ...pen,
                        pen: p,
                        explicitFinish: true,
                        width:
                          { "Fine liner": 3, Brush: 24, Chalk: 18, Pencil: 5 }[
                            p
                          ] || 10,
                      }),
                  )}
                  {range("Width", pen.width, 1, 65, (width) => edit({ width }))}
                  {range("Smooth", pen.smooth, 0, 100, (smooth) =>
                    edit({ smooth }),
                  )}
                  {pen.pen === "Calligraphy" &&
                    range("Angle", pen.angle, 0, 180, (angle) =>
                      edit({ angle }),
                    )}
                  {finishDetails}
                </>
              )}
            </aside>
          )}
        </>
      )}
      {mailing && (
        <>
          <div className="exitMail">
            <IconButton label="Edit card" title="Edit card" onClick={exit}>
              <I.X />
            </IconButton>
          </div>
          {!stage && (
            <button
              className="drop-hint"
              onClick={sealCard}
              aria-label="Insert card"
            >
              <I.ArrowDown size={15} />
              Drag the card into the envelope
            </button>
          )}
          {stage === 6 && (
            <form
              className="delivery sign-seal"
              onSubmit={(e) => {
                e.preventDefault();
                if (!initials) return;
                change({ initials });
                E(7);
              }}
            >
              <label htmlFor="initials">Your initials for the wax seal</label>
              <div className="row">
                <Input
                  id="initials"
                  aria-label="Your initials"
                  autoComplete="off"
                  value={initials}
                  placeholder="AB"
                  onChange={(e) => setInitials(sealLetters(e.target.value))}
                />
                <Button type="submit" variant="primary" disabled={!initials}>
                  Stamp seal
                </Button>
              </div>
            </form>
          )}
          {stage === 5 && (
            <div className="delivery">
              <div className="row">
                {navigator.share && (
                  <Button
                    variant="primary"
                    icon={<I.Share />}
                    onClick={sendCard}
                  >
                    Share
                  </Button>
                )}
                <Button
                  variant={navigator.share ? "secondary" : "primary"}
                  icon={<I.Mail />}
                  onClick={() => {
                    location.href =
                      "mailto:?subject=" +
                      encodeURIComponent(subject) +
                      "&body=" +
                      encodeURIComponent(
                        (doc.to ? "Dear " + doc.to + ",\n\n" : "") +
                          "Open your card:\n" +
                          link,
                      );
                    M("If no email app opened, copy the link instead.");
                  }}
                >
                  Email
                </Button>
                <Button icon={<I.Link />} onClick={share}>
                  Copy card link
                </Button>
              </div>
              {msg ? (
                linkField
              ) : (
                <small>
                  Anyone with the link can open the card and read the envelope.
                </small>
              )}
              {pages.some((page) =>
                page.some((o) => o.font?.startsWith("local:")),
              ) && (
                <small>
                  Device fonts aren’t included in the link. Recipients without
                  them will see Inter.
                </small>
              )}
            </div>
          )}
        </>
      )}
      {stage > 0 && !packing && (
        <>
          <div className={stage === 3 ? "envelope opened" : "envelope"}>
            <button
              style={{
                "--address-ink":
                  parseInt(doc.env.slice(1, 3), 16) * 0.299 +
                    parseInt(doc.env.slice(3, 5), 16) * 0.587 +
                    parseInt(doc.env.slice(5), 16) * 0.114 <
                  145
                    ? "#fff2dc"
                    : "#252523",
                backgroundColor: doc.env,
                backgroundImage: envelopePaper,
                "--stock": envelopePaper,
              }}
              onClick={() => {
                fx(stage === 1 ? "click" : "paper");
                if (stage < 3) E(stage + 1);
                else {
                  E(0);
                  cv.current.animate(
                    [
                      { transform: "translateY(45%)", opacity: 0 },
                      { transform: "none", opacity: 1 },
                    ],
                    650,
                  );
                }
              }}
            >
              {stage === 3 && (
                <canvas
                  aria-hidden="true"
                  className={m === 4 ? "enclosed vellum" : "enclosed"}
                  width={W}
                  height={H}
                  ref={(el) => {
                    if (el) render(el, doc, 0, lightX, 1, lightY);
                  }}
                />
              )}
              <div className="pocket-front" />
              <div className={"pocket-flap f" + stage} />
              {postage}
              {stage === 1 && wax}
              <div className="address">
                {doc.to}
                <br />
                {doc.address}
              </div>
              <small>{doc.from && "From " + doc.from}</small>
            </button>
            {["", "Break the seal", "Open envelope", "Pull out card"][stage]}
          </div>
        </>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
