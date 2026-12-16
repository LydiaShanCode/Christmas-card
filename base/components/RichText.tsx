import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Bold, Italic } from "lucide-react";
import { IconButton } from "./Button";
import "./RichText.css";

// One two-bit mark per UTF-16 offset, matching DOM text selections.
// An absent marks string represents an entirely unformatted value.
export type RichValue = { text: string; marks?: string };
export function textRuns(text: string, marks = "") {
  const runs: { text: string; mark: number }[] = [];
  let index = 0;
  for (const ch of text) {
    const mark = Number(marks[index]) & 3;
    const last = runs.at(-1);
    if (last?.mark === mark) last.text += ch;
    else runs.push({ text: ch, mark });
    index += ch.length;
  }
  return runs;
}

type RichTextProps = {
  value: RichValue;
  onChange: (next: RichValue) => void;
  label: string;
  autoSelect?: boolean;
  children: (editor: ReactNode, formatting: ReactNode) => ReactNode;
};

export function RichText({
  value,
  onChange,
  label,
  autoSelect,
  children,
}: RichTextProps) {
  const root = useRef<HTMLDivElement>(null);
  const composing = useRef(false);
  const offsets = useRef([0, 0]);
  const [active, setActive] = useState(0);
  const { text, marks = "" } = value;

  function remember() {
    const selection = window.getSelection();
    const el = root.current;
    if (
      !el ||
      !selection?.rangeCount ||
      !el.contains(selection.anchorNode) ||
      !el.contains(selection.focusNode)
    )
      return;
    const range = selection.getRangeAt(0);
    const before = range.cloneRange();
    before.selectNodeContents(el);
    before.setEnd(range.startContainer, range.startOffset);
    const start = before.toString().length;
    offsets.current = [start, start + range.toString().length];
  }

  function select(start: number, end: number) {
    const el = root.current!;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let offset = 0;
    const range = document.createRange();
    range.selectNodeContents(el);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const limit = offset + (node.textContent?.length || 0);
      if (start >= offset && start <= limit)
        range.setStart(node, start - offset);
      if (end <= limit) {
        range.setEnd(node, end - offset);
        break;
      }
      offset = limit;
    }
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  }

  useLayoutEffect(() => {
    if (composing.current) return;
    const el = root.current!;
    const focused = document.activeElement === el;
    const nodes = textRuns(text, marks).map((run) => {
      const span = document.createElement("span");
      span.textContent = run.text;
      if (run.mark & 1) span.style.fontWeight = "700";
      if (run.mark & 2) span.style.fontStyle = "italic";
      return span;
    });
    el.replaceChildren(...nodes);
    if (focused) select(offsets.current[0], offsets.current[1]);
  }, [text, marks]);

  useLayoutEffect(() => {
    if (autoSelect) {
      root.current?.focus({ preventScroll: true });
      select(0, text.length);
      remember();
    }
  }, []);

  useLayoutEffect(() => {
    function sync() {
      remember();
      const [a, b] = offsets.current;
      setActive(
        a === b
          ? Number(marks[Math.max(0, a - 1)]) || 0
          : [...marks.padEnd(text.length, "0").slice(a, b)].reduce(
              (v, m) => v & Number(m),
              3,
            ),
      );
    }
    document.addEventListener("selectionchange", sync);
    return () => document.removeEventListener("selectionchange", sync);
  }, [marks, text]);

  function toggle(bit: number) {
    remember();
    const [a, b] = offsets.current;
    const start = a === b ? 0 : a;
    const end = a === b ? text.length : b;
    const flags = [...marks.padEnd(text.length, "0")].map(Number);
    const clear = flags.slice(start, end).every((m) => m & bit);
    for (let i = start; i < end; i++)
      flags[i] = clear ? flags[i] & ~bit : flags[i] | bit;
    root.current?.focus({ preventScroll: true });
    onChange({ text, marks: flags.join("") });
  }

  function update() {
    if (composing.current) return;
    const el = root.current!;
    const next = el.innerText.replace(/\r/g, "");
    const [from, to] = offsets.current;
    let a = 0,
      tail = 0;
    while (a < from && a < text.length && text[a] === next[a]) a++;
    while (
      tail < text.length - to &&
      tail < Math.min(text.length, next.length) - a &&
      text.at(-tail - 1) === next.at(-tail - 1)
    )
      tail++;
    const stop = next.length - tail;
    const flags = marks.padEnd(text.length, "0");
    const mark = flags[Math.max(0, a - 1)] || "0";
    const updated =
      flags.slice(0, a) +
      mark.repeat(stop - a) +
      flags.slice(text.length - tail);
    offsets.current = [stop, stop];
    onChange({
      text: next,
      marks: /[123]/.test(updated) ? updated : undefined,
    });
  }

  const editor = (
    <div
      ref={root}
      className="b-rich-text"
      contentEditable="plaintext-only"
      role="textbox"
      aria-label={label}
      aria-multiline
      spellCheck={false}
      onBeforeInput={remember}
      onInput={update}
      onCompositionStart={() => {
        composing.current = true;
      }}
      onCompositionEnd={() => {
        composing.current = false;
        update();
      }}
      onKeyDown={(e) => {
        const key = e.key.toLowerCase();
        if ((e.metaKey || e.ctrlKey) && (key === "b" || key === "i")) {
          e.preventDefault();
          toggle(key === "b" ? 1 : 2);
        }
      }}
    />
  );
  const tools = (
    <>
      {[Bold, Italic].map((Icon, i) => (
        <IconButton
          key={i}
          label={i ? "Italic" : "Bold"}
          aria-pressed={!!(active & (1 << i))}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => toggle(1 << i)}
        >
          <Icon />
        </IconButton>
      ))}
    </>
  );
  return children(editor, tools);
}
