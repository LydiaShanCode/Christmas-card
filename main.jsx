import { scallopedStock, scallopPreview } from "./scalloped";
import { embroideredStock, lacePlate, usesTexturedInk } from "./embroidered";
import { MyCards, CardStack } from "./MyCards";
import { newDraft, resumeDraft, saveDraft } from "./drafts";
import { carving, carvedStill } from "./cartouche";
import { GiftEditor, GiftReward } from "./GiftCard";
import {importPhoto, preparePhoto} from "./photo";
import { Stamp } from "./Stamp";
import { pearlTurn, metalTurnMs } from "./pearlTurn";
import { flushSync } from "react-dom";
import { pearlOutline } from "./pearl";
import { play } from "./audio";

import { games, isGame } from "./games";
import { CardGame, GameSample } from "./Flight";
import { envelopeStock } from "./cardstock";
import { ToolDock } from "./ToolDock";
import { ToolIcon } from "./ToolIcons";
import { Selection, transformLayer } from "./Selection";
import { Lettering } from "./Lettering";
import { contact, interactive, nextUpdate, touchesHead } from "./reaction";
import { autoAnimate, durations } from "./motion";
import React, { useState as use, useEffect, useRef } from "react";
import { useDeviceTilt, useHoverTilt, lighting } from "./orientation";
import { createRoot } from "react-dom/client";
import {
  Button,
  Input,
  IconButton,
  AnimatedIcon,
  IconSwap,
  MenuList,
  MenuItem,
  Pressable,
  Dropdown,
  Slider,
  Checkbox,
} from "./base";
import * as I from "lucide-react";
import "@fontsource/great-vibes/latin.css";
import "@fontsource/pinyon-script/latin.css";
import "@fontsource/caveat/latin.css";
import { seal, publish, loadShort } from "./shortLinks";
import { openingHint } from "./opening";
import waxStag from "./wax-stag.png";
import lace from "./round-lace.png";
import { Keepsake } from "./Keepsake";
import { cardHash, readCard, migrateLegacy } from "./sharedCard.js";
import {
  clearMasks,
  metalPreview,
  finishFor,
  stagReady,
  plateReady,
  engravedKinds,
  waxImpression,
  materials,
  colors,
  fonts,
  fontFamily,
  render,
  surface,
  hit,
  W,
  H,
} from "./render";
import "@fontsource/mrs-saint-delafield/latin.css";
import "@fontsource/ms-madi/latin.css";
import "./style.css";
import "./stationery.css";
import "./shadows.css";
import "./gift.css";
import "./surfaces.css";
import "./dark.css";

const red = "#921518",
  base = {
    s: 1,
    x: W / 2,
    y: H / 2,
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
const calligraphy = {
  ...base,
  pen: "Calligraphy",
  width: 16,
  angle: 45,
  smooth: 75,
};
const previousStarter = {
  orientation: "portrait",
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
        y: 620,
        depth: 1,
      },
      {
        ...base,
        ...type,
        text: "Merry Christmas",
        autoInk: true,
        y: 995,
        rot: -3,
        depth: 1,
        stitch: 4,
      },
    ],
    [],
  ],
};
const starterPrompt = "Play to unlock your gift";
const gameStarter = {
  ...previousStarter,
  m: 2,
  pages: [
    [
      { ...previousStarter.pages[0][0], y: 595, s: .80, rot: 11 },
      { ...previousStarter.pages[0][1], font: "Elegant cursive", size: 122,
        y: 994, rot: 0, curve: -48 },
    ],
    [
      { ...base, kind: "Sparkle", y: 296, depth: 1, s: .80 },
      { ...base, kind: "Reindeer run", s: .9, starterGame: true },
      { ...base, ...type, font: "Minimal", size: 32, y: 1125,
        text: starterPrompt, starterPrompt: true, depth: 1 },
    ],
  ],
};
const greeting = {
  ...base, ...type, font: "Exposure VAR", size: 48, line: 1.12,
  depth: 1, autoInk: true,
};
const friendStarter = {
  ...gameStarter,
  pages: [
    [
      gameStarter.pages[0][0],
      { ...greeting, text: "to my dearest friend", size: 58, y: 1105, curve: -55 },
    ],
    [
      { ...greeting, text: "<3", y: 310 },
      { ...greeting, y: 550, text: [
        "I hope you are having a",
        "magical time of the year.",
        "I miss you a lot and I’m so",
        "excited to see you achieve",
        "greatness in the new year.",
      ].join("\n") },
    ],
  ],
};
const [stag, dedication] = friendStarter.pages[0];
const frontStarter = {
  ...friendStarter,
  pages: [
    [stag, {
      ...dedication,
      variant: { expo: -25, italic: false, label: "-25" },
      marks: "1".repeat(dedication.text.length),
      size: 60, spacing: -2, line: 1.5, curve: -58,
    }],
    friendStarter.pages[1],
  ],
};
// Center the dedication as one block. Leave space below it for an optional insert.
const centeredStarter = {
  ...frontStarter,
  pages: [
    frontStarter.pages[0],
    friendStarter.pages[1].map((o, i) => ({
      ...o, size: 40, line: 1.05, x: W / 2, y: H / 2 + (i ? 35 : -145),
    })),
  ],
};
const [heart, note] = centeredStarter.pages[1];
const previousGreeting = {
  ...centeredStarter,
  pages: [
    centeredStarter.pages[0],
    [heart, { ...note, text: [
      "I hope you are having a",
      "magical time of the year.",
      "I miss you alot and I'm so",
      "excited to see you achieve",
      "greatness in the new year",
    ].join("\n") }],
  ],
};
function textDefaults(side) {
  return { font: "Exposure VAR", size: side === 0 ? 60 : 40, spacing: -2 };
}
const metalStarter = {
  ...previousGreeting,
  pages: [
    previousGreeting.pages[0].map(o => o.text ? { ...o, ...textDefaults(0) } : o),
    previousGreeting.pages[1].map(o => ({ ...o, ...textDefaults(1) })),
  ],
};
const carvedStarter = { ...metalStarter, m: 5, carved: true };
const initial = { ...metalStarter, m: 7, scalloped: true };
function defaultBack(items, offset = 0) {
  return items.length === 2 && items.every((o, i) => {
    const source = initial.pages[1][i];
    return o.text === source.text && o.x === source.x && o.y === source.y + offset &&
      o.size === source.size && o.s === source.s && o.rot === source.rot;
  });
}
function shiftBack(items, dy) {
  return items.map(o => ({ ...o, y: o.y + dy }));
}
function giftURL(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

const useShortLinks = import.meta.env.VITE_SHORT_LINKS !== "off";
const short = /^\/c(?:\/|$)/.test(location.pathname);
const recipient = short || location.hash.startsWith("#card=");
let start = initial, invalidLink = false;
try {
  start = short ? initial : recipient ? readCard(location.hash) : JSON.parse(localStorage.imprint) ?? initial;
} catch {
  invalidLink = recipient;
}
// Only retire the untouched starter. Never replace an edited card or a recipient link.
if (!recipient && start !== initial) {
  const legacy = {
    name: "Untitled card",
    ...metalStarter,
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
  const saved = JSON.stringify(start);
  if ([legacy, previousStarter, gameStarter, friendStarter, frontStarter, centeredStarter, previousGreeting, metalStarter, carvedStarter].some(card => saved === JSON.stringify(card))) start = initial;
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
if (!recipient && start !== initial) start = migrateLegacy(start);
const narrowScreen = matchMedia("(max-width: 760px)");
function watchScreen(change) {
  narrowScreen.addEventListener("change", change);
  return () => narrowScreen.removeEventListener("change", change);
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
// Keep plain pearl (stock 5 without carved) available for existing cards only.
const carvedStock = "Carved pearl";
const stockOrder = [7, scallopedStock, embroideredStock, 2, carvedStock, 4];
const stockName = index => typeof index === "string" ? index : materials[index];
const decorKinds = ["Stag", ...engravedKinds, "Border"];

function decoration(kind) {
  if (kind === "Stag") return { ...previousStarter.pages[0][0], y: H / 2 };
  if (kind === "Border") return { ...base, kind };
  return { ...base, kind, depth: 1, s: 1.5 };
}

let lastPreview;
function DecorGrid({ texturedInk, m, palette, ready, children }) {
  const grid = useRef(null);
  React.useLayoutEffect(() => {
    if (!ready) return;
    // Render one sheet so every sample shares a single material and lighting pass.
    const color = palette[m];
    if (lastPreview?.m !== m || lastPreview.texturedInk !== texturedInk || lastPreview.color !== color) {
      const sheet = document.createElement("canvas");
      sheet.width = W;
      sheet.height = H;
      const layers = decorKinds.map((kind, i) => ({
        ...decoration(kind),
        x: (i % 4 + 0.5) * 300,
        y: Math.floor(i / 4) * 200 + 100,
        s: kind === "Stag" ? 0.27 : kind === "Bow" ? 0.67 : kind === "Border" ? 1 : 0.68,
        thumbnail: true,
      }));
      render(sheet, { m, embroidered: texturedInk, sample: true, palette, pages: [layers] }, 0);
      lastPreview = { texturedInk, m, color, sheet };
    }
    grid.current.querySelectorAll("canvas").forEach((tile, i) => {
      const ctx = tile.getContext("2d");
      ctx.clearRect(0, 0, 240, 160);
      ctx.drawImage(lastPreview.sheet, (i % 4) * 300 + 30, Math.floor(i / 4) * 200 + 20,
        240, 160, 0, 0, 240, 160);
    });
  }, [m, texturedInk, palette, ready]);
  return <div className="grid decor-grid" ref={grid}>{children}</div>;
}

function Sample({ m, color, stacked = false }) {
  if (m === scallopedStock) return <canvas width="180" height="140" ref={el => {
    if (!el) return;
    const ctx = el.getContext("2d");
    ctx.save();
    ctx.clearRect(0, 0, 180, 140);
    ctx.imageSmoothingQuality = "high";
    ctx.scale(.33, .33);
    ctx.drawImage(scallopPreview(surface(7, color)), 0, 0);
    ctx.restore();
  }} />;
  if (m === embroideredStock) return <canvas width="180" height="140" ref={el => {
    if (!el) return;
    const ctx = el.getContext("2d");
    ctx.clearRect(0,0,180,140);
    ctx.drawImage(lacePlate(),0,0,540,420,0,0,180,140);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = "#fffcf5";
    ctx.fillRect(0,0,180,140);
    ctx.globalCompositeOperation = "source-over";
  }} />;
  if (m === 2 && !stacked) return <canvas width="144" height="180"
    style={{clipPath: carving().outline}}
    ref={el => el?.getContext("2d").drawImage(metalPreview(color),0,0,144,180)} />;
  if (m === carvedStock) return <canvas width="144" height="180"
    style={{clipPath: carving().outline}}
    ref={el => el?.getContext("2d").drawImage(carvedStill(),0,0,144,180)} />;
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
function App({draft, open}) {
  const current = useRef(draft);
  const [library, showLibrary] = use(false);
  const [thumbnail, setThumbnail] = use(draft.cover);
  const [creating, setCreating] = use(false);
  const [started, setStarted] = use(!draft.starter);
  function keepCard() {
    current.current.starter = false;
    setStarted(true);
    if (cover.current) {
      current.current.cover = cover.current.toDataURL("image/webp", .8);
      setThumbnail(current.current.cover);
    }
  }
  async function makeCard() {
    setCreating(true);
    try {
      keepCard();
      await saveDraft(current.current);
      const next = newDraft(initial);
      await saveDraft(next, true);
      open(next);
    } catch {
      setCreating(false);
      M("Couldn’t save this card. Copy the link before leaving.");
    }
  }
  const [title, setTitle] = use(draft.name);
  const cover = useRef(null);
  const lastFront = useRef(null);
  const thumbnailTimer = useRef();
  useEffect(() => () => clearTimeout(thumbnailTimer.current), []);
  const save = (activate = false) => {
    saveDraft(current.current, activate).then(() => {
      A(true);
      if (activate) {
        try { localStorage.removeItem("imprint"); } catch {}
      }
    }, () => A(false));
  };
  function rememberLink(url,expires) {
    keepCard();
    current.current = {...current.current, url: doc.gift ? undefined : url, expires, edited:false};
    save();
  }
  const mobile = React.useSyncExternalStore(watchScreen, () => narrowScreen.matches);

  let [doc, set] = use(draft.doc),
    [side, page] = use(0),
    [gpu, setGPU] = use(null),
    [sel, select] = use(-1),
    [tool, choose] = use("Select"),
    [panel, show] = use(""),
    [zoom, Z] = use(1),
    [pan, P] = use([0, 0]),
    [tilt, T] = use([0, 0]),
    [sound, S] = use(true),
    [preview, V] = use(recipient),
    [stage, E] = use(recipient ? 1 : 0),
    [giftOrigin, setGiftOrigin] = use(null),
    giftTarget = useRef(null),
    [unlocked, unlock] = use(false),
    [reward, showReward] = use(false),
    [flipped, setFlipped] = use(false),
    [giftSeen, setGiftSeen] = use(false),
    [link, U] = use(""),
    [msg, M] = use(""),
    [saved, A] = use(true),
    [assetsReady, setAssetsReady] = use(false),
    [painted, setPainted] = use(null),
    [guide, G] = use([]);
  const photoInput = useRef(null);
  const [loadingPhoto, setLoadingPhoto] = use(false);
  const [photoError, setPhotoError] = use("");
  const currentPhotoTarget = useRef();
  const replacement = useRef(null);
  function choosePhoto(layer = null) {
    replacement.current = layer;
    photoInput.current?.click();
  }
  function putPrint(photo) {
    if (printIndex < 0) layers([...list, {...base,kind:"Photo",photo,framed:true,depth:2}]);
    else change({pages: pages.map((page, face) => face !== printFace ? page :
      page.map((item, i) => i === printIndex ? {...item, photo, framed:true} : item))});
    reset();
  }
  async function upload(event) {
    const replacing = replacement.current;
    replacement.current = null;
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setLoadingPhoto(true);
    setPhotoError("");
    try {
      const photo = await importPhoto(file);
      const target = currentPhotoTarget.current;
      if (target.side === side && !target.preview && target.material === m &&
          (!replacing || target.obj === replacing)) {
        if (target.material === 4) target.putPrint(photo);
        else if (replacing) target.edit({photo});
        else target.add({
          ...base, kind: "Photo", photo, framed: true, depth: 2,
          ...(side === 1 && target.hasGreeting ? {y: 1000, s: .74} : {}),
        });
      }
      else setPhotoError("The card changed. Please choose the photo again.");
    } catch {
      setPhotoError("Couldn’t read that photo. Try a JPEG, PNG or WebP.");
    } finally {
      setLoadingPhoto(false);
    }
  }
  const shellCanvas = useRef(null);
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
    obj = m===4 && list[sel]?.kind==="Photo" ? null : list[sel],
    target = obj || base;
  // A single Polaroid backs both faces. Preserve distinct photos on two-sided designs.
  const printFace = m === 4 && !list.some(o => o.kind === "Photo") ? 1 - side : side;
  const printIndex = m === 4 ? pages[printFace].findLastIndex(o => o.kind === "Photo") : -1;

  const carved = m === 5 && doc.carved === true;
  const ornateMetal = m === 2 && doc.ornateMetal === true;
  const embroidered = m === 7 && doc.embroidered === true;
  const scalloped = m === 7 && doc.scalloped === true;
  const stockKey = scalloped ? scallopedStock : embroidered ? embroideredStock : carved ? carvedStock : m;
  const metal = m === 2;
  // A pending renderer must never expose the untextured CSS card or 2D canvas.
  // A resolved null renderer is a genuine fallback (including context loss).
  const usesGPU = [2, 4, 5, 7].includes(m);
  const rendererKey = ornateMetal ? "repousse" : stockKey;
  const renderTarget = usesGPU ? (gpu?.stockId === rendererKey ? gpu : null) : m;
  const pearl = renderTarget?.renderer ?? null;
  const canPaint = assetsReady && renderTarget !== null;
  const ready = canPaint && painted === renderTarget;
  useEffect(() => {
    if (!usesGPU) return;
    let dead = false, renderer;
    const fallback = () => { if (!dead) setGPU({ stockId: rendererKey, renderer: null }); };
    import("./pearlGL").then(({createCard}) => {
      if (dead) return;
      renderer = createCard(shellCanvas.current, fallback,m,cv.current,carved || ornateMetal,undefined,scalloped);
      setGPU({ stockId: rendererKey, renderer });
    }).catch(fallback);
    return () => {
      dead = true;
      renderer?.dispose();
      setGPU(null);
    };
  }, [rendererKey]);
  const finish = finishFor(target, m, embroidered, scalloped);
  const sensor = useDeviceTilt(stage > 0 || (!preview && tool !== "Select"));
  useHoverTilt(cv, pearl, turning, ready && !stage && !giftOrigin && !reward &&
    (preview || (tool === "Select" && (!panel || panel === "Material"))));
  const [lightX, lightY] = lighting(0, tilt, sensor.offset);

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
    if (obj && !obj.lock)
      layers(list.map((a, i) => (i === sel ? { ...a, ...p } : a)));
  }
  useEffect(() => {
    if (mobile && tool === "Erase") choose("Select");
  }, [mobile, tool]);
  function reset(t = "Select", p = "") {
    choose(t);
    show(p);
    select(-1);
    G([]);
  }
  function go(i, keepPosition = false) {
    turning.current?.cancel();
    turning.current = null;
    page(i);
    reset();
    if (!keepPosition) {
      Z(1);
      P([0, 0]);
    }
    T([0, 0]);
  }
  function undo(a, b) {
    if (a.length) {
      fx("undo");
      b.push(doc);
      set(a.pop());
      reset();
      U("");
    }
  }
  function remove(i, face = side) {
    const item = pages[face][i];
    if (item && !item.lock) {
      fx("remove");
      change({
        pages: pages.map((page, index) =>
          {
            if (index !== face) return page;
            const rest = page.filter((_, j) => j !== i);
            return face === 1 && (item.kind === "Photo" || isGame(item)) && defaultBack(rest, -270)
              ? shiftBack(rest, 270) : rest;
          },
        ),
      });
      select(-1);
      if (tool === "Select") show("");
    }
  }
  function add(o) {
    fx("select");
    const relocate = side === 1 && hasGreeting && o.kind === "Photo";
    layers([...(relocate ? shiftBack(list, -270) : list), o]);
    select(list.length);
    choose("Select");
    show("Edit");
  }
  const hasGreeting = defaultBack(pages[1]);
  currentPhotoTarget.current = {add,side,preview,putPrint,material:m,obj,edit,hasGreeting};
  const gameSide = side === 0 && list.length &&
    (!pages[1].length || hasGreeting || pages[1].some(o => o.starterGame)) ? 1 : side;
  const starterIndex = pages[gameSide].findIndex(o => o.starterGame);
  function addGame(kind) {
    fx("select");
    if (starterIndex >= 0) {
      change({ pages: pages.map((items, i) => i !== gameSide ? items :
        items.map(o => o.starterGame ? { ...o, kind } : o)) });
      go(gameSide);
      select(starterIndex);
      show("Edit");
      return;
    }
    const game = hasGreeting && gameSide === 1
      ? { ...base, kind, y: 1035, s: embroidered ? .65 : .78 }
      : { ...base, kind, s: embroidered ? .65 : 0.9 };
    change({ pages: pages.map((items, i) => {
      if (i !== gameSide) return items;
      return [...(hasGreeting && i === 1 ? shiftBack(items, -270) : items), game];
    }) });
    go(gameSide);
    select(pages[gameSide].length);
    show("Edit");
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
  const hasMotion = list.some(autoAnimate);
  const automatic = useRef(false);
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
    automatic.current = false;
    replayStart.current = performance.now();
    setPlaying(true);
    restartReplay((id) => id + 1);
  }
  useEffect(() => {
    Promise.allSettled([
      ...pages.flat().filter(o=>o.kind==="Photo").map(o=>preparePhoto(o.photo)),
      ...pages.flat().filter(o => o.font === "Exposure VAR" && o.variant?.expo)
        .map(o => document.fonts.load('100px ' + fontFamily(o.font, o.variant))),
      stagReady,
      plateReady,
      // The sealed envelope appears once, so its images can't arrive late.
      ...(recipient ? [waxStag, lace] : []).map(src => {
        const image = new Image();
        image.src = src;
        return image.decode();
      }),
      document.fonts.load('italic 100px "Exposure VAR"'),
      ...Object.values(fonts).map((f) =>
        document.fonts.load('100px "' + f + '"'),
      ),
    ]).finally(() => {
      clearMasks();
      setAssetsReady(true);
    });
  }, []);
  React.useLayoutEffect(() => {
    if (recipient) return;
    const before = current.current;
    if (before.doc === doc) return save(true);
    current.current = {
      ...before, starter:false, doc, updated: Date.now(), edited: true,
      needsGift: !!doc.gift || (!before.doc.gift && before.needsGift),
      url: doc.gift ? undefined : before.url,
    };
    setStarted(true);
    save();
  }, [doc]);
  useEffect(() => {
    hovered.current = null;
    const autoplay =
      canPaint &&
      preview &&
      !stage &&
      hasMotion &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches;
    automatic.current = autoplay;
    replayStart.current = autoplay ? performance.now() : null;
    setPlaying(autoplay);
  }, [doc, side, preview, stage, canPaint, hasMotion]);
  useEffect(() => {
    if (!canPaint) return;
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
      render(cv.current, doc, side, lightX, progress, lightY, live, pearl, automatic.current);
      if (!recipient && !side && progress === 1 && lastFront.current !== doc) {
        const canvas = cover.current ??= document.createElement("canvas");
        canvas.width = 144;
        canvas.height = 180;
        canvas.getContext("2d").drawImage(pearl ? shellCanvas.current : cv.current, 0, 0, 144, 180);
        lastFront.current = doc;
        clearTimeout(thumbnailTimer.current);
        thumbnailTimer.current = setTimeout(() => {
          setThumbnail(canvas.toDataURL("image/webp", .8));
        }, 120);
      }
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
    function fontsReady() {
      clearMasks();
      motionChange();
    }
    document.fonts.addEventListener("loadingdone", fontsReady);
    reduced.addEventListener("change", motionChange);
    paintCard();
    setPainted(renderTarget);
    return () => {
      cancel();
      document.fonts.removeEventListener("loadingdone", fontsReady);
      reduced.removeEventListener("change", motionChange);
    };
  }, [doc, side, canPaint, lightX, lightY, replayID, preview, stage, renderTarget]);
  function exit() {
    sending.current?.abort();
    sending.current = null;
    U("");
    M("");
    E(0);
    V(false);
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
      if (giftOrigin || e.target.closest?.("dialog")) return;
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
      (o) => !(m===4 && o.kind==="Photo") && !o.lock && hit(o, x, y, reaction.current.get(o),m),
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
    if (!preview && panel === "Play") {
      show("Edit");
      return;
    }
    respond(e, true);
    if (preview) {
      d.flip = !list.some(
        (o) => interactive(o) && hit(o, x, y, reaction.current.get(o)),
      );
      return;
    }
    if (tool === "Draw") {
      show("");
      fx("pen");
      d.last = e.timeStamp;
      record();
      d.before = doc;
      d.sampleTime = e.timeStamp;
      d.drawing = { ...calligraphy, x, y, pts: [[0, 0, r]] };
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
        ...textDefaults(side),
        text: "Your text",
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
      d.panCard = tool === "Select";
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
      if (Math.hypot(dx, dy) < 5) return;
      T([
        Math.max(-85, Math.min(85, d.tilt[0] + dx / 5)),
        Math.max(-65, Math.min(65, d.tilt[1] - dy / 5)),
      ]);
      return;
    }
    if (d.panCard) {
      if (d.flip) return;
      P([d.pan[0] + dx, d.pan[1] + dy]);
      return;
    }
    let [x, y, r] = point(e);
    if (tool === "Erase") {
      remove(pick(x, y));
      return;
    }
    if (d.drawing) {
      const o = d.drawing;
      const pts = o.pts.slice();
      const samples = e.nativeEvent.getCoalescedEvents?.();
      for (const sample of samples?.length ? samples : [e]) {
        const [sx, sy, pressure] = sample === e ? [x,y,r] : point(sample);
        const p = pts.at(-1);
        const dx = sx - d.x - p[0], dy = sy - d.y - p[1];
        const distance = Math.hypot(dx,dy);
        if (distance < 1.5) continue;
        let weight = pressure;
        if (!d.stylus) {
          const speed = distance / Math.max(4,sample.timeStamp - d.sampleTime);
          weight = +(0.74 + 0.52 / (1 + speed)).toFixed(2);
        }
        pts.push([Math.round(sx - d.x), Math.round(sy - d.y), weight]);
        d.sampleTime = sample.timeStamp;
      }
      if (pts.length === o.pts.length) return;
      d.drawing = {...o,pts};
      layers([...d.before.pages[side], d.drawing], false);
      if (e.timeStamp - d.last >= 42.5) {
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
      if (Math.abs(X - W / 2) < 10) {
        X = W / 2;
        g.push("x");
      }
      if (Math.abs(Y - H / 2) < 10) {
        Y = H / 2;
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
    fx("flip");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      go(1 - side, !preview);
      return;
    }
    const el = cv.current.parentElement;
    if (pearl || m === 5) {
      const turn = pearlTurn(el, side ? -1 : 1, () => {
        // Commit the opposite canvas while only the rim is visible.
        flushSync(() => {
          page(1-side);
          reset();
          T([0,0]);
        });
      }, () => { turning.current = null; }, pearl);
      turning.current = turn;
      return;
    }
    // Keep a nonzero projected width so the compositor keeps scheduling frames.
    const edge = side ? 89.8 : -89.8;
    const turn = (from, to, easing) =>
      el.animate(
        [{ rotate: "y " + from + "deg" }, { rotate: "y " + to + "deg" }],
        { duration: metal ? metalTurnMs / 2 : 220, easing, fill: "forwards" },
      );
    const out = turn(0, edge, "ease-in");
    turning.current = out;
    try {
      await out.finished;
      if (turning.current !== out) return;
      go(1 - side, !preview);
      const incoming = turn(-edge, 0, "ease-out");
      turning.current = incoming;
      await incoming.finished;
      incoming.cancel();
      if (turning.current === incoming) turning.current = null;
    } catch (error) {
      if (error.name !== "AbortError") throw error;
    }
  }
  const destination = giftURL(doc.gift);
  const hasGame = pages.some(page => page.some(isGame));
  const gated = recipient && destination && doc.giftWin === true && hasGame;
  const locked = gated && !unlocked;
  useEffect(() => {
    if (!unlocked) return;
    const timer = setTimeout(() => showReward(true), 1200);
    return () => clearTimeout(timer);
  }, [unlocked]);
  useEffect(() => { if (recipient && !stage && side) setFlipped(true); }, [stage, side]);
  useEffect(() => { if (reward) setGiftSeen(true); }, [reward]);
  const hint = openingHint({
    // There is nothing to turn over for when the back is blank.
    flipped: flipped || !pages[1].length,
    gift: destination, locked, won: unlocked, giftSeen,
    gameHere: list.some(isGame),
  });
  function openGift(element, angle) {
    const {x,y,width,height} = element.getBoundingClientRect();
    setGiftOrigin({x,y,width,height,angle});
    fx("expand");
  }
  function finishGift(url, requireWin) {
    if (url !== undefined) change({gift: url || undefined, giftWin: url ? requireWin : undefined});
    setGiftOrigin(null);
    reset();
    fx("collapse");
  }
  const sending = useRef(null);
  const snapshot = useRef(null);
  function cardPayload() {
    const payload = { ...doc, initials: undefined, gift: destination?.href,
      giftWin: destination && hasGame && doc.giftWin !== false ? true : undefined };
    // Never promise a locked gift when the sender hasn't attached one.
    if (!payload.giftWin) {
      payload.pages = pages.map(items => items.filter(o => !o.starterPrompt || o.text !== starterPrompt));
    }
    return payload;
  }
  const storePhotoCard = useShortLinks && pages.some(face => face.some(item => item.kind === "Photo"));
  async function linkForCard(signal) {
    if (!storePhotoCard) return {url:location.origin+"/open"+cardHash(cardPayload())};
    const last = current.current;
    if (!last.edited && last.url?.startsWith(location.origin+"/c/") && last.expires>Date.now()) return last;
    if (snapshot.current?.doc !== doc || snapshot.current.expires <= Date.now()) {
      snapshot.current = {doc, ...await seal(cardPayload())};
    }
    const next = snapshot.current;
    if (!next.url) Object.assign(next, await publish(next,signal));
    return next;
  }
  function deliveryStatus() {
    if (msg === "Copied") return "Link copied";
    if (msg === "Preparing…") return msg;
    if (msg === "Retry") return "Couldn’t save the card. Check your connection and retry.";
    if (msg === "Too large") return "This card is too large. Go back and remove a photo.";
    if (storePhotoCard && msg !== "Select and copy")
      return "Cards saved for a year";
    return <>
      Save this link so you don't lose it
      {storePhotoCard && " · Expires " + new Date(current.current.expires).toLocaleDateString(undefined, {dateStyle: "medium"})}
    </>;
  }
  async function copyLink() {
    if (sending.current) return;
    const controller = new AbortController();
    sending.current = controller;
    const timer = setTimeout(()=>controller.abort(),20000);
    M("Preparing…");
    const prepared = linkForCard(controller.signal).then(result=>{
      if (controller.signal.aborted || current.current.doc!==doc) throw Error("Cancelled");
      return result;
    });
    try {
      // Safari requires clipboard access during the original click.
      let copied;
      if (window.ClipboardItem && navigator.clipboard?.write) {
        const text = prepared.then(({url})=>new Blob([url],{type:"text/plain"}));
        text.catch(()=>{});
        try {
          copied = navigator.clipboard.write([new ClipboardItem({"text/plain":text})]).then(()=>true,()=>false);
        } catch {}
      }
      const {url,expires} = await prepared;
      clearTimeout(timer);
      rememberLink(url,expires);
      U(url);
      let ok=await copied;
      if (!ok && !controller.signal.aborted) {
        try {await navigator.clipboard.writeText(url);ok=true;} catch {}
      }
      if (sending.current===controller) {
        M(ok?"Copied":"Select and copy");
        if(ok)fx("copy");
      }
    } catch(error) {
      if (sending.current===controller) M(error instanceof RangeError ? "Too large" : "Retry");
    } finally {
      clearTimeout(timer);
      if (sending.current===controller) sending.current=null;
    }
  }
  const mailing = preview && !recipient;
  const shareOrigin = useRef(null);
  // Mobile keyboards can shrink the visual viewport without changing dvh.
  useEffect(() => {
    const view = window.visualViewport;
    if (!mailing || !view) return;
    const scene = cv.current.closest("section");
    function fit() {
      if (view.scale !== 1) return;
      scene.style.setProperty("--view-height", view.height + "px");
      scene.style.setProperty("--view-top", view.offsetTop + "px");
    }
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
      scene.style.removeProperty("--view-height");
      scene.style.removeProperty("--view-top");
    };
  }, [mailing]);
  // Commit the open pose before enabling transitions for drag and sealing.
  React.useLayoutEffect(() => {
    if (!mailing) return;
    const holder = cv.current.closest(".holder");
    holder.classList.add("share-entry");
    holder.getBoundingClientRect();
    holder.classList.remove("share-entry");
    const from = shareOrigin.current;
    shareOrigin.current = null;
    if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const card = cv.current.parentElement;
    const to = card.getBoundingClientRect();
    const dx = from.card.x + from.card.width/2 - to.x - to.width/2;
    const dy = from.card.y + from.card.height/2 - to.y - to.height/2;
    const timing = {duration: 570, easing: "cubic-bezier(.32,0,.18,1)"};
    // Keep the card in front until the envelope has cleared its lower edge.
    const moves = [card.animate([
      { transform: `translate(${dx}px,${dy}px) scale(${from.card.width/to.width})`, zIndex: 4 },
      { transform: "translate(0,0) scale(1)", zIndex: 4 },
    ], timing)];
    const insert = holder.querySelector(".sending-gift");
    if (insert && from.gift) {
      const target = insert.firstElementChild.getBoundingClientRect();
      const x = from.gift.x - target.x + (from.gift.width - target.width) / 2;
      const y = from.gift.y - target.y + (from.gift.height - target.height) / 2;
      // Scale from the gift's own center, including the editor's pan and zoom.
      moves.push(insert.animate([
        { transform: `translate(${x}px,${y}px) scale(${from.gift.width / target.width})`, zIndex: 3 },
        { transform: "translate(0,0) scale(1)", zIndex: 3 },
      ], { ...timing, duration: timing.duration - 55, delay: 55, fill: "backwards" }));
    }
    const center = holder.getBoundingClientRect();
    const offsetX = from.x - center.x - center.width/2;
    const offsetY = from.y - center.y - center.height/2;
    for (const sheet of holder.querySelectorAll(".stationery")) {
      moves.push(sheet.animate([
        {transform: `translate(${offsetX}px,${offsetY}px) rotate(${from.angle}rad) scale(${from.width/sheet.offsetWidth})`},
        {transform: "translate(0,60.465%) rotate(0rad) scale(1)"},
      ], timing));
    }
    moves.push(holder.querySelector(".lining .pocket-flap").animate([
      {transform: "rotateX(0deg)"}, {transform: "rotateX(180deg)"},
    ], {...timing, delay: 65, fill: "backwards"}));
    const finish = () => moves.forEach(move => move.cancel());
    holder.addEventListener("pointerdown", finish, {once:true,capture:true});
    return () => {
      holder.removeEventListener("pointerdown", finish, true);
      finish();
    };
  }, [mailing]);
  const packing = stage >= 4;
  // 0 interactive, 1 sealed, 2 presenting, 3 opening, 4 closing, 7 stamping, 5 delivery.
  const sealed = stage === 7 || stage === 5;
  // Later layers sit above earlier layers. Prefer the front of the card.
  const motif = pages.find(page => page.some(o => decorKinds.includes(o.kind)))
    ?.findLast(o => decorKinds.includes(o.kind))?.kind ?? "Stag";
  const impression = React.useMemo(
    () => ready && motif !== "Stag" && (stage === 1 || sealed)
      ? waxImpression(motif) : null,
    [motif, ready, stage === 1 || sealed],
  );
  const revealRect = useRef(null);
  const replayOpening = useRef(false);
  function replayLetter() {
    go(0);
    replayOpening.current = true;
    E(1);
  }
  useEffect(() => {
    if (stage !== 1 || !ready || !replayOpening.current) return;
    const timer = setTimeout(openLetter, 700);
    return () => clearTimeout(timer);
  }, [stage, ready]);
  function openLetter() {
    replayOpening.current = false;
    E(matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 3);
    fx("stamp");
  }
  // Continue from the last held pose into the full-size recipient view.
  React.useLayoutEffect(() => {
    if (!revealRect.current || stage) return;
    const from = revealRect.current;
    revealRect.current = null;
    const card = cv.current.parentElement;
    const to = card.getBoundingClientRect();
    const dy = from.top + from.height / 2 - to.top - to.height / 2;
    const scale = from.width / to.width;
    const beats = [0, .12, .38, .69, .89, 1];
    const pocket = card.parentElement.querySelector(".pocket");
    const pocketY = dy + from.height * .96;
    pocket.animate(beats.map(t => ({
      transform: `translateY(${pocketY * (1-t)}px) rotate(${2.5*t}deg) scale(${scale + (1-scale)*t})`,
      easing: "step-end",
    })), 480);
    pocket.querySelector(".pocket-flap").animate(
      [{transform: "rotateX(180deg)"}, {transform: "rotateX(0deg)"}],
      {duration: 390, easing: "steps(4)"}
    );
    const settle = beats.map(t => ({
      transform: `translateY(${dy * (1-t)}px) scale(${scale + (1-scale)*t})`,
      easing: "step-end",
    }));
    card.animate(settle, 480);
    card.parentElement.querySelector(".gift-carrier")?.animate(settle, 480);
  }, [stage]);
  function beginShare() {
    const card = cv.current.parentElement;
    const envelope = card.parentElement.querySelector(".pocket");
    const box = envelope.getBoundingClientRect();
    const matrix = new DOMMatrix(getComputedStyle(envelope).transform);
    shareOrigin.current = {
      card: card.getBoundingClientRect(),
      gift: destination && giftTarget.current?.getBoundingClientRect(),
      x: box.x + box.width/2, y: box.y + box.height/2,
      angle: Math.atan2(matrix.b, matrix.a),
      width: envelope.offsetWidth * Math.hypot(matrix.a,matrix.b),
    };
    go(0);
    M("");
    U("");
    E(matchMedia("(prefers-reduced-motion: reduce)").matches ? 5 : 2);
    V(true);
    fx("paper");
  }
  const envelopePaper = React.useMemo(
    () => "url(" + envelopeStock(doc.env).toDataURL() + ")",
    [doc.env],
  );
  useEffect(() => {
    if (stage !== 2) return;
    // Finish the 635ms opening motion and hold the card above the pocket.
    const insert = setTimeout(() => {
      E(4);
      fx("paper");
    }, 880);
    return () => clearTimeout(insert);
  }, [stage]);
  useEffect(() => {
    if (stage !== 4 && stage !== 7) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stamp = stage === 7;
    const sound = setTimeout(
      () => fx(stamp ? "stamp" : "paper"),
      reduced ? 0 : stamp ? 620 : 500,
    );
    const done = setTimeout(
      () => {
        E(stamp ? 5 : 7);
      },
      reduced ? 0 : stamp ? 1360 : 1240,
    );
    return () => {
      clearTimeout(done);
      clearTimeout(sound);
    };
  }, [stage]);
  const wax = (
    <span
      className="seal"
      role="img"
      aria-label={motif + " wax seal"}
    >
      <span
        className="wax-face"
        style={{ "--wax": doc.wax === red ? "transparent" : doc.wax }}
      >
        {impression && (
          <span className="wax-die" style={{ "--seal-color": doc.wax }}>
            <span style={{ "--impression": "url(" + impression + ")" }} />
          </span>
        )}
      </span>
    </span>
  );
  const range = (label, value, min, max, fn, step = 1) => (
    <Slider {...{label, value, min, max, step}} onChange={fn}
      unit={label === "Angle" ? "°" : label === "Smooth" ? "%" : ""} />
  );
  const options = (label, value, values, fn) => {
    const dropdown = <Dropdown label={label} value={value}
      options={Object.fromEntries(values.map((x) => [x, x]))} onChange={fn} />;
    return <div className="option-row"><span title={label}>{label}</span>{dropdown}</div>;
  };
  const btn = (title, icon, fn, active, disabled) => (
    <Icon key={title} {...{ title, icon, active, disabled }} onClick={fn} />
  );
  function material(index) {
    if (stockKey === index && !(metal && !ornateMetal)) return;
    const ornate = index === carvedStock;
    if (ornate) index = 5;
    const lace = index === embroideredStock;
    const scalloped = index === scallopedStock;
    if (lace || scalloped) index = 7;
    fx("material");
    const color = palette[index];
    const [r, g, b] = color
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16));
    const ink = r * 0.2126 + g * 0.7152 + b * 0.0722 < 128 ? "#faedcd" : red;
    change({
      m: index, ornateMetal: index === 2 || undefined, carved: ornate || undefined, embroidered: lace || undefined,
      scalloped: scalloped || undefined,

      pages: pages.map((page) =>
        page.map((o) => {
          if (isGame(o)) {
            if (lace && o.s > .65) return { ...o, fullScale: o.s, s: .65 };
            if (!lace && o.fullScale) {
              const { fullScale, ...game } = o;
              return o.s === .65 ? { ...game, s: fullScale } : game;
            }
          }
          return o.autoInk && ink !== o.color ? { ...o, color: ink } : o;
        }),
      ),
    });
  }
  const finishDetails = m === 4 || finish === "Ink" ? null
      : range("Depth", target.depth, 1, 10, (depth) => edit({ depth }));
  const editingText = !preview && panel === "Edit" && obj?.text != null;
  function motionControl(layer, label, apply) {
    const choices = ["Auto", "Fade"];
    if (layer.animation === "Mixed") choices.unshift("Mixed");
    if (layer.text != null) choices.push("Write on");
    if (finishFor(layer, m, embroidered, scalloped) === "Emboss") choices.push("Press");
    return options(
      label,
      choices.includes(layer.animation) ? layer.animation : "Auto",
      choices,
      (value) => {
        if (value !== "Mixed") apply(value);
      },
    );
  }
  return (
    <main className="ql-grain">
      {!preview && (
        <header>
          <div className="row library-entry">
            <span className="watermark ql-deboss">Christmas Card</span>
            {title !== "Untitled card" && <span className="draft-title">{title}</span>}
          </div>
          <div className="row">
            {mobile && <>
              {btn("Undo", I.Undo2, () => undo(history, future), false, !history.length)}
              {btn("Redo", I.Redo2, () => undo(future, history), false, !future.length)}
            </>}
            {btn("Sound", sound ? I.Volume2 : I.VolumeX, () => {
              S(!sound);
              if (!sound) play("enabled");
            })}
            {mobile ? (
              <IconButton variant="secondary" label="Send" disabled={!ready} onClick={beginShare}>
                <I.Send aria-hidden="true" />
              </IconButton>
            ) : (
              <Button variant="secondary" aria-label="Send" disabled={!ready} onClick={beginShare}>Send</Button>
            )}
          </div>
        </header>
      )}
      {!preview && started && !library && !(mobile && panel === "Material") && <CardStack current={current} thumbnail={thumbnail}
        manage={()=>{keepCard();showLibrary(true);}} open={open} create={makeCard} />}
      {library && <MyCards current={current} template={initial}
        open={open} close={()=>showLibrary(false)}
        rename={name=>{current.current.name=name; setTitle(name);}}/>}
      <section
        onAnimationEnd={event => {
          if (stage !== 3 || event.animationName !== "lift-letter") return;
          if (recipient) revealRect.current = event.target.getBoundingClientRect();
          E(0);
          fx("paper");
        }}
        className={stage === 3 ? "preview mailing unwrapping" : mailing ? "preview mailing" : preview ? "preview" : ""}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) reset();
        }}
      >
        <div
          className={
            "holder" + (packing ? " packing" : "") + (sealed ? " stamped" : "")
          }
        >
          {mailing && stage === 5 && (
            <div className="delivery">
              <div className="row">
                <IconButton variant="secondary" label="Copy link" title="Copy link"
                  disabled={msg === "Preparing…"} aria-busy={msg === "Preparing…"} onClick={copyLink}>
                  <IconSwap active={msg === "Copied"}
                    from={<AnimatedIcon name="send" />} to={<AnimatedIcon name="check" />} />
                </IconButton>
                <IconButton variant="secondary" label="Make new card" title="Make new card"
                  disabled={creating || msg==="Preparing…"} onClick={makeCard}>
                  <AnimatedIcon name="add-card" />
                </IconButton>
              </div>
              <small role="status">{deliveryStatus()}</small>
              {msg.startsWith("Couldn’t") && <small role="alert">{msg}</small>}
              {msg === "Select and copy" && (
                <Input readOnly autoFocus aria-label="Card link"
                  value={link} onFocus={e => e.target.select()} />
              )}
            </div>
          )}
          <div className="serving-paper" aria-hidden="true" />
          {(mailing || stage === 3) && (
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
                {sealed && wax}
                {stage !== 5 && <Stamp pressing={stage === 7} />}
                <div className="mail-name">
                  {doc.to}
                  <br />
                  {doc.address}
                </div>
                {doc.from && <small>From {doc.from}</small>}
              </>
            )}
          </div>
          {mailing && destination && (stage === 2 || stage === 4) && (
            <div className="gift-carrier sending-gift" aria-hidden="true">
              <div className="gift-peek" />
            </div>
          )}
          {recipient && destination && (stage === 3 || !stage) && (
            <div className="gift-carrier">
              <Pressable ref={giftTarget} className="gift-peek recipient-gift"
                aria-label="Reveal gift card" disabled={locked || !!stage}
                onClick={() => showReward(true)}
                style={{ visibility: reward ? "hidden" : undefined }} />
            </div>
          )}
          {!preview && (
            <Pressable ref={giftTarget} className="gift-peek" aria-label="Gift card options"
              hidden={!destination && !giftOrigin} data-flying={giftOrigin ? "" : undefined}
              style={{visibility: giftOrigin ? "hidden" : undefined, translate: `${pan[0]}px ${pan[1]}px`, scale: String(zoom)}}
              onClick={()=>{fx("expand");reset("Select","Gift card")}} />
          )}
          <div
            className={
              "card " + (pearl ? "pearl-gl " : "") +
              doc.format +
              (ornateMetal ? " metal repousse" : metal ? " metal" : m === 5 ? " pearl" : m === 4 ? " vellum" : m === 7 ? " cardstock" : "") +
              (ready ? " ready" : "")
            }
            style={{
              "--paper": palette[m],
              "--edge-x": (0.12 - .48 * lightX) + "%",
              "--edge-y": (1.05 + .32 * lightY) + "%",
              "--pearl-outline": carved || ornateMetal ? carving().outline : m === 5 ? pearlOutline : undefined,
              translate: preview ? undefined : `${pan[0]}px ${pan[1]}px`,
              scale: preview ? undefined : String(zoom),
              transform:
                `rotateX(calc(${tilt[1]}deg + var(--hover-pitch, 0deg))) rotateY(calc(${tilt[0]}deg + var(--hover-yaw, 0deg)))`,
            }}
          >
            <canvas
              width={W}
              height={H}
              ref={cv}
              style={{
                cursor: preview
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
                  ? undefined
                  : preview
                    ? "Click to flip · Hover to tilt"
                    : undefined
              }
              onPointerUp={up}
              onPointerCancel={up}
            />
            {printIndex >= 0 && (
              <Pressable
                className="instant-print"
                aria-label={preview ? "Polaroid photo" : "Replace photo"}
                disabled={preview || loadingPhoto}
                onClick={() => choosePhoto()}
                onKeyDown={e => {
                  if (e.key==="Delete" || e.key==="Backspace") {
                    e.preventDefault();
                    e.stopPropagation();
                    remove(printIndex, printFace);
                  }
                }}
              >
                <span><img draggable={false} alt="" src={pages[printFace][printIndex].photo} /></span>
              </Pressable>
            )}
            <canvas key={rendererKey} ref={shellCanvas} width={900} height={1125}
                  className="pearl-surface" aria-hidden="true" />
                {(m===5 || ornateMetal) && <>
                <span aria-hidden="true" className="shell-shadow" />
                <span aria-hidden="true" className="shell-edge" />
              </>}
            {list.map(
              (layer, i) =>
                ready && isGame(layer) && (
                  <CardGame
                    fx={fx}
                    pearl={pearl}
                    key={layer.kind + side + "-" + i + "-" + preview + "-" + (panel === "Play")}
                    layer={(carved || ornateMetal) && layer.starterGame ? { ...layer, s: layer.s * .82 } : layer}
                    material={m} texturedInk={usesTexturedInk(doc)}
                    color={palette[m]}
                    light={lightX}
                    rise={lightY}
                    onWin={locked ? () => unlock(true) : undefined}
                    testing={!preview && panel === "Play" && sel === i}
                    enabled={ready && !stage && (preview || (panel === "Play" && sel === i))}
                  />
                ),
            )}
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
                    {range("Letter spacing", obj.spacing ?? 0, -10, 35,
                      (spacing) => edit({ spacing }), 0.5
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
                    {m === 7 && !embroidered && options(
                      "Finish", finish === "Ink" ? "Black ink" : "Embossed",
                      ["Embossed", "Black ink"],
                      value => edit({
                        cardstockInk: value === "Black ink",
                        ...(value === "Black ink" && obj.animation === "Press" ? {animation: "Auto"} : {}),
                      }),
                    )}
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
              <Selection material={m}
                o={obj}
                {...{ down, move, up, ready }}
                close={() => reset()}
                duplicate={isGame(obj) ? undefined : () => add({ ...obj, x: obj.x + 45, y: obj.y + 45 })}
                remove={() => remove(sel)}
              >
                {obj.kind === "Photo" && (
                  <IconButton label="Replace photo" disabled={loadingPhoto} onClick={() => choosePhoto(obj)}>
                    <I.ImagePlus />
                  </IconButton>
                )}
                {isGame(obj) ? (
                  <IconButton label="Play game" onClick={() => show("Play")}><I.Play /></IconButton>
                ) : !obj.pts && !(obj.kind==="Photo" && m===7) && finishDetails}
              </Selection>
            )}
            {guide.map((g) => (
              <div key={g} className={g} />
            ))}
          </div>
          {recipient && !stage && <Keepsake waiting={hint !== null || reward} onReplay={replayLetter} doc={doc} motif={motif} ready={ready}/>}
          {recipient && !stage && (
            <div className="opening-hint" role="status">
              {/* A new key replays the fade each time the words change. */}
              {!reward && hint && (hint.startsWith("Flip")
                ? <Pressable key={hint} onClick={flipCard}>{hint}</Pressable>
                : <span key={hint}>{hint}</span>)}
            </div>
          )}
        </div>
      </section>
      {!preview && (
        <>
          <input hidden type="file" ref={photoInput} accept="image/*" onChange={upload} aria-label="Choose photo" />
          {photoError && <div role="alert" className="photo-error">{photoError}
            <IconButton label="Dismiss" onClick={()=>setPhotoError("")}><I.X /></IconButton>
          </div>}
          {giftOrigin && <GiftEditor hasGame={hasGame} requireWin={doc.giftWin !== false} origin={giftOrigin} target={giftTarget} value={destination?.href || ""}
            validate={giftURL} close={finishGift} />}
          <ToolDock
            page={panel && panel !== "Edit" && panel !== "Play" ? panel : ""}
            back={() => { fx("collapse"); reset(); }}
            primary={
              <>
                {["Select", "Draw", "Erase", "Text", "Decorate", "Upload photo", "Games"]
                  .filter(t => !mobile || t !== "Erase")
                  .map(
                  (t) =>
                    btn(
                      t,
                      <ToolIcon name={t} />,
                      () => {
                        if(t==="Upload photo"){
                          if (printIndex >= 0) {
                            fx("expand");
                            reset("Select", "Upload photo");
                          } else choosePhoto();
                          return;
                        }
                        const opens = ["Decorate", "Games"].includes(t);
                        fx(opens ? "expand" : "tap");
                        reset(
                          ["Draw", "Erase", "Text"].includes(t) ? t : "Select",
                          opens ? t : "",
                        );
                      },
                      (t==="Upload photo" && (loadingPhoto || obj?.kind==="Photo")) || panel === t ||
                        (tool === t && obj?.kind!=="Photo" && (!panel || panel === "Edit")),
                      t==="Upload photo" && loadingPhoto,
                    ),
                )}
                {btn("Gift card", <ToolIcon name="Gift card" />, e => {
                  if(destination) {fx("expand");reset("Select","Gift card");}
                  else openGift(e.currentTarget.querySelector("img"), mobile ? 0 : 90);
                }, !!giftOrigin)}
                <div className="material-picker">
                  <Pressable
                    className="material-trigger"
                    title="Material"
                    onClick={() => { fx("expand"); reset("Select", "Material"); }}
                    aria-label={"Material: " + stockName(stockKey)}
                  >
                    <span className="stock-fan" aria-hidden="true">
                      {[...stockOrder.filter((j) => j !== stockKey && j !== carvedStock).slice(-3), stockKey].map((j) => (
                        <span key={j} data-stock={stockName(j)}>
                          <Sample m={j} stacked={j !== stockKey || !ornateMetal} color={palette[j === scallopedStock ? 7 : j]} />
                        </span>
                      ))}
                    </span>
                  </Pressable>
                </div>
              </>
            }
          >
            {panel === "Upload photo" && (
              <MenuList className="gift-actions" aria-label="Photo actions">
                <MenuItem icon={<I.Camera />} onSelect={() => {
                  reset();
                  choosePhoto();
                }}>Replace photo</MenuItem>
                <MenuItem icon={<I.Trash2 />} onSelect={() => {
                  remove(printIndex, printFace);
                  reset();
                }}>Remove photo</MenuItem>
              </MenuList>
            )}
            {panel === "Gift card" && (
              <>
              {hasGame && <Checkbox label="Win to unlock" checked={doc.giftWin !== false}
                onChange={giftWin => change({giftWin})} />}
              <MenuList className="gift-actions" aria-label="Gift card actions">
                <MenuItem icon={<I.Link2 />} onSelect={() => openGift(giftTarget.current, 8)}>Edit link</MenuItem>
                <MenuItem icon={<I.Trash2 />} onSelect={() => finishGift("")}>Remove gift card</MenuItem>
              </MenuList>
              </>
            )}
            {panel === "Material" && (
              <MenuList className="material-picker" aria-label="Material">
                {stockOrder.map((j) => (
                  <MenuItem
                    key={j}
                    role="menuitemradio"
                    aria-label={stockName(j)}
                    aria-checked={stockKey === j}
                    icon={<Sample m={j} color={palette[j === scallopedStock ? 7 : j]} />}
                    onSelect={() => {
                      material(j);
                      reset();
                    }}
                  >
                    {stockName(j).replace(" cardstock", "")}
                  </MenuItem>
                ))}
                {sensor.supported && (
                  <MenuItem
                    role="menuitemcheckbox"
                    aria-checked={sensor.enabled}
                    checked={sensor.enabled}
                    disabled={sensor.pending}
                    icon={<I.Smartphone />}
                    onSelect={() => {
                      sensor.toggle();
                      reset();
                    }}
                  >
                    Device tilt
                  </MenuItem>
                )}
              </MenuList>
            )}
            {panel === "Games" && (
              <div className="grid game-picker">
                {games.map((kind) => (
                  <Button
                    variant="ghost"
                    key={kind}
                    onClick={() => addGame(kind)}
                    disabled={starterIndex < 0 && pages[gameSide].some(isGame)}
                  >
                    <GameSample texturedInk={usesTexturedInk(doc)} kind={kind} material={m} color={palette[m]} />
                    {kind}
                    {gameSide !== side ? " · back" : ""}
                  </Button>
                ))}
              </div>
            )}
            {panel === "Decorate" && (
              <DecorGrid texturedInk={usesTexturedInk(doc)} m={m} palette={palette} ready={ready}>
                {decorKinds.map((kind) => (
                  <Button
                    key={kind}
                    variant="ghost"
                    onClick={() => add(decoration(kind))}
                  >
                    <canvas width="240" height="160" aria-hidden="true" />
                    {kind}
                  </Button>
                ))}
              </DecorGrid>
            )}
          </ToolDock>
          {(!saved || sensor.message || (current.current.needsGift && !doc.gift)) && (
            <small role="status" className="editor-warning">
              {!saved ? "Draft not saved. Copy the link before leaving." : sensor.message || "Reattach your gift link before sharing."}
            </small>
          )}
        </>
      )}
      {mailing && (
        <>
          <div className="exitMail">
            <Button variant="ghost" onClick={exit}>Back</Button>
          </div>
        </>
      )}
      {recipient && !stage && destination && !locked && reward && (
        <GiftReward url={destination} source={giftTarget} close={() => showReward(false)} />
      )}
      {stage === 1 && (
        <>
          <div className="envelope ql-grain" data-loading={!ready || undefined}>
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
              disabled={!ready}
              aria-label="Open card"
              onClick={openLetter}
            >
              <div className="pocket-front" />
              <div className="pocket-flap" />
              {wax}
              <div className="address">
                {doc.to}
                <br />
                {doc.address}
              </div>
              <small>{doc.from && "From " + doc.from}</small>
            </button>
            <span className="open-hint" aria-hidden="true" onClick={ready ? openLetter : undefined}>Click to open</span>
          </div>
        </>
      )}
    </main>
  );
}
function Studio() {
  const [draft, open] = use(null);
  useEffect(() => {
    resumeDraft(start).then(card => {
      if (!card.url && !card.edited && [previousGreeting, centeredStarter, metalStarter].some(
        template => JSON.stringify(card.doc) === JSON.stringify(template)
      )) card.doc = initial;
      if (card.starter !== false && !card.url && !card.edited &&
          card.name === "Untitled card" && JSON.stringify(card.doc) === JSON.stringify(carvedStarter)) {
        card.doc = initial;
        delete card.cover;
      }
      card.starter ??= !card.url && !card.edited && card.name === "Untitled card" &&
        JSON.stringify(card.doc) === JSON.stringify(initial);
      open(card);
    }, () => open(newDraft(start)));
  }, []);
  return draft && <App key={draft.id} draft={draft} open={open}/>;
}
// A fragment-only navigation can replace a key without changing the pathname.
if (recipient) window.addEventListener("hashchange", () => location.reload());
function SharedCard() {
  const [result, show] = use(null);
  useEffect(()=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),20000);
    loadShort(location,controller.signal).then(show,()=>show(false)).finally(()=>clearTimeout(timer));
    return ()=>{controller.abort();clearTimeout(timer);};
  },[]);
  if (result) return <App draft={result}/>;
  return <main className="ql-grain link-status">
    {result===null ? <div role="status" aria-label="Opening your card" /> :
      <div role="alert">This card couldn’t be opened. Check the complete link. Shared cards expire after one year.
        <Button onClick={()=>location.reload()}>Retry</Button>
      </div>}
  </main>;
}
createRoot(document.getElementById("root")).render(
  short ? <SharedCard/> : invalidLink ? <p role="alert">This card couldn’t be opened. Check the full link or ask the sender to share it again.</p> : recipient ? <App draft={{doc:start}}/> : <Studio/>
);
