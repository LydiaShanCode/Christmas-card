import {photoBounds} from "./photo";
import React, { useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { RotateCw, Move, Copy, Trash2, Check } from "lucide-react";
import { IconButton } from "./base";
import { mask, W, H } from "./render";
import { useInlineBar } from "./Lettering";

// Measure the actual die, including transparent margins and asymmetric strokes.
function bounds(o) {
  const c = mask({ ...o, x: W / 2, y: H / 2, s: 0.5, rot: 0 });
  const data = c.getImageData(0, 0, W, H).data;
  c.canvas.width = 0;
  let l = W,
    r = 0,
    t = H,
    b = 0;
  for (let i = 3; i < data.length; i += 4)
    if (data[i]) {
      const x = (i >> 2) % W,
        y = Math.floor(i / (4 * W));
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.min(t, y);
      b = Math.max(b, y);
    }
  if (l > r) return { x: 0, y: 0, w: 100, h: 60 };
  return {
    x: l + r + 1 - W,
    y: t + b + 1 - H,
    w: Math.max(64, 2 * (r - l + 1)),
    h: Math.max(64, 2 * (b - t + 1)),
  };
}
function rotate(x, y, angle) {
  const a = (angle * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
}
export function transformLayer(o, d, x, y) {
  const { box, corner } = d.handle;
  const [ox, oy] = rotate(box.x, box.y, o.rot);
  const cx = o.x + ox * o.s,
    cy = o.y + oy * o.s;
  if (!corner) {
    const delta = Math.atan2(y - cy, x - cx) - Math.atan2(d.y - cy, d.x - cx);
    const rot = ((o.rot + (delta * 180) / Math.PI + 540) % 360) - 180;
    const [rx, ry] = rotate(box.x, box.y, rot);
    return { ...o, rot, x: cx - rx * o.s, y: cy - ry * o.s };
  }
  // Project onto the diagonal and hold the opposite corner fixed.
  const [vx, vy] = rotate(box.w * corner[0], box.h * corner[1], o.rot);
  const s = Math.min(
    4,
    Math.max(
      0.1,
      o.s + ((x - d.x) * vx + (y - d.y) * vy) / (vx * vx + vy * vy),
    ),
  );
  return {
    ...o,
    s,
    x: o.x + (s - o.s) * (vx / 2 - ox),
    y: o.y + (s - o.s) * (vy / 2 - oy),
  };
}
export function Selection({
  o,
  material,
  down,
  move,
  up,
  duplicate,
  remove,
  close,
  children,
  ready,
}) {
  const box = useMemo(
    () => o.kind==="Photo"?photoBounds(o,material):bounds(o),
    [
      material, o.photo, ready,
      o.kind,
      o.pts,
      o.width,
      o.pen,
      o.angle,
      o.text,
      o.marks,
      o.size,
      o.font,
      o.spacing,
      o.line,
      o.curve,
      o.align,
    ],
  );
  const field = useRef(null),
    bar = useRef(null);
  useInlineBar(field, bar);
  const [x, y] = rotate(box.x, box.y, o.rot);
  const events = (handle) => ({
    onPointerDown: (e) => down(e, handle),
    onPointerMove: move,
    onPointerUp: up,
    onPointerCancel: up,
  });
  return (
    <>
      <div
        className="selection"
        ref={field}
        style={{
          left: (100 * (o.x + x * o.s)) / W + "%",
          top: (100 * (o.y + y * o.s)) / H + "%",
          width: (100 * box.w * o.s) / W + "%",
          height: (100 * box.h * o.s) / H + "%",
          transform: "translate(-50%,-50%) rotate(" + o.rot + "deg)",
        }}
      >
        {[
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([a, b]) => (
          <IconButton
            key={a + "," + b}
            className="grip"
            label={
              "Resize " +
              (b < 0 ? "top" : "bottom") +
              " " +
              (a < 0 ? "left" : "right")
            }
            style={{
              left: a < 0 ? "calc(-1 * var(--corner))" : "calc(100% + var(--corner))",
              top: b < 0 ? "calc(-1 * var(--corner))" : "calc(100% + var(--corner))",
              cursor: a === b ? "nwse-resize" : "nesw-resize",
            }}
            {...events({ box, corner: [a, b] })}
          >
            <span />
          </IconButton>
        ))}
        <IconButton className="turn" label="Rotate layer" {...events({ box })}>
          <RotateCw />
        </IconButton>
      </div>
      {o.text == null &&
        createPortal(
          <div
            ref={bar}
            className="letter-tools art-tools"
            role="toolbar"
            aria-label="Artwork"
          >
            <IconButton
              className="letter-move"
              label="Move artwork"
              {...events(true)}
            >
              <Move />
            </IconButton>
            {children}
            {duplicate && <IconButton label="Duplicate" onClick={duplicate}>
              <Copy />
            </IconButton>}
            <IconButton label="Delete" onClick={remove}>
              <Trash2 />
            </IconButton>
            <IconButton label="Done editing" onClick={close}>
              <Check />
            </IconButton>
          </div>,
          document.body,
        )}
    </>
  );
}
