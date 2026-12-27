// Values shared by the server simulation and the free-roll guide.
export const step = 1 / 120,
  damping = 0.68,
  braking = 0.006,
  launch = 6;
export function range(power) {
  let speed = power * launch,
    distance = 0;
  for (let i = 0; i < 720 && speed > 0; i++) {
    distance += speed * step;
    speed = speed / (1 + damping * step) - braking;
  }
  return distance;
}
export function placeStarters(s) {
  s.players.forEach((p, i) => {
    const a = (2 * Math.PI * i) / s.n;
    p.pos = [Math.sin(a) * (s.r + 0.45), Math.cos(a) * (s.r + 0.45)];
  });
  s.spread = true;
}
