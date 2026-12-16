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
  lacquer: [
    "#080909",
    "#27282b",
    "#636568",
    "#242426",
    "#09090a",
    "#19191a",
    "#454546",
  ],
  cherry: [
    "#571612",
    "#b73720",
    "#f07a52",
    "#ac311e",
    "#6e160e",
    "#942517",
    "#4c120d",
  ],
  slate: ["#4c6173", "#9cb1bd", "#597486", "#203344"],
  rubber: ["#ffdfd1", "#f9ac9c", "#d36f63"],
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
  black = "url(#tool-lacquer)",
  ivory = "url(#tool-ivory)",
  graphite = "url(#tool-graphite)";
const glove =
  "M22 56C21 49 11 43 6 32C4 27 9 24 13 28L18 33L14 14C13 8 20 6 22 12L26 26L24 7C24 1 32 1 33 7L35 24L36 9C37 4 44 5 44 11L43 26L47 16C49 11 55 14 54 19L51 34Q51 44 45 51L45 56Z";
const cursor = "M10 5L55 34L36 36L28 54Z";
const tools = {
  Select: (
    <g strokeLinejoin="round">
      <path
        d={cursor}
        transform="translate(0 3)"
        fill="#474747"
        stroke="#454545"
        strokeWidth="4"
      />
      <path d={cursor} fill={graphite} stroke={steel} strokeWidth="4" />
      <path d="M12 8L28 48L30 33L50 33Z" fill="#ffffff14" />
      <path d="M11 6L53 33" stroke="#fff" strokeWidth="1.5" />
    </g>
  ),
  Draw: (
    <g transform="rotate(33 32 32)">
      <path d="M21 58L24 28H40L43 58Q32 62 21 58" fill={black} />
      <path
        d="M23 34Q32 36 41 34M22 55Q32 57 42 55"
        stroke={brass}
        strokeWidth="3"
      />
      <path
        d="M24 30L21 18Q28 11 32 0Q36 11 43 18L40 30Z"
        fill={brass}
        stroke="#825524"
        strokeWidth="1.3"
      />
      <path
        d="M32 2V19M24 20L27 26H37L40 20"
        stroke="#513317"
        strokeWidth="1.4"
        fill="none"
      />
      <circle cx="32" cy="18" r="2.8" fill="#201913" />
      <path d="M24 30Q32 32 40 30" stroke={black} strokeWidth="4" />
    </g>
  ),
  Erase: (
    <g transform="rotate(31 32 32)">
      <rect x="17" y="7" width="32" height="52" rx="5" fill="#a7655b" />
      <rect
        x="16"
        y="4"
        width="30"
        height="51"
        rx="5"
        fill="url(#tool-rubber)"
        stroke="#c78070"
      />
      <path d="M15 23H46L50 26V49L46 47H15Z" fill="#152b3c" />
      <path d="M15 23H46V47H15Z" fill="url(#tool-slate)" />
      <path d="M16 25H45M16 44H45" stroke="#f7eace" strokeWidth="2" />
      <path
        d="M18 20V10Q18 6 23 6H41"
        fill="none"
        stroke="#fff8"
        strokeWidth="2"
      />
    </g>
  ),
  Text: (
    <>
      <circle cx="32" cy="35" r="26" fill={black} />
      <circle cx="32" cy="31" r="26" fill={steel} stroke="#67635d" />
      <circle
        cx="32"
        cy="31"
        r="22"
        fill="url(#tool-key)"
        stroke="#4f473b"
        strokeWidth="2"
      />
      <path
        fill="#28221e"
        d="M19 18H45L46 27H44Q42 21 38 21H35V40Q35 43 41 43V45H23V43Q29 43 29 40V21H25Q21 21 20 27H18Z"
      />
    </>
  ),
  Decorate: (
    <g transform="rotate(12 32 32)">
      <rect
        x="12"
        y="46"
        width="40"
        height="12"
        rx="3"
        fill={brass}
        stroke="#87572b"
      />
      <path
        d="M15 45Q26 40 25 32C25 26 18 23 18 14C18 -1 46 -1 46 14C46 23 39 26 39 32Q38 40 49 45Z"
        fill="url(#tool-cherry)"
        stroke="#762013"
      />
      <ellipse
        cx="27"
        cy="10"
        rx="6"
        ry="3"
        transform="rotate(-28 27 10)"
        fill="#ffdec5"
        opacity=".63"
      />
      <rect x="22" y="31" width="20" height="5" rx="2" fill={brass} />
      <rect
        x="10"
        y="43"
        width="44"
        height="5"
        rx="2"
        fill={brass}
        stroke="#80552a"
      />
      <path d="M14 55H50" stroke="#68421e" strokeWidth="2" />
    </g>
  ),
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
  Games: (
    <g transform="rotate(-10 32 32)">
      <rect x="2" y="16" width="60" height="39" rx="15" fill="#675f55" />
      <rect x="2" y="12" width="60" height="39" rx="15" fill="url(#tool-key)" stroke="#90897e" />
      <circle cx="18" cy="31" r="12" fill="#c8c2b9" stroke="#fffc" />
      <path d="M14 21h8v6h6v8h-6v6h-8v-6H8v-8h6Z" fill={graphite} stroke="#232320" />
      <circle cx="43" cy="35" r="6" fill="url(#tool-cherry)" stroke="#77241a" />
      <circle cx="54" cy="26" r="5" fill={brass} stroke="#815027" />
      <path d="M29 44h6" stroke="#504941" strokeWidth="3" strokeLinecap="round" />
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
  return (
    <svg className="tool-object" aria-hidden="true" viewBox="0 0 64 64">
      {tools[name]}
    </svg>
  );
}
