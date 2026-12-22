import { definePatch } from "@web-kits/audio";
import soft from "./soft.json";
import mechanical from "./mechanical.json";

// Selected definitions from https://audio.raphaelsalaja.com/library
// Keep frequent pen strokes quieter than discrete tool selections.
const volume = {
  tap: 0.32,
  expand: 0.45,
  collapse: 0.45,
  enabled: 0.46,
  copy: 0.42,
  pen: 0.16,
  flip: 0.44,
  material: 0.17,
};
const patch = definePatch({
  name: "Christmas Card",
  sounds: {
    tap: soft.sounds.tap,
    expand: soft.sounds.expand,
    collapse: soft.sounds.collapse,
    enabled: soft.sounds["toggle-on"],
    copy: soft.sounds.copy,
    pen: mechanical.sounds.slide,
    flip: mechanical.sounds.swoosh,
    material: soft.sounds.pop,
    paper: mechanical.sounds.swoosh,
    stamp: mechanical.sounds.click,
    select: mechanical.sounds.select,
    remove: mechanical.sounds.delete,
    undo: mechanical.sounds.undo,
  },
});

export function play(name) {
  if (typeof AudioContext === "undefined") return;
  try {
    patch.play(name, { volume: volume[name] ?? 1 });
  } catch (error) {
    // Audio may be unavailable in restricted browsers. Keep editing usable.
    if (import.meta.env.DEV) console.warn("Audio unavailable", error);
  }
}
