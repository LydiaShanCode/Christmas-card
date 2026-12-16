import { Lettering } from "./Lettering";
import { contact, interactive } from "./reaction";
import { animated, durations } from "./motion";
import { satin } from "./liner";
import React, { useState as use, useEffect, useRef } from "react";
import { useDeviceTilt, lighting } from "./orientation";
import { createRoot } from "react-dom/client";
import {
  Switch,
  Button,
  Input,
  IconButton,
  Dropdown,
  BrandSwitcher,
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
const shades = [
  ["Bordeaux", "Midnight", "Evergreen", "Ivory"],
  ["White", "Warm Ivory", "Cream", "Blush"],
  ["Brushed steel", "Silver", "Champagne", "Rose gold", "Gunmetal"],
  ["Forest", "Cranberry", "Cream", "Powder blue", "Pink"],
  ["Frost", "Ice blue"],
  ["Opal"],
  ["Ivory", "Natural", "Sage", "Dusty blue", "Burgundy"],
  ["White", "Fog", "Carmine", "Ecru", "Fir"],
];
const red = "#921518",
  base = {
    s: 1,
    x: 750,
    y: 480,
    rot: 0,
    color: red,
    finish: "Embroidery",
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
  m: 1,
  palette: colors.map((a) => a[0]),
  format: "Folded",
  pop: "Tree",
  to: "",
  from: "",
  address: "",
  env: "#ffffff",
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
        finish: "Ink",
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
// Update the former stock stationery only for local drafts. Keep received
// cards and individually chosen envelope colours intact.
if (!recipient && start?.env === "#eee1ca") {
  start = { ...start, env: initial.env };
}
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
      <C />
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
  const choice = useBrand("imprint-brand", "quiet-luxury");
  const [appearance, setAppearance] = use(() => {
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
      finish: "Ink",
    }),
    [zoom, Z] = use(1),
    [pan, P] = use([0, 0]),
    [light, L] = use(0),
    [tilt, T] = use([0, 0]),
    [sound, S] = use(true),
    [preview, V] = use(recipient),
    [open, O] = use(0),
    [stage, E] = use(recipient ? 1 : 0),
    [link, U] = use(""),
    [msg, M] = use(""),
    [saved, A] = use(true),
    [ready, R] = use(false),
    [guide, G] = use([]),
    [hide, B] = use(false);
  let cv = useRef(),
    history = useRef([]).current,
    future = useRef([]).current,
    drag = useRef(),
    touch = useRef(new Map()).current,
    frame = useRef(),
    cover = useRef(),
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
  const [coverX, coverY] = lighting(light, tilt, sensor.offset, -1.8 * open);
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
    if (p.finish) p.explicitFinish = true;
    if (obj && p.color) p.autoInk = false;
    if (!obj) settings({ ...(p.finish ? activePen : pen), ...p });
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
  function remove(i) {
    if (list[i] && !list[i].lock) {
      layers(list.filter((_, j) => j !== i));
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
  const reaction = useRef(null);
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
      (o) =>
        o.kind &&
        o.interactive !== false &&
        interactive(o, finishFor(o, m)) &&
        hit(o, x, y),
    );
    if (!tap && hovered.current === layer) return;
    hovered.current = layer;
    if (
      !layer ||
      (reaction.current?.layer === layer &&
        performance.now() - reaction.current.start < 1950)
    )
      return;
    reaction.current = contact(layer, x, y);
    restartReplay((id) => id + 1);
  }
  const [replayID, restartReplay] = use(0);
  const [playing, setPlaying] = use(false);
  const hasMotion = list.some(animated);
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
    reaction.current = null;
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
    reaction.current = hovered.current = null;
    const autoplay =
      ready &&
      preview &&
      !stage &&
      hasMotion &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches;
    replayStart.current = autoplay ? performance.now() : null;
    setPlaying(autoplay);
  }, [doc, side, preview, stage, ready, hasMotion]);
  useEffect(() => {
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
      if (
        reaction.current &&
        performance.now() - reaction.current.start >= 1950
      )
        reaction.current = null;
      render(cv.current, doc, side, lightX, progress, lightY, reaction.current);
      if (progress < 1 || reaction.current)
        frame.current = requestAnimationFrame(paintCard);
      else {
        replayStart.current = null;
        setPlaying(false);
      }
    }
    paintCard();
    return () => cancelAnimationFrame(frame.current);
  }, [doc, side, ready, lightX, lightY, replayID, preview, stage]);
  const showingCover =
    preview && doc.format !== "Flat" && open > 0 && open < 51;
  useEffect(() => {
    if (showingCover) render(cover.current, doc, 0, coverX, 1, coverY);
  }, [showingCover, doc, ready, coverX, coverY]);
  function exit() {
    E(0);
    V(false);
    B(false);
    O(0);
    go(0);
  }
  useEffect(() => {
    function key(e) {
      if (e.key === "Escape") {
        if (preview && !recipient) exit();
        else {
          B(false);
          reset();
        }
      }
      if (e.target.isContentEditable) {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
          e.preventDefault();
          e.shiftKey ? undo(future, history) : undo(history, future);
        }
        return;
      }
      if (preview || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? undo(future, history) : undo(history, future);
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
    return list.findLastIndex((o) => !o.lock && hit(o, x, y));
  }
  function down(e, movingText = false) {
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
        open,
        stylus: e.pointerType === "pen",
      });
    if (movingText) {
      d.i = sel;
      d.list = list;
      return;
    }
    respond(e, true);
    if (preview || tool === "Pan") return;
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
    } else reset();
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
    if (preview) {
      // Reserve the outer edges for opening and closing. Choose the
      // gesture once so crossing a diagonal never switches modes.
      if (!d.gesture) {
        if (Math.hypot(dx, dy) < 3) return;
        const atEdge = d.open > 0 ? d.x < W * 0.15 : d.x > W * 0.85;
        d.gesture =
          doc.format !== "Flat" && atEdge && Math.abs(dx) > Math.abs(dy)
            ? "fold"
            : "tilt";
      }
      if (d.gesture === "fold") fold(d.open - dx / 3);
      else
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
      if (!d.moved) record();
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
    touch.delete(e.pointerId);
    if (!touch.size) drag.current = null;
    G([]);
  }
  function fold(v) {
    v = Math.min(100, Math.max(0, v));
    O(v);
    page(v > 0 ? 1 : 0);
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
  const packing = stage === 4 || stage === 5;
  const envelopePaper = React.useMemo(
    () => "url(" + surface(1, doc.env, 700, 440).toDataURL() + ")",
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
    go(0);
    O(0);
    V(true);
    U(cardLink());
    M("");
    E(4);
    fx("paper");
  }
  useEffect(() => {
    if (stage !== 4) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      E(5);
      return;
    }
    const fold = setTimeout(() => fx("paper"), 2250);
    const press = setTimeout(() => fx("click"), 3350);
    const done = setTimeout(() => E(5), 4000);
    return () => {
      clearTimeout(fold);
      clearTimeout(press);
      clearTimeout(done);
    };
  }, [stage]);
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
    <span className="seal" role="img" aria-label="Stag wax seal">
      <span
        className="wax-face"
        style={{ "--wax": doc.wax === red ? "transparent" : doc.wax }}
      />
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
  function material(index, color = palette[index]) {
    const next = palette.map((c, i) => (i === index ? color : c));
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
      palette: next,
      pages: pages.map((page) =>
        page.map((o) =>
          o.autoInk && ink !== o.color ? { ...o, color: ink } : o,
        ),
      ),
    });
  }
  function paint(v) {
    material(m, v);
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
  const finishPicker = options(
    "Finish",
    finish,
    [
      "Ink",
      "Embroidery",
      "Foil",
      "Emboss",
      "Deboss",
      "Engrave",
      "Gloss",
      "Puff",
    ],
    (finish) => {
      edit({ finish, ...(finish === "Foil" ? { color: "#dba94b" } : {}) });
      fx();
    },
  );
  const finishDetails = (
    <>
      {!["Emboss", "Engrave", "Deboss", "Gloss"].includes(finish) &&
        tint("Color", target.color, (color) => edit({ color }))}
      {finish === "Foil" && (
        <div className="row">
          {["#dba94b", "#c0c4c9", "#cc8976"].map((color) => (
            <button
              key={color}
              aria-label={color}
              className="dot"
              style={{ background: color }}
              onClick={() => edit({ color })}
            />
          ))}
        </div>
      )}
      {finish === "Embroidery" && (
        <>
          {options(
            "Stitch",
            target.style,
            ["Satin", "Chain", "Running"],
            (style) => edit({ style }),
          )}
          {range("Length", target.stitch, 3, 17, (stitch) => edit({ stitch }))}
        </>
      )}
      {finish !== "Ink" &&
        range("Depth", target.depth, 1, 10, (depth) => edit({ depth }))}
    </>
  );
  const effects = (
    <>
      {finishPicker}
      {finishDetails}
    </>
  );
  const editingText = !preview && panel === "Edit" && obj?.text != null;
  function motionControl(layer, label, apply) {
    const choices = ["None", "Fade"];
    if (layer.animation === "Mixed") choices.unshift("Mixed");
    if (layer.pts || layer.pen) choices.push("Draw on");
    else {
      if (layer.text != null) choices.push("Write on");
      if (
        ["Emboss", "Deboss", "Engrave"].includes(finishFor(layer, m)) ||
        layer.animation === "Press"
      )
        choices.push("Press");
    }
    return options(label, layer.animation || "None", choices, (value) => {
      if (value !== "Mixed") apply(value);
    });
  }
  const strokes = list.filter((o) => o.pts && !o.lock);
  const drawing = strokes.some((o) => o.animation !== strokes[0].animation)
    ? { ...strokes[0], animation: "Mixed" }
    : strokes[0];
  let tabs = (
    <div className="tabs">
      {["Front", "Inside", "Back"].map((s, i) => (
        <button
          key={s}
          className={side === i ? "on" : ""}
          onClick={() => {
            go(i);
            O(i === 1 ? 100 : 0);
            fx("paper");
          }}
        >
          {s}
        </button>
      ))}
    </div>
  );
  let zoomer = (
    <div className="row zoom">
      {btn("Zoom out", I.Minus, () => Z(Math.max(0.5, zoom - 0.1)))}
      <button
        title="Reset view"
        onClick={() => {
          Z(1);
          P([0, 0]);
          T([0, 0]);
        }}
      >
        {Math.round(zoom * 100)}%
      </button>
      {btn("Zoom in", I.Plus, () => Z(Math.min(4, zoom + 0.1)))}
    </div>
  );
  return (
    <main
      className="ql-grain"
      style={{ "--satin": satin }}
      onClick={() => {
        if (hide) B(false);
      }}
    >
      {!hide && !stage && (
        <header>
          <div className="row">
            <strong className="imprint-logo ql-deboss">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path d="M0 8 4 6 13 29 9 29 Z M6 5 10 3 15 29 14 29 Z M12.4 2 16 1 19 1 17.1 29 16 29Z M21.4 2 26 4 19.3 29 18.2 29 Z M28 5 32 7.6 23 29 20.5 29 Z" />
              </svg>
              Imprint
            </strong>
            {!preview && (
              <>
                <i />
                <input
                  className="name"
                  aria-label="Card name"
                  value={doc.name}
                  style={{
                    width: Math.min(24, doc.name.length * 0.88 + 1) + "ch",
                  }}
                  onChange={(e) => change({ name: e.target.value })}
                />
                {btn("Card menu", I.ChevronDown, () =>
                  reset("Select", panel === "File" ? "" : "File"),
                )}
              </>
            )}
          </div>
          {tabs}
          <div className="row">
            {!preview ? (
              <>
                {btn(
                  "Undo",
                  I.Undo2,
                  () => undo(history, future),
                  false,
                  !history.length,
                )}
                {btn(
                  "Redo",
                  I.Redo2,
                  () => undo(future, history),
                  false,
                  !future.length,
                )}
                <i />
                <Button
                  variant="ghost"
                  aria-label="Preview"
                  icon={<I.Eye />}
                  onClick={() => {
                    reset();
                    V(true);
                    O(side === 1 ? 100 : 0);
                  }}
                >
                  Preview
                </Button>
                <Button
                  aria-label="Share"
                  variant="primary"
                  trailing={<I.ArrowUpRight />}
                  onClick={() => reset("Select", "Share")}
                >
                  Share
                </Button>
              </>
            ) : (
              <>
                {btn("Sound", sound ? I.Volume2 : I.VolumeX, () => {
                  S(!sound);
                  if (!sound) play();
                })}
                {btn("Inspect", I.Maximize, () => B(true))}
                <Button
                  onClick={
                    recipient
                      ? () => {
                          E(1);
                          go(0);
                          O(0);
                        }
                      : exit
                  }
                >
                  {recipient ? "Envelope" : "Edit card"}
                </Button>
              </>
            )}
          </div>
        </header>
      )}
      <section
        className={preview ? "preview" : ""}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) reset();
        }}
      >
        <div
          className={packing ? "holder packing" : "holder"}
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
          {packing && (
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
                {wax}
                <div className="seal-press" />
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
              (metal ? " metal" : "") +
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
              title={
                preview
                  ? doc.format === "Flat"
                    ? "Drag to tilt"
                    : "Drag to tilt · Drag from the edge to fold"
                  : undefined
              }
              onPointerUp={up}
              onPointerCancel={up}
            />
            {editingText && (
              <Lettering
                key={sel}
                layer={obj}
                edit={edit}
                fonts={fonts}
                finish={finishPicker}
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
                    {range("Scale", obj.s, 0.1, 4, (s) => edit({ s }), 0.01)}
                    {range("Rotate", obj.rot, -180, 180, (rot) =>
                      edit({ rot }),
                    )}
                  </>
                }
                details={
                  <>
                    {finishDetails}
                    {motionControl(obj, "Animation", (animation) =>
                      edit({ animation }),
                    )}
                    {animated(obj) && playControl}
                  </>
                }
              />
            )}
            {guide.map((g) => (
              <div key={g} className={g} />
            ))}
            {showingCover && (
              <div
                className="fold"
                style={{ transform: "rotateY(" + -open * 1.8 + "deg)" }}
              >
                <canvas width={W} height={H} ref={cover} />
              </div>
            )}
            {preview && doc.format === "Pop-up" && open > 0 && (
              <svg
                className="pop"
                viewBox="-120 -120 240 240"
                style={{
                  transform:
                    "rotateX(" +
                    (90 - open * 0.8) +
                    "deg) scale(" +
                    open / 100 +
                    ")",
                }}
              >
                <path fill={red} d={shapes[doc.pop]} />
                {doc.pop === "Bow" && (
                  <path fill={red} transform="scale(-1 1)" d={shapes.Bow} />
                )}
                {doc.pop === "Snowflake" &&
                  [1, 2, 3, 4, 5].map((i) => (
                    <path
                      key={i}
                      fill={red}
                      transform={"rotate(" + i * 60 + ")"}
                      d={shapes.Snowflake}
                    />
                  ))}
              </svg>
            )}
          </div>
        </div>
      </section>
      {!preview && (
        <>
          <nav>
            {[
              ["Select", I.MousePointer2],
              ["Draw", I.PenLine],
              ["Erase", I.Eraser],
              ["Text", I.Type],
              ["Decorate", I.Shapes],
              ["Pan", I.Hand],
              ["Animate", I.Clapperboard],
              ["Layers", I.Layers],
              ["Card", I.SlidersHorizontal],
            ].map(([t, C]) =>
              btn(
                t,
                C,
                () =>
                  reset(
                    ["Draw", "Erase", "Text", "Pan"].includes(t) ? t : "Select",
                    ["Draw", "Decorate", "Animate", "Layers", "Card"].includes(
                      t,
                    ) && panel !== t
                      ? t
                      : "",
                  ),
                panel === t || (tool === t && (!panel || panel === "Edit")),
              ),
            )}
          </nav>
          {!panel && (
            <div className="palette" aria-label={materials[m] + " colors"}>
              {colors[m].map((v, i) => (
                <button
                  key={v}
                  title={shades[m][i]}
                  aria-label={shades[m][i]}
                  aria-pressed={palette[m] === v}
                  onClick={() => paint(v)}
                >
                  <Sample m={m} color={v} />
                </button>
              ))}
              <label title="Custom color">
                <I.Plus />
                <input
                  type="color"
                  aria-label="Custom material color"
                  value={palette[m]}
                  onChange={(e) => paint(e.target.value)}
                />
              </label>
            </div>
          )}
          <footer>
            <div className="samples">
              {[1, 2, 4, 5, 7].map((j) => (
                <button
                  key={j}
                  aria-pressed={m === j}
                  className={m === j ? "current" : ""}
                  onClick={() => {
                    fx("paper");
                    if (m === j)
                      reset("Select", panel === "Material" ? "" : "Material");
                    else {
                      material(j);
                      cv.current.animate(
                        [{ opacity: 0.45 }, { opacity: 1 }],
                        350,
                      );
                    }
                  }}
                >
                  <Sample m={j} color={palette[j]} />
                  {materials[j]}
                </button>
              ))}
            </div>
            <div className="row utility">
              {" "}
              {btn("Sound", sound ? I.Volume2 : I.VolumeX, () => {
                S(!sound);
                if (!sound) play();
              })}
              {btn("Material color", I.Palette, () =>
                reset("Select", panel === "Material" ? "" : "Material"),
              )}
            </div>
            {zoomer}
          </footer>
          {panel && !editingText && (
            <aside className={panel}>
              <div className="row head">
                <span>
                  {panel === "Edit" ? name(obj || {}) || "Edit" : panel}
                </span>
                {btn("Close", I.X, () => reset())}
              </div>
              {panel === "File" && (
                <>
                  <BrandSwitcher {...choice} />
                  {options(
                    "Appearance",
                    appearance,
                    ["Light", "Dark", "System"],
                    setAppearance,
                  )}
                  <hr />
                  <label>
                    Title
                    <input
                      aria-label="Rename card"
                      value={doc.name}
                      onChange={(e) => change({ name: e.target.value })}
                    />
                  </label>
                  <Button
                    onClick={() => {
                      change({ ...initial, pages: [[], [], []] });
                      go(0);
                    }}
                  >
                    Blank card
                  </Button>
                  <Button
                    onClick={() => {
                      change(initial);
                      go(0);
                    }}
                  >
                    Load stag design
                  </Button>
                  <small>
                    {saved ? "Saved on this device" : "Storage full"}
                  </small>
                </>
              )}
              {panel === "Material" && (
                <>
                  <div className="row">
                    {colors[m].map((v) => (
                      <button
                        className="dot"
                        key={v}
                        aria-label={v}
                        style={{ background: v }}
                        onClick={() => paint(v)}
                      />
                    ))}
                  </div>
                  {tint("Custom", palette[m], (v) => paint(v))}
                  {studs}
                </>
              )}
              {panel === "Card" && (
                <>
                  {options(
                    "Format",
                    doc.format,
                    ["Flat", "Folded", "Layered", "Die-cut", "Pop-up"],
                    (format) => change({ format }),
                  )}
                  {doc.format === "Pop-up" &&
                    options(
                      "Pop-up",
                      doc.pop,
                      [
                        "Tree",
                        "Village",
                        "Presents",
                        "Star",
                        "Snowflake",
                        "Wreath",
                        "Reindeer",
                        "Bow",
                      ],
                      (pop) => change({ pop }),
                    )}
                  {studs}
                  {range("Lighting", light, -1, 1, L, 0.05)}
                  {deviceControl}
                  <small>
                    {saved ? "Saved on this device" : "Storage full"}
                  </small>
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
                      !layer.pts &&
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
                      {hasMotion ? (
                        playControl
                      ) : (
                        <small>
                          Choose an effect to play this side in Preview and
                          shared cards.
                        </small>
                      )}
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
                        finish:
                          {
                            Metallic: "Foil",
                            Needle: "Embroidery",
                            Stylus: "Emboss",
                          }[p] || "Ink",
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
                  {effects}
                </>
              )}
              {panel === "Edit" && obj && (
                <>
                  {interactive(obj, finish) && (
                    <Switch
                      label="React to touch"
                      checked={obj.interactive !== false}
                      onChange={(interactive) => edit({ interactive })}
                    />
                  )}
                  {motionControl(obj, "Animation", (animation) =>
                    edit({ animation }),
                  )}
                  {animated(obj) && playControl}
                  {effects}
                  {range("Scale", obj.s, 0.1, 4, (s) => edit({ s }), 0.01)}
                  {range("Rotate", obj.rot, -180, 180, (rot) => edit({ rot }))}
                  <div className="row">
                    <Button
                      onClick={() =>
                        add({ ...obj, x: obj.x + 45, y: obj.y + 45 })
                      }
                    >
                      Duplicate
                    </Button>
                    <Button onClick={() => remove(sel)}>Delete</Button>
                  </div>
                </>
              )}
              {panel === "Share" && (
                <>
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
                      onChange={(e) => change({ [k]: e.target.value })}
                    />
                  ))}
                  {tint("Envelope", doc.env, (env) => change({ env }))}
                  {tint("Wax seal", doc.wax, (wax) => change({ wax }))}
                  {options(
                    "Stamp",
                    doc.stamp,
                    ["None", "Stag", "Star", "Tree", "Heart"],
                    (stamp) => change({ stamp }),
                  )}
                  <Button
                    variant="primary"
                    icon={<I.Mail />}
                    onClick={sealCard}
                    disabled={!ready}
                  >
                    Seal envelope
                  </Button>
                  <Button
                    onClick={() => {
                      go(0);
                      O(0);
                      V(true);
                      E(1);
                    }}
                  >
                    Preview envelope
                  </Button>
                  <Button variant="ghost" onClick={share}>
                    Copy card link
                  </Button>
                  {linkField}
                  <small>
                    Anyone with the link can open the card and read the
                    envelope.
                  </small>
                  {/localhost|127\.0\.0\.1/.test(location.hostname) && (
                    <small>
                      Local preview only. Host the site to share across devices.
                    </small>
                  )}
                </>
              )}
            </aside>
          )}
        </>
      )}
      {preview && !stage && !hide && (
        <footer className="controls">
          {doc.format !== "Flat" && range("Open", open, 0, 100, fold)}
          {range("Light", light, -1, 1, L, 0.01)}
          {range("Tilt", tilt[0], -85, 85, (v) => T([v, tilt[1]]))}
          {deviceControl}
          {(hasMotion || list.some((o) => o.pts && !o.animation)) &&
            playControl}
          {zoomer}
        </footer>
      )}
      {packing && (
        <>
          <div className="exitMail">
            <Button onClick={exit} icon={<I.X />}>
              Edit card
            </Button>
          </div>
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
              {msg ? linkField : <small>Sealed and ready to share</small>}
            </div>
          )}
        </>
      )}
      {stage > 0 && !packing && (
        <>
          {!recipient && (
            <div className="exitMail">
              <Button onClick={exit} icon={<I.X />}>
                Edit card
              </Button>
            </div>
          )}
          <div className="envelope">
            <button
              style={{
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
