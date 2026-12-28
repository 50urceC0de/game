import {startRoom} from './roomFixture.js'
import test from "node:test";
import assert from "node:assert/strict";
import { action } from "./api/room.js";
import { round, settle } from "./engine.js";
test("room access, turn ownership, stale shot, synchronized wallets", async () => {
  const a = { name: "A", token: "a".repeat(32) },
    b = { name: "B", token: "b".repeat(32) };
  const { code } = await action({ ...a, n: 2, op: "create" });
  await action({ ...b, code, op: "join" });
  const r = await startRoom(code,[a.token,b.token]);
  assert.equal(r.players[0].key, undefined);
  const shot = { code, op: "shoot", angle: 0.2, power: 0.7, rev: r.rev };
  await assert.rejects(action({ ...b, ...shot }));
  const end = await action({ ...a, ...shot });
  await assert.rejects(action({ ...a, ...shot }));
  const other = await action({ ...b, code, op: "sync" });
  assert.deepEqual(other.players, end.players);
  assert.deepEqual(other.frames, end.frames);
  assert.equal(end.turn, -1);
  assert.equal(
    end.players.reduce((n, p) => n + p.wallet, 0),
    40,
  );
});
test("three captures keep turn, miss changes turn", () => {
  const s = round(2);
  s.players = [{ wallet: 0 }, { wallet: 0 }];
  settle(s, [...s.balls.slice(3), [1, 0], [2, 0], [3, 0]], [0, 1]);
  assert.equal(s.balls.length, 37);
  assert.equal(s.players[0].wallet, 3);
  assert.equal(s.turn, 0);
  settle(s, s.balls, [0, 1]);
  assert.equal(s.turn, 1);
});
test("ten seats, two hundred marbles, no lost inventory", async () => {
  const { code } = await action({
    op: "create",
    name: "Host",
    n: 10,
    token: "h".repeat(32),
  });
  for (let i = 1; i < 10; i++)
    await action({
      op: "join",
      code,
      name: String(i),
      token: String(i).repeat(32),
    });
  const {rev}=await startRoom(code,Array.from({length:10},(_,i)=>(i?String(i):"h").repeat(32)))
  const s = await action({
    op: "shoot",
    token: "h".repeat(32),
    code,
    rev,
    angle: 0,
    power: 0.8,
  });
  assert.equal(
    s.balls.length + s.players.reduce((n, p) => n + p.wallet, 0),
    200,
  );
});
test("all seven host choices survive joins and sync", async () => {
  const host = { token: "host".repeat(8), name: "Host", op: "create", n: 2 };
  for (let ground = 0; ground < 7; ground++) {
    const { code } = await action({ ...host, ground });
    const guest = {
      token: "guest".repeat(6),
      code,
      name: "Guest",
      ground: (ground + 1) % 7,
    };
    assert.equal((await action({ ...guest, op: "join" })).ground, ground);
    assert.equal((await action({ ...host, code, op: "sync" })).ground, ground);
  }
  for (const ground of [-1, 7, 0.5, "2", null])
    await assert.rejects(action({ ...host, ground }), /Choose a ground/);
});
test("resume restores the same seat, exits transfer the turn and host", async () => {
  const call = (id, op, rest = {}) =>
    action({ name: id, token: id.repeat(32), op, ...rest });
  const { code } = await call("a", "create", { n: 3 });
  assert.deepEqual(await call("b", "resume", { code }), { joined: false });
  await call("b", "join", { code });
  await call("c", "join", { code });
  await startRoom(code,["a","b","c"].map(x=>x.repeat(32)))
  await call("a", "leave", { code });
  const r = await call("b", "resume", { code });
  assert.equal(r.turn, r.seat);
  assert.equal(r.frames, null);
  await assert.rejects(call("a", "resume", { code }));
  await call("c", "leave", { code });
  const end = await call("b", "sync", { code });
  assert.equal(end.turn, -1);
  assert.equal(end.players[1].wallet, 60);
  const lobby = await call("b", "again", { code, rev: end.rev });
  assert.equal(lobby.players.length, 1);
  assert.equal(lobby.seat, 0);
  await call("d", "join", { code });
  assert.equal((await call("b", "resume", { code })).players.length, 2);
});
test("leaving the lobby frees the seat", async () => {
  const host = { name: "h", token: "h".repeat(32) };
  const { code } = await action({ ...host, op: "create", n: 2 });
  await action({ ...host, code, op: "leave" });
  assert.deepEqual(await action({ ...host, code, op: "resume" }), {
    joined: false,
  });
});
import { range, placeStarters } from "./positioning.js";
import { shoot } from "./engine.js";
test("a soft positioning shot stays outside and remains the next launch point", async () => {
  const s = round(2);
  s.players = [{ wallet: 0 }, { wallet: 0 }];
  placeStarters(s);
  await shoot(s, 0, 0, 0.15);
  const parked = [...s.players[0].pos];
  assert.ok(parked[1] > s.r && parked[1] < s.r + 0.1);
  assert.ok(Math.abs(1 - parked[1] - range(0.15)) < 0.001);
  assert.equal(s.turn, 1);
  assert.equal(s.balls.length, 40);
  await shoot(s, 1, 0, 0.1);
  assert.equal(s.turn, 0);
  assert.deepEqual(s.players[0].pos, parked);
  await shoot(s, 0, 0, 0.06);
  assert.deepEqual(s.frames[0].at(-1), parked);
});
test("every seat has its own position across join and refresh", async () => {
  const host = { name: "host", token: "a".repeat(32) };
  const { code } = await action({ ...host, n: 10, op: "create" });
  for (let i = 1; i < 10; i++)
    await action({
      op: "join",
      name: String(i),
      token: String(i).repeat(32),
      code,
    });
  await startRoom(code,Array.from({length:10},(_,i)=>(i?String(i):"a").repeat(32)))
  const s = await action({ ...host, code, op: "resume" });
  assert.equal(new Set(s.players.map((p) => JSON.stringify(p.pos))).size, 10);
  const end = await action({
    ...host,
    op: "shoot",
    code,
    rev: s.rev,
    angle: 0,
    power: 0.15,
  });
  const other = await action({ op: "resume", code, token: "1".repeat(32) });
  assert.equal(other.shooter, 0);
  assert.deepEqual(other.players, end.players);
  assert.equal(other.turn, 1);
});
