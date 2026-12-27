import { grounds } from "../grounds.js";
import { randomBytes, createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { round, shoot } from "../engine.js";
const local = new Map();
const db =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
      )
    : null;
async function load(code) {
  if (!db) {
    if (process.env.VERCEL) throw Error("Database not configured");
    return structuredClone(local.get(code));
  }
  const { data, error } = await db
    .from("nostalgia_rooms")
    .select("state")
    .eq("code", code)
    .maybeSingle();
  if (error) throw Error("Database unavailable");
  return data?.state;
}
async function save(code, state, create) {
  const rev = state.rev++;
  if (!db) {
    if (create ? local.has(code) : local.get(code)?.rev !== rev)
      throw Error("Refresh room");
    local.set(code, structuredClone(state));
    return;
  }
  const row = { code, state, revision: state.rev },
    table = db.from("nostalgia_rooms");
  const { data, error } = await (
    create
      ? table.insert(row)
      : table.update(row).eq("code", code).eq("revision", rev)
  ).select("revision");
  if (error || !data.length) throw Error("Could not save. Refresh room");
}
export async function action({
  op,
  code,
  token,
  name,
  n,
  ground = 0,
  rev,
  angle,
  power,
}) {
  if (typeof token !== "string" || token.length < 24)
    throw Error("Missing guest ID");
  const key = createHash("sha256").update(token).digest("hex");
  const create = op === "create";
  if (!db && process.env.VERCEL) throw Error("Database not configured");
  if (create) code = randomBytes(4).toString("hex").toUpperCase();
  if (
    !/^[A-F0-9]{8}$/.test(code) ||
    (create && !(Number.isInteger(n) && n >= 2 && n <= 10))
  )
    throw Error("Check room settings");
  const s = create ? round(n) : await load(code);
  if (create) {
    if (!Number.isInteger(ground) || ground < 0 || ground >= grounds.length)
      throw Error("Choose a ground");
    s.ground = ground;
  }
  if (!s) throw Error("Room not found");
  let seat = s.players.findIndex((p) => p.key === key);
  if (seat < 0) {
    if (!create && op !== "join") throw Error("Join room first");
    if (s.players.length >= s.n) throw Error("Room full");
    if (typeof name !== "string" || !name.trim() || name.length > 18)
      throw Error("Enter a name");
    seat = s.players.length;
    s.players.push({
      name: name.trim(),
      key,
      wallet: 0,
      pos: [0, s.r + 0.45],
      out: false,
    });
    await save(code, s, create);
  } else if (op === "shoot" || op === "again") {
    if (rev !== s.rev || Date.now() < s.until)
      throw Error("Wait for latest turn");
    if (op === "shoot") await shoot(s, seat, angle, power);
    else {
      if (seat !== 0 || s.turn !== -1) throw Error("Host only");
      Object.assign(s, round(s.n), {
        rev,
        frames: null,
        note: "",
        players: s.players.map(({ key, name }) => ({
          name,
          key,
          pos: [0, s.r + 0.45],
          out: false,
          wallet: 0,
        })),
      });
    }
    await save(code, s, false);
  } else if (op === "sync" && rev === s.rev) return { same: true };
  return { ...s, code, seat, players: s.players.map(({ key, ...p }) => p) };
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  try {
    res.json(await action(req.body));
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}
