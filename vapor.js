import * as T from "three";
import { softDisc } from "./atmosphere.js";

export function vapor(scene) {
  const capacity = 166;
  const particles = Array.from({ length: capacity }, () => ({
    life: 0,
    p: new T.Vector3(),
    v: new T.Vector3(),
    color: new T.Color(),
  }));
  const g = new T.BufferGeometry();
  function attribute(name, dim) {
    const a = new T.BufferAttribute(
      new Float32Array(capacity * dim),
      dim,
    ).setUsage(T.DynamicDrawUsage);
    g.setAttribute(name, a);
    return a;
  }
  const xyz = attribute("position", 3),
    tint = attribute("tint", 3),
    radius = attribute("radius", 1);
  const mist = softDisc("#ffffff", [
    [0, "ff"],
    [0.22, "ae"],
    [0.43, "55"],
    [0.68, "1b"],
    [1, "00"],
  ]);
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { mist: { value: mist }, screenH: { value: innerHeight } },
    vertexShader: `
      attribute vec3 tint;
      attribute float radius;
      uniform float screenH;
      varying vec3 color;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        color=tint*smoothstep(.12,.84,-p.z);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(radius*screenH*projectionMatrix[1][1]/max(.5,-p.z),1.,431.);
      }
    `,
    fragmentShader: `
      varying vec3 color;
      uniform sampler2D mist;
      void main(){gl_FragColor=vec4(color,texture2D(mist,gl_PointCoord).a);}
    `,
  });
  const clouds = new T.Points(g, m);
  clouds.frustumCulled = false;
  clouds.visible = false;
  clouds.renderOrder = 3;
  m.addEventListener("dispose", () => mist.dispose());
  scene.add(clouds);
  let next = 0;
  function emit(point, axis, mode) {
    const jet = mode === "ice",
      spark = mode === "spark",
      burst = mode === "rupture";
    const count = jet ? 1 : spark ? 2 : burst ? 16 : 5;
    for (let n = 0; n < count; n++) {
      const a = particles[next++ % capacity];
      a.p.copy(point);
      a.v
        .randomDirection()
        .multiplyScalar(
          (0.4 + Math.random()) * (jet ? 0.26 : burst ? 1.22 : 0.67),
        );
      a.v.addScaledVector(axis, jet ? 1.32 + Math.random() * 1.64 : -0.43);
      a.v.y += spark ? 0.31 : 0.71;
      a.life = a.max = jet
        ? 1.64 + Math.random() * 0.87
        : spark
          ? 0.34
          : 0.61 + Math.random() * 0.73;
      a.color.setHex(
        jet ? 0xbde6ff : spark ? 0xffad5e : n % 2 ? 0xb5f459 : 0x91b14f,
      );
      a.brightness = jet ? 0.15 : spark ? 0.42 : burst ? 0.19 : 0.235;
      a.radius = jet ? 0.96 : spark ? 0.36 : 0.59;
      a.jet = jet;
    }
  }
  function update(dt) {
    let i = 0;
    m.uniforms.screenH.value = innerHeight;
    for (const a of particles) {
      a.life -= dt;
      if (a.life <= 0) continue;
      const u = 1 - a.life / a.max;
      a.p.addScaledVector(a.v, dt);
      a.v.multiplyScalar(Math.exp(-dt * (a.jet ? 0.31 : 1.92)));
      a.v.x += dt * (a.jet ? 0.92 : 0.5);
      a.v.y += dt * 0.34;
      const b =
        a.brightness * (1 - u) ** 1.56 * (a.jet ? Math.min(1, u * 9) : 1);
      xyz.setXYZ(i, a.p.x, a.p.y, a.p.z);
      radius.setX(i, a.radius * (0.34 + u * 1.71));
      tint.setXYZ(i, b * a.color.r, b * a.color.g, b * a.color.b);
      i++;
    }
    clouds.visible = i > 0;
    g.setDrawRange(0, i);
    if (i) xyz.needsUpdate = tint.needsUpdate = radius.needsUpdate = true;
  }
  return { emit, update };
}
