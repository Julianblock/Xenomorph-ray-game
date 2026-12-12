import * as T from "three";

// The two cranial chambers taper to separate blades behind the skull.
function chamber(side, long) {
  const g = new T.SphereGeometry(1, 40, 26);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const f = (1 - z) * 0.5;
    const breadth = 1.24 - f * 0.56;
    const w = Math.max(0, 1 - z * z) ** 0.42;
    const flare = 0.13 * w * breadth + 0.25 * f * f * f;
    pos.setXYZ(
      i,
      side * flare + x * 0.153 * breadth,
      0.094 + Math.sin(f * 2.85) * 0.082 + 0.18 * f * f + y * 0.244 * breadth,
      0.55 - f * long,
    );
  }
  g.computeVertexNormals();
  return g;
}

export function resonator(
  head,
  kind,
  { lump, curve, link, cone, V, crown, carapace, tendon, black, bone, shell },
) {
  const jaw = new T.Group();
  jaw.name = "jaw";
  head.add(jaw);
  jaw.position.set(0, -0.079, 0.067);
  lump(head, 0, 0.064, 0.109, 0.235, 0.238, 0.349, carapace);
  lump(head, 0, -0.037, 0.248, 0.157, 0.152, 0.207, black);
  lump(head, 0, -0.018, 0.416, 0.16, 0.065, 0.131, tendon);
  lump(jaw, 0, -0.113, 0.257, 0.146, 0.052, 0.195, carapace, 0.09);
  lump(jaw, 0, -0.085, 0.327, 0.104, 0.04, 0.104, shell);
  const length = kind === "runner" ? 1.41 : kind === "brute" ? 1.86 : 1.65;
  for (const s of [-1, 1]) {
    head.add(new T.Mesh(chamber(s, length), crown));
    // A raised rim follows the crest into the ventral gill folds.
    curve(
      head,
      [
        V(s * 0.104, 0.025, 0.483),
        V(s * 0.232, 0.032, 0.34),
        V(s * 0.292, 0.056, 0.049),
        V(s * 0.281, 0.09, -0.351),
        V(s * 0.224, 0.194, 0.65 - length),
      ],
      0.018,
      shell,
    );
    for (let n = 0; n < 9; n++) {
      const f = n / 8,
        z = 0.249 - f * 0.82,
        a = s * (0.19 + 0.044 * Math.sin(Math.PI * f) - 0.038 * f);
      curve(
        head,
        [
          V(a * 0.64, -0.125 + 0.19 * f, z - 0.107),
          V(a, -0.061 + 0.177 * f, z - 0.027),
          V(a * 1.08, 0.065 + 0.101 * f, z + 0.018),
        ],
        0.021,
        tendon,
      );
    }
    curve(
      head,
      [
        V(s * 0.156, -0.112, 0.412),
        V(s * 0.197, -0.044, 0.311),
        V(s * 0.227, 0.041, 0.152),
      ],
      0.036,
      carapace,
    );
    curve(
      jaw,
      [
        V(s * 0.12, -0.103, 0.391),
        V(s * 0.193, -0.052, 0.212),
        V(s * 0.181, 0.061, 0.044),
      ],
      0.036,
      shell,
    );
    for (let i = 0; i < 6; i++) {
      const f = i / 5,
        x = s * (0.014 + f * 0.114),
        z = 0.538 - 0.068 * f * f;
      link(
        head,
        V(x, -0.041, z - 0.013),
        V(x * 0.94, -(i === 4 ? 0.185 : 0.123 - 0.026 * f), z + 0.009),
        0.0165,
        bone,
        cone,
      );
      link(
        jaw,
        V(x, -0.126, z - 0.084),
        V(x * 0.91, -0.054 - (i === 3 ? -0.028 : 0), z - 0.066),
        0.015,
        bone,
        cone,
      );
    }
    // Paired, backward-curving sensory tines under the hinges.
    curve(
      head,
      [
        V(s * 0.176, -0.063, 0.146),
        V(s * 0.215, -0.153, 0.042),
        V(s * 0.194, -0.111, -0.142),
        V(s * 0.134, 0.091, -0.332),
      ],
      0.029,
      carapace,
    );
    curve(
      head,
      [
        V(s * 0.128, -0.183, 0.152),
        V(s * 0.198, -0.113, -0.14),
        V(s * 0.21, 0.095, -0.46),
      ],
      0.015,
      tendon,
    );
  }
}
