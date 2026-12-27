import { step, damping, braking, launch } from "./positioning.js";
import R from "@dimforge/rapier3d-compat";
const ready = R.init();
export function round(n) {
  const count = n * 20,
    r = Math.max(0.55, 0.086 * Math.sqrt(count));
  return {
    n,
    r,
    turn: 0,
    rev: 0,
    players: [],
    balls: Array.from({ length: count }, (_, i) => {
      const a = i * 2.399963,
        d = 0.078 * Math.sqrt(i);
      return [d * Math.sin(a), d * Math.cos(a)];
    }),
  };
}

export async function shoot(s, seat, angle, power) {
  if (
    s.turn !== seat ||
    s.players.length !== s.n ||
    seat < 0 ||
    !(
      Number.isFinite(angle) &&
      Math.abs(angle) <= Math.PI &&
      Number.isFinite(power) &&
      power >= 0.05 &&
      power <= 1
    )
  )
    throw Error("Invalid shot");
  await ready;
  const w = new R.World({ x: 0, y: 0, z: 0 });
  try {
    w.timestep = step;
    const p = s.players[seat],
      [x, z] = p.pos,
      dir = Math.atan2(-x, -z) + angle;
    const bodies = [...s.balls, p.pos].map(([x, z]) => {
      const b = w.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(x, 0, z)
          .setLinearDamping(damping)
          .setCcdEnabled(true),
      );
      w.createCollider(
        R.ColliderDesc.ball(0.034).setRestitution(0.84).setFriction(0.19),
        b,
      );
      return b;
    });
    bodies.at(-1).setLinvel(
      {
        x: Math.sin(dir) * power * launch,
        y: 0,
        z: Math.cos(dir) * power * launch,
      },
      true,
    );
    const positions = () =>
      bodies.map((b) => {
        const { x, z } = b.translation();
        return [x, z];
      });
    const frames = [positions()];
    for (let i = 1; i <= 720; i++) {
      w.step();
      let moving = false;
      for (const b of bodies) {
        const { x, z } = b.linvel(),
          speed = Math.hypot(x, z);
        if (!speed) continue;
        const k = Math.max(0, 1 - braking / speed);
        b.setLinvel({ x: x * k, y: 0, z: z * k }, true);
        if (k) moving = true;
      }
      if (i % 6 === 0 || !moving) frames.push(positions());
      if (!moving) break;
    }
    s.shooter = seat;
    s.shotAngle = angle;
    s.shotPower = power;
    s.frames = frames;
    settle(s, frames.at(-1).slice(0, -1), frames.at(-1).at(-1));
    s.until = Date.now() + 120 + frames.length * 50;
  } finally {
    w.free();
  }
}
export function settle(s, balls, pos) {
  const p = s.players[s.turn];
  p.pos = pos;
  const inside = ([x, z]) => Math.hypot(x, z) <= s.r;
  s.balls = balls.filter(inside);
  const gain = balls.length - s.balls.length;
  p.wallet += gain;
  p.out = inside(pos);
  s.note = p.name + " +" + gain + (p.out ? " · OUT" : "");
  const active = s.players.filter((q) => !q.out);
  if (active.length === 1) {
    active[0].wallet += s.balls.length;
    s.note += " · " + active[0].name + " +" + s.balls.length + " remaining";
    s.balls = [];
  }
  if (!s.balls.length) s.turn = -1;
  else if (!gain || p.out) {
    do {
      s.turn = (s.turn + 1) % s.n;
    } while (s.players[s.turn].out);
  }
}
