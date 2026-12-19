import React, { useLayoutEffect, useRef } from "react";

export function Stamp({ pressing }) {
  const canvas = useRef(null);
  const tool = useRef(null);
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let disposed = false;
    const el = canvas.current;
    const fallback = () => el.parentElement?.classList.remove("stamp-ready");
    import("./stampGL")
      .then(({ createStamp }) => {
        if (disposed) return;
        tool.current = createStamp(el, fallback);
      })
      .catch(fallback);
    return () => {
      disposed = true;
      tool.current?.dispose();
      tool.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    if (pressing && tool.current) tool.current.press();
  }, [pressing]);
  return (
    <div className="stamp-tool">
      {pressing && <div className="seal-press" />}
      <div className="stamp-shade" />
      <canvas ref={canvas} />
    </div>
  );
}
