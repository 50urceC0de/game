// Orthographic software rendering shared by WebGL and Canvas clients.
// Skin is the smooth union of rounded bone segments. Cache the flexion poses.
const poses = new Map<number, HTMLCanvasElement>();
const density = 2,
  W = 288,
  H = 328,
  originX = 65,
  originY = 18;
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
      Math.floor((Math.min(x, b[0]) - m + originX) * density),
    );
    const right = Math.min(
      W - 2,
      Math.ceil((Math.max(x, b[0]) + m + originX) * density),
    );
    const top = Math.max(1, Math.floor((Math.min(y, b[1]) - m + originY) * density));
    const bottom = Math.min(
      H - 2,
      Math.ceil((Math.max(y, b[1]) + m + originY) * density),
    );
    for (let j = top; j <= bottom; j++)
      for (let i = left; i <= right; i++) {
        const u = i / density - originX - x,
          v = j / density - originY - y;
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
  // Back of one hand. The middle fingertip stays under the marble as
  // the finger loads, with the knuckles rising rather than sliding back.
  const row = [
    [-18, 64, 28, 9.2], [0, 61, 32, 9.4],
    [17, 65, 30, 8.6], [32, 72, 26, 7.5],
  ];
  chain([[4, 104, 24, 21], [6, 84, 23, 25]], 9);
  row.forEach(([x, y, z, r], i) => {
    chain([[-9 + i * 9, 108, 23, 13],
      [x * 0.84, 84, 26, 12.5], [x, y, z, r]], 8);
  });
  // Opposing ground contacts, with the index tucked under the palm.
  const thumb = [[-11, 95, 17, 16], [-25, 86, 16, 13],
    [-35, 78, 10, 10], [-48, 72, 8, 8]];
  chain(thumb, 5);
  chain([row[0], [-24, 53, 19, 8.6], [-26, 55, 10, 7.7],
    [-21, 65, 7, 7]], 3);
  chain([row[2], [20, 57, 20, 8], [19, 56, 12, 7], [15, 65, 7, 6.7]], 3);
  const outer = [row[3], [45, 53, 25, 6.8], [54, 39, 24, 6], [61, 28, 23, 5.7]];
  chain(outer, 3);
  const tip = [0, 0, 34, 7.2];
  const dip = [0, 15, 34 + flex * 6, 7.2];
  const pip = [1 + flex * 3, 34, 36 + flex * 11, 8];
  chain([tip, dip, pip, row[1]], 3);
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
    im.data[4 * k + 1] = 135 * f + spec * 32 + grain;
    im.data[4 * k + 2] = 94 * f + spec * 31 + grain;
    im.data[4 * k + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  ctx.scale(density, density);
  ctx.translate(originX, originY);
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
  for (const finger of [thumb, outer, [row[1], pip, dip, tip]]) {
    const [x, y, , r] = finger[3];
    const dx = x - finger[2][0], dy = y - finger[2][1];
    const angle = Math.atan2(dx, -dy);
    nail(x - Math.sin(angle) * 1.5, y + Math.cos(angle) * 1.5,
      angle, r * 0.63, r * 0.67);
    for (let j = 1; j <= 2; j++) {
      const [u, v] = finger[j];
      ctx.save();
      ctx.translate(u, v);
      ctx.rotate(Math.atan2(finger[j+1][0]-finger[j-1][0], finger[j-1][1]-finger[j+1][1]));
      for (const offset of [-0.8, 0.8]) {
        ctx.beginPath();
        ctx.moveTo(-3.5, offset);
        ctx.quadraticCurveTo(0, offset + 1.5, 3.5, offset);
        ctx.strokeStyle = "#71311c70";
        ctx.lineWidth = 0.55;
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  // Thin gold band on the shooting finger.
  ctx.save();
  ctx.translate(0.5 + flex, 47);
  ctx.rotate(-0.04 - flex * 0.07);
  const gold = ctx.createLinearGradient(-9, 0, 9, 0);
  ["#6c3713", "#ffdd73", "#fff7c2", "#cb8725", "#89480c", "#ffd66c"]
    .forEach((color, i) => gold.addColorStop(i / 5, color));
  ctx.beginPath();
  ctx.moveTo(-9, 0);
  ctx.quadraticCurveTo(0, 4, 9, 0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = gold;
  ctx.stroke();
  ctx.restore();
  poses.set(frame, c);
  return c;
}
export function drawHand(ctx, x, y, radius, rotation, power, retreat = 0) {
  if (retreat >= 1) return;
  const hand = pose(Math.round(power * 12));
  // Keep the heel in frame when aiming away from a nearby screen edge.
  const w = ctx.canvas.clientWidth, h = ctx.canvas.clientHeight;
  const dx = -Math.sin(rotation), dy = Math.cos(rotation);
  const room = Math.min(dx > 0 ? (w-x)/dx : dx < 0 ? -x/dx : Infinity,
    dy > 0 ? (h-y)/dy : dy < 0 ? -y/dy : Infinity);
  const scale = Math.min(1.35, Math.max(0.52, radius / 10),
    Math.max(0.42, (room - radius - 4) / 134));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.translate(0, radius + scale * 2);
  ctx.scale(scale, scale);
  ctx.globalAlpha = 1 - retreat;
  // Short contact shadow directly under the braced thumb.
  ctx.save();
  ctx.translate(-48, 72);
  ctx.scale(1, 0.8);
  const shade = ctx.createRadialGradient(0, 0, 4, 0, 0, 15);
  shade.addColorStop(0, "#451f0bb0");
  shade.addColorStop(1, "#451f0b00");
  ctx.fillStyle = shade;
  ctx.fillRect(-15, -15, 30, 30);
  ctx.restore();
  ctx.shadowColor = "#36180788";
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 6;
  ctx.shadowBlur = 7;
  ctx.drawImage(hand, -originX, -originY, W / density, H / density);
  ctx.restore();
}

