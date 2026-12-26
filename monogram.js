// Draw a monogram centered on the origin. The wax seal and the link preview
// images share this, so they always match.
export function drawMonogram(c, text, size) {
  const family = 'px "Exposure VAR", Georgia, serif';
  c.fillStyle = c.strokeStyle = "white";
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.lineJoin = "round";
  c.font = 100 + family;
  let box = c.measureText(text);
  const width = box.actualBoundingBoxLeft + box.actualBoundingBoxRight;
  const height = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent;
  // Fit the letters inside the round face.
  const scale = Math.min((size * 0.74) / width, (size * 0.56) / height);
  c.font = 100 * scale + family;
  box = c.measureText(text);
  const x = (box.actualBoundingBoxLeft - box.actualBoundingBoxRight) / 2;
  const y = (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2;
  // Thicken fine strokes so they survive at seal size.
  c.lineWidth = size * 0.018;
  c.strokeText(text, x, y);
  c.fillText(text, x, y);
}
