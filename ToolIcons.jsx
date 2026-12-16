import cursor from "./tools/cursor.png";
import typewriter from "./tools/typewriter.png";
import pen from "./tools/pen.png";
import stamp from "./tools/stamp.png";
import eraser from "./tools/eraser.png";
import handheld from "./tools/console.png";
import React from "react";

// Shared materials keep the light source consistent across the small tools.
const finishes = {
  brass: [
    "#714319",
    "#d49c47",
    "#fff3be",
    "#e3b765",
    "#995722",
    "#f5d790",
    "#815027",
  ],
  steel: [
    "#626363",
    "#fcfaf5",
    "#aaa9a4",
    "#e1dfdb",
    "#858481",
    "#494847",
    "#cccac5",
  ],
  slate: ["#4c6173", "#9cb1bd", "#597486", "#203344"],
  ivory: ["#fffef9", "#fff9e9", "#e8d9bf", "#b5a387"],
  graphite: ["#74787d", "#36383b", "#151618", "#25262a"],
};
export function ToolMaterials() {
  return (
    <svg
      width="0"
      height="0"
      style={{ position: "absolute" }}
      aria-hidden="true"
    >
      <defs>
        {Object.entries(finishes).map(([name, colors]) => (
          <linearGradient
            key={name}
            id={"tool-" + name}
            x2="100%"
            y2={colors.length > 4 ? "0%" : "85%"}
          >
            {colors.map((color, i) => (
              <stop
                key={i}
                offset={i / (colors.length - 1)}
                stopColor={color}
              />
            ))}
          </linearGradient>
        ))}
        <radialGradient id="tool-key" cx=".4" cy=".32" r=".69">
          <stop stopColor="#fffdf6" />
          <stop offset=".83" stopColor="#efe9dc" />
          <stop offset="1" stopColor="#b4a996" />
        </radialGradient>
      </defs>
    </svg>
  );
}
const brass = "url(#tool-brass)",
  steel = "url(#tool-steel)",
  ivory = "url(#tool-ivory)",
  graphite = "url(#tool-graphite)";
const glove =
  "M22 56C21 49 11 43 6 32C4 27 9 24 13 28L18 33L14 14C13 8 20 6 22 12L26 26L24 7C24 1 32 1 33 7L35 24L36 9C37 4 44 5 44 11L43 26L47 16C49 11 55 14 54 19L51 34Q51 44 45 51L45 56Z";
const photos = {
  Select: cursor,
  Draw: pen,
  Erase: eraser,
  Text: typewriter,
  Decorate: stamp,
  Games: handheld,
};
const tools = {
  Pan: (
    <g strokeLinejoin="round">
      <path
        d={glove}
        transform="translate(1 2)"
        fill="#988c7b"
        stroke="#665e54"
        strokeWidth="3"
      />
      <path d={glove} fill={ivory} stroke="#81776a" strokeWidth="2" />
      <path
        d="M19 32Q29 33 29 44M26 29L27 38M35 27L35 38M43 28L42 38"
        stroke="#b9ab98"
        strokeWidth="2"
        fill="none"
      />
      <rect
        x="21"
        y="50"
        width="26"
        height="9"
        rx="3"
        fill={ivory}
        stroke="#887b68"
        strokeWidth="2"
      />
      <circle cx="41" cy="54" r="2.5" fill={brass} />
    </g>
  ),
  Animate: (
    <g transform="rotate(-6 32 32)">
      <rect
        x="6"
        y="24"
        width="52"
        height="33"
        rx="4"
        fill={graphite}
        stroke="#161616"
      />
      <path
        d="M11 40H53M11 49H53M25 40V54M40 40V54"
        stroke="#e8e0d3"
        strokeWidth="1.6"
      />
      {[0, -17].map((a) => (
        <g
          key={a}
          transform={
            "rotate(" + a + " 6 24) translate(0 " + (a ? -10 : 0) + ")"
          }
        >
          <rect x="6" y="24" width="52" height="10" rx="1" fill="#222225" />
          {[10, 26, 42].map((x) => (
            <path key={x} d={"M" + x + " 34l7 -10h8l-7 10Z"} fill={ivory} />
          ))}
        </g>
      ))}
      <circle cx="10" cy="25" r="5" fill={steel} />
      <circle cx="10" cy="25" r="2" fill="#444" />
    </g>
  ),
  Layers: (
    <>
      {["url(#tool-slate)", brass, ivory].map((f, i) => (
        <g key={i} transform={"translate(0 " + (22 - 11 * i) + ")"}>
          <path d="M3 21L32 6L61 21V24L32 40L3 24Z" fill="#584b3e" />
          <path
            d="M3 21L32 5L61 21L32 37Z"
            fill={f}
            stroke="#8f8372"
            strokeWidth="1.4"
          />
          <path
            d="M7 20L32 7L56 20"
            stroke="#fff9"
            strokeWidth="2"
            fill="none"
          />
        </g>
      ))}
    </>
  ),
  Card: (
    <>
      <rect x="7" y="7" width="50" height="52" rx="7" fill="#585756" />
      <rect
        x="7"
        y="5"
        width="50"
        height="51"
        rx="7"
        fill="url(#tool-ivory)"
        stroke="#89837a"
        strokeWidth="1.5"
      />
      {[20, 33, 46].map((x, i) => (
        <g key={x}>
          <rect
            x={x - 2.5}
            y="12"
            width="5"
            height="38"
            rx="2"
            fill="#33302c"
          />
          <g transform={"translate(" + x + " " + [24, 39, 20][i] + ")"}>
            <rect x="-6" y="-6" width="12" height="15" rx="2" fill="#201e1c" />
            <rect x="-6" y="-8" width="12" height="14" rx="2" fill={graphite} />
            <path d="M-5 -1H5" stroke="#fff" strokeWidth="2" />
          </g>
        </g>
      ))}
    </>
  ),
};
export function ToolIcon({ name }) {
  if (photos[name])
    return (
      <span className="tool-object tool-photo" aria-hidden="true">
        <img src={photos[name]} alt="" draggable={false} />
      </span>
    );
  return (
    <svg className="tool-object" aria-hidden="true" viewBox="0 0 64 64">
      {tools[name]}
    </svg>
  );
}
