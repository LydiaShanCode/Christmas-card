import React, { useLayoutEffect, useRef, useState } from "react";
import { Button, Input, IconButton, Switch } from "./base";
import { Check, X, Trash2 } from "lucide-react";

export function GiftEditor({
  origin,
  target,
  value,
  validate,
  close,
  hasGame,
  requireWin,
}) {
  const dialog = useRef(),
    face = useRef(),
    canvas = useRef(),
    input = useRef(),
    model = useRef(),
    frame = useRef();
  const [draft, edit] = useState(value);
  const [gated, setGated] = useState(requireWin);
  const [invalid, error] = useState(false);
  const [ready, setReady] = useState(false);
  const progress = useRef(0);
  function draw(t) {
    progress.current = t;
    if (model.current) model.current.draw(t);
    else face.current.style.setProperty("--turn", t * 180 + "deg");
  }
  function animate(duration, step, done) {
    const start = performance.now();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function tick(now) {
      const t = reduced
        ? 1
        : Math.max(0, Math.min(1, (now - start) / duration));
      step(t);
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else done();
    }
    tick(start);
  }
  useLayoutEffect(() => {
    let disposed = false;
    const el = dialog.current;
    el.showModal();
    const box = face.current.getBoundingClientRect();
    const x = origin.x + origin.width / 2 - box.x - box.width / 2;
    const y = origin.y + origin.height / 2 - box.y - box.height / 2;
    const scale =
      (origin.angle === 90 ? origin.height : origin.width) / box.width;
    import("./giftGL")
      .then(({ giftModel }) => giftModel(canvas.current))
      .then((gl) => {
        if (disposed) return gl.dispose();
        model.current = gl;
        draw(progress.current);
        face.current.classList.add("modeled");
      })
      .catch(() => {
        /* CSS flip on devices without WebGL */
      });
    animate(
      660,
      (t) => {
        const k = (1 - Math.min(1, t / 0.77)) ** 3;
        face.current.style.transform = `translate(${x * k}px,${y * k}px) rotate(${origin.angle * k}deg) scale(${1 + (scale - 1) * k})`;
        draw(ease((t - 0.33) / 0.67));
      },
      () => {
        setReady(true);
      },
    );
    return () => {
      disposed = true;
      cancelAnimationFrame(frame.current);
      model.current?.dispose();
      model.current = null;
      el.close();
    };
  }, []);
  useLayoutEffect(() => {
    if (ready) input.current.focus();
  }, [ready]);
  function submit(e) {
    e.preventDefault();
    const url = validate(draft);
    if (!url) {
      error(true);
      input.current.focus();
      return;
    }
    setReady(false);
    const box = face.current.getBoundingClientRect();
    animate(
      870,
      (t) => {
        draw(1 - ease(t / 0.46));
        const dest = target.current.getBoundingClientRect();
        const k = ease((t - 0.38) / 0.62);
        const x = dest.x + dest.width / 2 - box.x - box.width / 2;
        const y = dest.y + dest.height / 2 - box.y - box.height / 2;
        face.current.style.transform = `translate(${x * k}px,${y * k - 44 * Math.sin(Math.PI * k)}px) rotate(${8 * k}deg)`;
      },
      () => close(url.href, gated),
    );
  }
  return (
    <dialog
      className="gift-editor"
      ref={dialog}
      aria-label="Gift card"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="gift-face" ref={face}>
        <canvas ref={canvas} aria-hidden="true" />
        {ready && (
          <form onSubmit={submit} noValidate>
            <IconButton
              className="gift-close"
              label="Cancel"
              onClick={() => close()}
            >
              <X />
            </IconButton>
            <label className="ql-editorial" htmlFor="gift-link">
              Gift card link
            </label>
            <Input
              id="gift-link"
              size="lg"
              type="url"
              ref={input}
              autoComplete="off"
              placeholder="https://"
              value={draft}
              invalid={invalid}
              onChange={(e) => {
                edit(e.target.value);
                error(false);
              }}
              trailing={
                <IconButton type="submit" label="Attach gift card">
                  <Check />
                </IconButton>
              }
            />
            {invalid && (
              <small role="alert">Enter a valid https:// link.</small>
            )}
            {hasGame && (
              <Switch
                label="Win to unlock"
                checked={gated}
                onChange={setGated}
              />
            )}
            {value && (
              <Button
                variant="ghost"
                size="sm"
                icon={<Trash2 />}
                onClick={() => close("")}
              >
                Remove gift card
              </Button>
            )}
          </form>
        )}
      </div>
    </dialog>
  );
}
function ease(n) {
  const t = Math.max(0, Math.min(1, n));
  return t * t * (3 - 2 * t);
}

export function GiftReward({ url, source, close }) {
  const dialog = useRef(null);
  const face = useRef(null);
  const [copy, setCopy] = useState("Copy link");
  useLayoutEffect(() => {
    const el = dialog.current;
    el.showModal();
    const from = source.current.getBoundingClientRect();
    const to = face.current.getBoundingClientRect();
    const dx = from.x + from.width / 2 - to.x - to.width / 2;
    const dy = from.y + from.height / 2 - to.y - to.height / 2;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      face.current.animate(
        [
          { transform: `translate(${dx}px,${dy}px) rotate(8deg)` },
          {
            transform: `translate(${dx + 36}px,${dy - 42}px) rotate(12deg)`,
            offset: 0.32,
          },
          { transform: "translateY(-6px) rotate(-2deg)", offset: 0.84 },
          { transform: "none" },
        ],
        { duration: 780, easing: "ease-in-out" },
      );
    }
    return () => el.close();
  }, [source]);
  async function copyGift() {
    try {
      await navigator.clipboard.writeText(url.href);
      setCopy("Copied");
    } catch {
      setCopy("manual");
    }
  }
  return (
    <dialog
      ref={dialog}
      className="gift-editor gift-reward"
      aria-label="Gift unlocked"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="gift-face" ref={face}>
        <IconButton className="gift-close" label="Close gift" onClick={close}>
          <X />
        </IconButton>
      </div>
      <div className="reward-actions">
        <strong className="ql-editorial">Gift unlocked!</strong>
        <small>{url.hostname}</small>
        <div className="row">
          <Button
            onClick={() =>
              window.open(url.href, "_blank", "noopener,noreferrer")
            }
          >
            Open gift card
          </Button>
          {copy !== "manual" && <Button onClick={copyGift}>{copy}</Button>}
        </div>
        {copy === "manual" && (
          <Input
            aria-label="Gift link"
            autoFocus
            readOnly
            value={url.href}
            onFocus={(e) => e.target.select()}
          />
        )}
      </div>
    </dialog>
  );
}
