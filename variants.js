import upright from "./fonts/ExposureTrialVAR.ttf?url";
import italic from "./fonts/ExposureTrialVAR-Italic.ttf?url";
import "@fontsource-variable/inter/wght-italic.css";

// Canvas cannot set EXPO directly. Register each cut under its own family.
export const exposures = Array.from({ length: 9 }, (_, i) => 25 * i - 100);
const registered = new Set();
function register(name, src, descriptors) {
  const id = name + descriptors.style;
  if (registered.has(id)) return;
  registered.add(id);
  const face = new FontFace(name, src, descriptors);
  document.fonts.add(face);
  face.load().catch(() => document.fonts.delete(face));
}
export function variantFamily(key, v, base) {
  if (key === "Exposure VAR" && exposures.includes(v?.expo) && v.expo) {
    const name = "Imprint Exposure " + v.expo;
    for (const style of ["normal", "italic"])
      register(
        name,
        "url(" + JSON.stringify(style === "italic" ? italic : upright) + ")",
        { style, variationSettings: '"EXPO" ' + v.expo },
      );
    return JSON.stringify(name) + ", " + base;
  }
  if (key?.startsWith("local:") && v?.face) {
    const name = "Imprint device " + v.face;
    register(name, "local(" + JSON.stringify(v.face) + ")", {
      style: "normal",
    });
    return JSON.stringify(name) + ", " + base;
  }
  return base;
}
const weights = [
  "Thin",
  "Extra Light",
  "Light",
  "Regular",
  "Medium",
  "Semi Bold",
  "Bold",
  "Extra Bold",
  "Black",
];
export function variants(key, faces) {
  if (key === "Exposure VAR")
    return [false, true].flatMap((italic) =>
      exposures.map((expo) => ({
        expo,
        italic,
        label: (italic ? "Italic " : "") + (expo > 0 ? "+" : "") + expo,
      })),
    );
  if (key.startsWith("local:")) {
    const local = faces.filter(
      (f) => f.family === key.slice(6) && f.postscriptName,
    );
    if (local.length)
      return local.map((f) => ({
        face: f.postscriptName,
        label: f.style || f.fullName || f.postscriptName,
      }));
  }
  const available =
    key === "Minimal"
      ? weights.map((_, i) => 100 * (i + 1))
      : key === "Handwritten"
        ? [400, 500, 600, 700]
        : ["Vintage", "Editorial", "Typewriter"].includes(key) ||
            key.startsWith("local:")
          ? [400, 700]
          : [400];
  return available.flatMap((weight) =>
    (key === "Handwritten" || available.length === 1
      ? [false]
      : [false, true]
    ).map((italic) => ({
      weight,
      italic,
      label: weights[weight / 100 - 1] + (italic ? " Italic" : ""),
    })),
  );
}
