import { FontPicker, VariantPicker } from "./FontPicker";
import { fontFamily, W, H } from "./render";
import React, { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { RichText, IconButton, Input } from "./base";
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Check,
  Copy,
  Move,
  MoveHorizontal,
  SlidersHorizontal,
  Trash2,
  MoreHorizontal,
} from "lucide-react";
import "./lettering.css";

// iOS zooms the page when a focused field's CSS font size is below 16px. It
// ignores transforms, so enlarge the font and scale the field back down.
// 180px is narrower than the card gets on a small phone.
const NO_ZOOM_SIZE = 16,
  NARROWEST_CARD = 180;
function focusScale(size) {
  if (!matchMedia("(pointer: coarse)").matches) return 1;
  return Math.max(1, (NO_ZOOM_SIZE * W) / (NARROWEST_CARD * size));
}

export function Lettering({
  layer: o,
  edit,
  close,
  move,
  drag,
  release,
  remove,
  duplicate,
  adjustments,
  details,
}) {
  const field = useRef(null),
    bar = useRef(null);
  const [panel, setPanel] = useState("");
  const [size, setSize] = useState(String(o.size));
  const [spacingDraft, setSpacingDraft] = useState(null);
  const shift = { left: 0, center: 50, right: 100 }[o.align];
  const enlarge = focusScale(o.size);
  useInlineBar(field, bar);
  const toggle = (name) => setPanel((old) => (old === name ? "" : name));
  const Align = { left: AlignLeft, center: AlignCenter, right: AlignRight }[
    o.align
  ];
  const next = { left: "center", center: "right", right: "left" }[o.align];
  return (
    <RichText label="Card text" autoSelect value={o} onChange={edit}>
      {(editor, formatting) => (
        <>
          <div className="letter-plane">
            <div
              className="letter-anchor"
              style={{
                left: (100 * o.x) / W + "%",
                top: (100 * o.y) / H + "%",
                transform: "rotate(" + o.rot + "deg) scale(" + o.s + ")",
              }}
            >
              <div
                className="letter-field"
                ref={field}
                style={{
                  transform: "scale(" + 1 / enlarge + ") translate(-" + shift + "%,-50%)",
                  fontFamily: fontFamily(o.font, o.variant),
                  fontWeight: o.variant?.weight || 400,
                  fontStyle: o.variant?.italic ? "italic" : "normal",
                  fontSize: (100 * o.size * enlarge) / W + "cqw",
                  lineHeight: o.line,
                  letterSpacing: (100 * o.spacing * enlarge) / W + "cqw",
                  wordSpacing:
                    o.font === "Correspondence" ? "0.17em" : "normal",
                  textAlign: o.align,
                }}
              >
                {editor}
              </div>
            </div>
          </div>
          {createPortal(
            <div
              className="letter-tools"
              ref={bar}
              role="toolbar"
              aria-label="Text formatting"
            >
              <IconButton
                label="Move text"
                className="letter-move"
                onPointerDown={(e) => move(e, true)}
                onPointerMove={drag}
                onPointerUp={release}
                onPointerCancel={release}
              >
                <Move />
              </IconButton>
              <FontPicker
                value={o.font}
                onChange={(font) =>
                  edit({
                    font,
                    variant: font === o.font ? o.variant : undefined,
                  })
                }
              />
              <VariantPicker
                font={o.font}
                value={o.variant}
                onChange={(variant) => edit({ variant })}
              />
              <Input
                aria-label="Size"
                type="number"
                value={size}
                min={16}
                max={300}
                onChange={(e) => {
                  const val = e.target.value;
                  setSize(val);
                  if (+val >= 16 && +val <= 300) edit({ size: +val });
                }}
                onBlur={() => setSize(String(o.size))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.target.blur();
                }}
              />
              <Input
                className="character-spacing"
                icon={<MoveHorizontal />}
                type="number"
                aria-label="Character spacing"
                title="Character spacing"
                min={-10}
                max={35}
                step={0.5}
                value={spacingDraft ?? o.spacing ?? 0}
                onChange={(e) => {
                  const value = e.target.valueAsNumber;
                  setSpacingDraft(e.target.value);
                  if (Number.isFinite(value) && value >= -10 && value <= 35)
                    edit({ spacing: value });
                }}
                onBlur={() => setSpacingDraft(null)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
              />
              {formatting}
              <IconButton
                label={"Align " + next}
                onClick={() => edit({ align: next })}
              >
                <Align />
              </IconButton>
              <IconButton
                label="Spacing and layout"
                aria-pressed={panel === "layout"}
                onClick={() => toggle("layout")}
              >
                <SlidersHorizontal />
              </IconButton>
              <IconButton
                label="Text effects and actions"
                aria-pressed={panel === "effects"}
                onClick={() => toggle("effects")}
              >
                <MoreHorizontal />
              </IconButton>
              <IconButton label="Done editing" onClick={close}>
                <Check />
              </IconButton>
              {panel && (
                <div className="letter-pop">
                  {panel === "layout" ? (
                    adjustments
                  ) : (
                    <>
                      {details}
                      <div className="row">
                        <IconButton label="Duplicate text" onClick={duplicate}>
                          <Copy />
                        </IconButton>
                        <IconButton label="Delete text" onClick={remove}>
                          <Trash2 />
                        </IconButton>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>,
            document.body,
          )}
        </>
      )}
    </RichText>
  );
}

export function useInlineBar(field, bar) {
  useLayoutEffect(() => {
    function place() {
      const b = bar.current;
      const r = field.current.getBoundingClientRect();
      const view = window.visualViewport;
      const h = view?.height || innerHeight;
      const y = view?.offsetTop || 0;
      const x = Math.max(
        8,
        Math.min(
          innerWidth - b.offsetWidth - 8,
          (r.left + r.right - b.offsetWidth) / 2,
        ),
      );
      const card = field.current.closest(".card");
      // The selection includes curved glyphs that can extend beyond the editable line.
      const box =
        card.querySelector(".selection")?.getBoundingClientRect() ?? r;
      const above = Math.min(r.top, box.top) - b.offsetHeight - 18;
      const below = Math.max(r.bottom, box.bottom) + 52;
      const dock = card.getBoundingClientRect().top - b.offsetHeight - 18;
      const dest =
        innerWidth <= 600 && dock > y + 86 && dock <= above
          ? dock
          : above >= y + 54 ||
              (below + b.offsetHeight > y + h - 8 && above >= y + 6)
            ? above
            : below;
      b.style.left = x + "px";
      b.style.top =
        Math.max(y + 6, Math.min(y + h - b.offsetHeight - 8, dest)) + "px";
      b.classList.toggle("open-up", dest > y + h / 2);
    }
    if (!bar.current) return;
    const observer = new ResizeObserver(place);
    observer.observe(field.current);
    observer.observe(bar.current);
    window.visualViewport?.addEventListener("resize", place);
    window.visualViewport?.addEventListener("scroll", place);
    window.addEventListener("resize", place);
    place();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("scroll", place);
    };
  });
}
