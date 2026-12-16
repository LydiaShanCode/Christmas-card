import { definePatch } from "@web-kits/audio";
import soft from "./soft.json";
import mechanical from "./mechanical.json";

// Selected definitions from https://audio.raphaelsalaja.com/library
// Keep frequent pen strokes quieter than discrete tool selections.
const level = (sound, gain) =>
  sound.layers
    ? { ...sound, layers: sound.layers.map((layer) => level(layer, gain)) }
    : { ...sound, gain: sound.gain * gain };
const patch = definePatch({
  name: "Imprint",
  sounds: {
    tap: level(soft.sounds.tap, 0.32),
    expand: level(soft.sounds.expand, 0.45),
    collapse: level(soft.sounds.collapse, 0.45),
    enabled: level(soft.sounds["toggle-on"], 0.46),
    copy: level(soft.sounds.copy, 0.42),
    pen: level(mechanical.sounds.slide, 0.32),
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
    patch.play(name);
  } catch (error) {
    // Audio may be unavailable in restricted browsers. Keep editing usable.
    if (import.meta.env.DEV) console.warn("Audio unavailable", error);
  }
}
