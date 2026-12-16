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
      </defs>
    </svg>
  );
}
const brass = "url(#tool-brass)",
  ivory = "url(#tool-ivory)",
  graphite = "url(#tool-graphite)";
const photos = {
  Select: cursor,
  Draw: pen,
  Erase: eraser,
  Text: typewriter,
  Decorate: stamp,
  Games: handheld,
};
const tools = {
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
