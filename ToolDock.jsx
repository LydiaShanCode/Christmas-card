import React, { useLayoutEffect, useRef } from "react";
import { ChevronLeft } from "lucide-react";
import { Card, IconButton } from "./base";
import { ToolIcon } from "./ToolIcons";

export function ToolDock({ page, back, primary, children }) {
  const keyboard = useRef(false);
  const shell = useRef(null);
  const previous = useRef(null);
  useLayoutEffect(() => {
    const dock = shell.current;
    const surface = dock.querySelector(".dock-shell");
    const from = previous.current;
    const measure = () => {
      previous.current = {
        page,
        width: dock.offsetWidth,
        height: dock.offsetHeight,
      };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(dock);
    if (from && from.page !== page) {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        surface.animate(
          [
            {
              transform:
                "scale(" +
                from.width / dock.offsetWidth +
                "," +
                from.height / dock.offsetHeight +
                ")",
            },
            { transform: "scale(1)" },
          ],
          { duration: 245, easing: "cubic-bezier(.22,.8,.24,1)" },
        );
      }
      const focus = page
        ? dock.querySelector(".dock-back")
        : dock.querySelector('[title="' + from.page + '"]');
      if (
        document.activeElement === document.body ||
        dock.contains(document.activeElement)
      )
        if (keyboard.current) focus?.focus({ preventScroll: true });
    }
    return () => observer.disconnect();
  }, [page]);
  return (
    <nav ref={shell}
      className="editor-tools"
      aria-label="Card tools"
      data-page={page || undefined}
      onPointerDownCapture={() => { keyboard.current = false; }}
      onKeyDownCapture={() => { keyboard.current = true; }}
      onKeyDown={(e) => {
        if (page !== "Material" || !e.target.closest(".b-menu__item")) return;
        const items = [
          ...e.currentTarget.querySelectorAll(".b-menu__item:enabled"),
        ];
        const i = items.indexOf(e.target);
        const next = {
          ArrowLeft: i - 1,
          ArrowUp: i - 1,
          ArrowRight: i + 1,
          ArrowDown: i + 1,
          Home: 0,
          End: items.length - 1,
        }[e.key];
        if (next == null) return;
        e.preventDefault();
        items[(next + items.length) % items.length].focus();
      }}
    >
      <Card className="dock-shell" elevation="medium" padding="none" aria-hidden="true" />
      {!page ? (
        primary
      ) : (
        <div className="dock-page" key={page}>
          <div className="dock-heading">
            <IconButton className="dock-back" label="Back to tools" onClick={back}>
              <ChevronLeft />
            </IconButton>
            {page !== "Material" && <ToolIcon name={page} />}
            <strong>{page === "Material" ? "Materials" : page}</strong>
          </div>
          <div className="dock-choices">{children}</div>
        </div>
      )}
    </nav>
  );
}
