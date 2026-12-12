import * as T from "three";

function impression() {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 176;
  const g = canvas.getContext("2d");
  g.filter = "blur(2px)";
  for (const [x, y, color] of [
    [1, 4, "#ffffffd0"],
    [0, 0, "#435b73bf"],
  ]) {
    g.save();
    g.translate(x, y);
    g.fillStyle = color;
    for (let i = 0; i < 2; i++) {
      g.beginPath();
      g.roundRect(
        i ? 21 : 15,
        i ? 105 : 8,
        i ? 54 : 66,
        i ? 60 : 91,
        [24, 24, 16, 18],
      );
      g.fill();
    }
    g.restore();
  }
  g.filter = "none";
  g.strokeStyle = "#172638a0";
  g.lineWidth = 5;
  for (let i = 0; i < 10; i++) {
    const y = 24 + 14 * i;
    if (y > 92 && y < 114) continue;
    g.beginPath();
    g.moveTo(26, y);
    g.lineTo(48, y + 8);
    g.lineTo(70, y);
    g.stroke();
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export function snowTracks(scene) {
  const capacity = 72;
  const marks = new T.InstancedMesh(
    new T.PlaneGeometry(0.263, 0.44).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: impression(),
      transparent: true,
      opacity: 0.67,
      depthWrite: false,
    }),
    capacity,
  );
  marks.frustumCulled = false;
  marks.count = 0;
  scene.add(marks);
  const cursor = new T.Object3D();
  const steps = Array.from({ length: capacity }, () => ({
    x: 0,
    z: 0,
    angle: 0,
    time: -100,
  }));
  let last = null,
    number = 0,
    refresh = 0;
  return (t, p, yaw, lift) => {
    if (!last) last = p.clone();
    if (lift === 0 && Math.hypot(p.x - last.x, p.z - last.z) > 0.68) {
      const foot = steps[number % capacity],
        sign = (number++ % 2) * 2 - 1;
      foot.x = p.x + 0.145 * sign * Math.cos(yaw);
      foot.z = p.z - 0.145 * sign * Math.sin(yaw);
      foot.angle = yaw - sign * 0.158;
      foot.time = t;
      last.copy(p);
      refresh = 0;
    }
    if (refresh > t) return;
    refresh = t + 0.16;
    let n = 0;
    for (const step of steps) {
      const age = t - step.time;
      if (age >= 16) continue;
      cursor.position.set(step.x, 0.046, step.z);
      cursor.rotation.y = step.angle;
      cursor.scale.setScalar(1 - (age / 16) ** 2);
      cursor.updateMatrix();
      marks.setMatrixAt(n++, cursor.matrix);
    }
    marks.count = n;
    marks.instanceMatrix.needsUpdate = true;
  };
}
