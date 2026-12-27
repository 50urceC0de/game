// Orthographic software rendering shared by WebGL and Canvas clients.
// Skin is the smooth union of rounded bone segments. Cache the flexion poses.
const poses = new Map<number, HTMLCanvasElement>();
const density = 2,
  W = 320,
  H = 420;
function pose(frame: number) {
  const cached = poses.get(frame);
  if (cached) return cached;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const depth = new Float32Array(W * H).fill(-100);
  const flex = frame / 12;
  function bone(a: number[], b: number[], blend = 3) {
    const [x, y, z, r] = a,
      dx = b[0] - x,
      dy = b[1] - y,
      dz = b[2] - z,
      dr = b[3] - r;
    const length = dx * dx + dy * dy + dz * dz || 1;
    const m = Math.max(r, b[3]);
    const left = Math.max(
      1,
      Math.floor((Math.min(x, b[0]) - m + 52) * density),
    );
    const right = Math.min(
      W - 2,
      Math.ceil((Math.max(x, b[0]) + m + 52) * density),
    );
    const top = Math.max(1, Math.floor((Math.min(y, b[1]) - m + 18) * density));
    const bottom = Math.min(
      H - 2,
      Math.ceil((Math.max(y, b[1]) + m + 18) * density),
    );
    for (let j = top; j <= bottom; j++)
      for (let i = left; i <= right; i++) {
        const u = i / density - 52 - x,
          v = j / density - 18 - y;
        // Solve the upper surface of a swept sphere along the bone.
        const dot = u * dx + v * dy + r * dr;
        const den = Math.max(0.001, length - dz * dz - dr * dr);
        const axis = dot / den;
        const t = Math.min(
          1,
          Math.max(
            0,
            axis +
              dz *
                Math.sqrt(
                  Math.max(0, r * r - u * u - v * v + dot * axis) /
                    (den * (den + dz * dz)),
                ),
          ),
        );
        const q = (r + dr * t) ** 2 - (u - dx * t) ** 2 - (v - dy * t) ** 2;
        if (q < 0) continue;
        const h = z + dz * t + Math.sqrt(q),
          k = j * W + i,
          old = depth[k];
        depth[k] =
          Math.max(h, old) +
          Math.max(0, blend - Math.abs(h - old)) ** 2 / (4 * blend);
      }
  }
  function chain(points: number[][], blend = 3) {
    for (let i = 1; i < points.length; i++)
      bone(points[i - 1], points[i], blend);
  }
  // Wrist, then metacarpals and the three folded fingers.
  chain(
    [
      [19, 210, 18, 28],
      [17, 124, 19, 21],
      [16, 99, 21, 23],
      [17, 82, 24, 23],
    ],
    9,
  );
  const row = [
    [7, 61, 32, 9],
    [24, 61, 33, 9],
    [40, 66, 31, 8.5],
    [54, 75, 26, 7.5],
  ];
  row.forEach(([x, y, z, r], i) => {
    chain(
      [
        [10 + i * 6, 119, 22, 13],
        [x * 0.82 + 2, 89, 26, 13],
        [x, y, z, r],
      ],
      7,
    );
    if (i)
      chain(
        [
          [x - 3, y + 6, 10, r * 0.76],
          [x + 2, y - 14, 14, r * 0.88],
          [x + 3, y - 18, 25, r],
          [x, y, z, r],
        ],
        2,
      );
  });
  // Thumb braced beside the finger. Index bends at the middle and distal joints.
  chain(
    [
      [5, 99, 16, 16],
      [-9, 79, 17, 13],
      [-15, 58, 15, 10],
      [-13, 39, 11, 9],
      [-10, 31, 10, 8],
    ],
    5,
  );
  const tip = [-1 + flex * 3, flex * 14, 8 + flex * 3, 7.6];
  const dip = [-1 + flex * 3, 15 + flex * 10, 12 + flex * 11, 7.3];
  const pip = [1 + flex * 4, 34 + flex * 3, 25 + flex * 10, 8.3];
  chain([tip, dip, pip, row[0]], 2);
  const im = ctx.createImageData(W, H);
  for (let k = W; k < depth.length - W; k++) {
    const h = depth[k];
    if (h < -50) continue;
    const nx = depth[k - 1] - depth[k + 1],
      ny = depth[k - W] - depth[k + W];
    const n = Math.sqrt(1 + nx * nx + ny * ny);
    const light = Math.max(0, (0.79 - 0.42 * nx - 0.44 * ny) / n);
    const spec = Math.pow(Math.max(0, (0.94 - 0.22 * nx - 0.25 * ny) / n), 18);
    const grain = ((Math.imul(k, 16807) ^ Math.imul(k, 151)) & 127) / 16 - 4;
    const f = 0.52 + 0.52 * light + 0.002 * h;
    im.data[4 * k] = 202 * f + spec * 25 + grain;
    im.data[4 * k + 1] = 119 * f + spec * 32 + grain;
    im.data[4 * k + 2] = 76 * f + spec * 31 + grain;
    im.data[4 * k + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  ctx.scale(density, density);
  ctx.translate(52, 18);
  function nail(x, y, angle, w, h) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const tint = ctx.createLinearGradient(-w, 0, w, 0);
    tint.addColorStop(0, "#c98565");
    tint.addColorStop(0.35, "#ffc9a9");
    tint.addColorStop(1, "#bb6850");
    ctx.beginPath();
    ctx.roundRect(-w, -h, w * 2, h * 2, [2, 2, 4, 4]);
    ctx.fillStyle = tint;
    ctx.fill();
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = "#84413099";
    ctx.stroke();
    ctx.fillStyle = "#ffebc98c";
    ctx.fillRect(-w + 0.8, -h + 0.5, 2 * w - 1.6, 1.3);
    ctx.restore();
  }
  nail(tip[0], tip[1] + 2, 0, 5, 5.7 - flex * 1.3);
  nail(-11, 32, 0.25, 5.8, 6);
  for (const [x, y] of [dip, pip, ...row]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 4 + i, y + i * 1.4);
      ctx.quadraticCurveTo(x, y + i * 1.4 + 1.6, x + 4, y + i * 1.4 - 0.4);
      ctx.strokeStyle = "#71311c69";
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
  }
  poses.set(frame, c);
  return c;
}
export function drawHand(ctx, x, y, radius, rotation, power, retreat = 0) {
  if (retreat >= 1) return;
  const hand = pose(Math.round(power * 12));
  const scale = Math.min(2, Math.max(0.78, radius / 8));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.translate(0, radius + scale * (9 + retreat * 65));
  ctx.rotate(-0.9);
  ctx.scale(scale, scale);
  ctx.globalAlpha = 1 - retreat;
  ctx.shadowColor = "#36180788";
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 6;
  ctx.shadowBlur = 7;
  ctx.drawImage(hand, -52, -18, W / density, H / density);
  ctx.restore();
}
