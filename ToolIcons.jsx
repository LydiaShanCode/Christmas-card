import gift from "./tools/gift.png";
import camera from "./tools/camera.png";
import cursor from "./tools/cursor.png";
import typewriter from "./tools/typewriter.png";
import pen from "./tools/pen.png";
import stamp from "./tools/stamp.png";
import eraser from "./tools/eraser.png";
import handheld from "./tools/console.png";
import React from "react";

const photos = {
  "Gift card": gift,
  Select: cursor,
  Draw: pen,
  Erase: eraser,
  Text: typewriter,
  Decorate: stamp,
  Games: handheld,
  "Upload photo": camera,
};
export function ToolIcon({ name }) {
  return (
    <span className="tool-object tool-photo" aria-hidden="true">
      <img src={photos[name]} alt="" draggable={false} />
    </span>
  );
}
