// Select the starter artwork through the same canvas gestures as the editor.
module.exports = async function selectArtwork(page, name) {
  const card = page.locator(".card.ready > canvas").first();
  const back = page.getByRole("button", { name: "Back to tools" });
  if (await back.isVisible()) await back.click();
  await page.getByTitle("Select", { exact: true }).click();
  const box = await card.boundingBox();
  const [x, y] = await page.evaluate(name => {
    const layers = JSON.parse(localStorage.imprint).pages[0];
    const layer = layers.find(o => o.kind === name || o.text === name);
    return [layer.x / 1200, layer.y / 1500];
  }, name);
  await card.click({
    position: { x: box.width * x, y: box.height * y },
  });
};
