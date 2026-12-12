import * as T from "three";

export function followCamera() {
  const camera = new T.PerspectiveCamera(65, 1, 0.055, 220);
  camera.layers.enable(1);
  const desired = new T.Vector3(),
    probe = new T.Vector3(),
    focus = new T.Vector3();
  let distance = 0;
  function update(eyes, zoom, aim, front, dt, clear) {
    const origin = eyes.position;
    const yaw = eyes.rotation.y + (front ? Math.PI : 0);
    const pitch = T.MathUtils.clamp(eyes.rotation.x, -0.79, 0.81);
    const range = front ? Math.max(1.25, zoom * 0.42) : zoom * (1 - 0.48 * aim);
    distance += (range - distance) * (1 - Math.exp(-dt * 13));
    if (distance < 0.16) return eyes;
    const lateral = front ? 0 : Math.min(distance * 0.35, 0.91);
    const depth = distance * Math.cos(pitch);
    desired.set(
      Math.sin(yaw) * depth + Math.cos(yaw) * lateral,
      front ? 0.09 : 0.24 + distance * (0.152 - Math.sin(pitch)),
      Math.cos(yaw) * depth - Math.sin(yaw) * lateral,
    );
    const count = Math.ceil(desired.length() / 0.115);
    let fraction = 0;
    for (let n = 1; n <= count; n++) {
      probe.copy(origin).addScaledVector(desired, n / count);
      if (probe.y < 0.24 || probe.y > 4.36 || !clear(probe.x, probe.z, 0.24))
        break;
      fraction = n / count;
    }
    if (distance * fraction < 0.78) return eyes;
    camera.position.copy(origin).addScaledVector(desired, fraction);
    if (front) focus.set(origin.x, origin.y - 0.134, origin.z);
    else {
      eyes.getWorldDirection(focus);
      focus.multiplyScalar(9).add(origin);
      focus.y -= 0.55 * (1 - aim);
    }
    camera.lookAt(focus);
    camera.aspect = eyes.aspect;
    const constrained = T.MathUtils.clamp(
      (3.1 - distance * fraction) / 1.3,
      0,
      1,
    );
    camera.fov = front ? 37 : eyes.fov + constrained * 24 * (1 - aim);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return camera;
  }
  return { update };
}
