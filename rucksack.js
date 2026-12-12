import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const image = new T.TextureLoader().load(window.ART.pack);
image.colorSpace = T.SRGBColorSpace;
image.anisotropy = 8;
function patch(text, width, height, font, colors) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 180;
  const brush = c.getContext("2d");
  brush.fillStyle = colors[0];
  brush.fillRect(0, 0, 768, 180);
  brush.strokeStyle = colors[1];
  brush.lineWidth = 13;
  brush.strokeRect(7, 7, 754, 166);
  brush.textAlign = "center";
  brush.font = font;
  brush.fillStyle = colors[2];
  brush.fillText(text, 384, 127, 712);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map }),
  );
}
export function dress(body, box, oval, materials) {
  const { fold, boots, steel, amber, glow } = materials;
  const packGeo = new RoundedBoxGeometry(0.46, 0.53, 0.194, 4, 0.22 * 0.46);
  const { position, uv } = packGeo.attributes;
  // Project the pack's cloth across its curved perimeter, keeping seam alignment.
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, position.getX(i) / 0.46 + 0.5, position.getY(i) / 0.53 + 0.5);
  const canvas = new T.MeshStandardMaterial({
    map: image,
    bumpMap: image,
    bumpScale: 0.011,
    roughness: 0.8,
    emissiveMap: image,
    emissive: 0x656565,
  });
  const bag = new T.Mesh(packGeo, canvas);
  bag.position.set(0, 0.335, 0.283);
  bag.castShadow = true;
  body.add(bag);
  const id = patch("R A Y", 0.228, 0.067, "bold 144px monospace", [
    "#151510",
    "#554635",
    "#ffe9bb",
  ]);
  id.position.set(0, 0.451, 0.384);
  body.add(id);
  const plaque = patch("FUCKER IN CHARGE", 0.32, 0.056, "bold 108px Arial", [
    "#101521",
    "#c99b59",
    "#f5efe3",
  ]);
  plaque.position.set(0, 0.29, 0.387);
  plaque.rotation.z = -0.041;
  body.add(plaque);
  const chest = plaque.clone();
  chest.scale.setScalar(0.88);
  chest.position.set(0, 0.505, -0.249);
  chest.rotation.set(0, Math.PI, 0);
  body.add(chest);
  for (const s of [-1, 1]) {
    box(body, fold, s * 0.197, 0.337, 0.313, 0.056, 0.403, 0.092);
    box(body, boots, s * 0.195, 0.36, 0.358, 0.045, 0.41, 0.02);
    box(body, amber, s * 0.195, 0.468, 0.37, 0.019, 0.128, 0.012);
    box(body, steel, s * 0.195, 0.38, 0.367, 0.049, 0.047, 0.014);
    box(body, boots, s * 0.195, 0.381, 0.379, 0.031, 0.032, 0.011);
    box(body, glow, s * 0.09, 0.159, 0.385, 0.086, 0.008, 0.009);
    box(body, boots, s * 0.147, 0.606, 0.293, 0.058, 0.061, 0.058);
    box(body, boots, s * 0.144, 0.258, -0.22, 0.098, 0.133, 0.059);
    box(body, fold, s * 0.144, 0.297, -0.254, 0.1, 0.055, 0.024);
    box(body, steel, s * 0.144, 0.297, -0.268, 0.015, 0.015, 0.008);
  }
  box(body, boots, 0, 0.629, 0.286, 0.309, 0.028, 0.052);
  box(body, fold, 0, 0.631, 0.286, 0.172, 0.037, 0.061);
  const charm = new T.Group();
  charm.position.set(-0.212, 0.316, 0.369);
  body.add(charm);
  box(charm, steel, 0, -0.034, 0, 0.006, 0.067, 0.006);
  const glaze = new T.MeshStandardMaterial({
    color: 0xffae27,
    metalness: 0.17,
    roughness: 0.22,
  });
  oval(charm, glaze, 0, -0.088, 0, 0.034, 0.037, 0.033);
  oval(
    charm,
    new T.MeshStandardMaterial({ color: 0xbc3425 }),
    0,
    -0.069,
    0,
    0.033,
    0.014,
    0.029,
  );
  box(charm, boots, 0, -0.147, 0, 0.007, 0.07, 0.007);
  return charm;
}
