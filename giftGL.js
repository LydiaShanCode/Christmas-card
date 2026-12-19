import {
  CanvasTexture,
  Scene,
  OrthographicCamera,
  Mesh,
  MeshStandardMaterial,
  WebGLRenderer,
  TextureLoader,
  SRGBColorSpace,
  DirectionalLight,
  HemisphereLight,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import art from "./tools/gift.png";
import stock from "./base/brands/quiet-luxury/stock.png";

export async function giftModel(canvas) {
  const loader = new TextureLoader();
  const paper = new Image();
  paper.src = stock;
  const [map] = await Promise.all([loader.loadAsync(art), paper.decode()]);
  // Composite the transparent Quiet Luxury stock at its native grain scale.
  const reverse = document.createElement("canvas");
  reverse.width = 768;
  reverse.height = 1028;
  const ctx = reverse.getContext("2d");
  ctx.fillStyle = getComputedStyle(canvas).getPropertyValue("--imprint-stock").trim();
  ctx.fillRect(0, 0, reverse.width, reverse.height);
  ctx.fillStyle = ctx.createPattern(paper, "repeat");
  ctx.fillRect(0, 0, reverse.width, reverse.height);
  const backMap = new CanvasTexture(reverse);
  backMap.colorSpace = SRGBColorSpace;
  map.colorSpace = SRGBColorSpace;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(768, 1028, false);
  const scene = new Scene();
  const camera = new OrthographicCamera(-3, 3, 4.015625, -4.015625, 0.1, 50);
  camera.position.z = 15;
  const key = new DirectionalLight(0xffffff, 1.9);
  key.position.set(-4, 6, 8);
  const edge = new MeshStandardMaterial({ color: 0xe0e0de, metalness: 0 });
  const front = new MeshStandardMaterial({ map, roughness: 0.47 });
  const back = new MeshStandardMaterial({ map: backMap, roughness: 0.7 });
  const shape = new RoundedBoxGeometry(6, 8.03125, 0.24, 5, 0.1);
  shape.scale(1, 1, 0.42);
  const card = new Mesh(shape, [edge, edge, edge, edge, front, back]);
  scene.add(card, key, new HemisphereLight(0xffffff, 0xffffff, 1.71));
  return {
    draw(t) {
      card.rotation.set(0.14 * Math.sin(Math.PI * t), Math.PI * t, 0);
      renderer.render(scene, camera);
    },
    dispose() {
      for (const resource of [shape, map, front, back, edge, backMap, renderer])
        resource.dispose();
    },
  };
}
