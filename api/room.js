import {matchAudio} from '../matchAudio.js'
import {validateGear,modelIds,resolveLook} from "../gear.js"
import {fightRoom} from "../fightRoom.js"
import {launch,race} from "../boats.js"
import {startGilli,playGilli,resolveGilli,leaveGilli} from "../gilli.js";
import { advance, fly, launchKites } from "../kite.js";
import { placeStarters } from "../positioning.js";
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
  if(Array.isArray(state.players)&&state.game!=='fight')matchAudio(state,Date.now())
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
export async function action(body) {
  let {
  op,
  code,
  token,
  name,
  n,
  game, x, y, mode, serial,
  ground = 0,
  rev,
  angle,
  power,
  }=body
  if (typeof token !== "string" || token.length < 24)
    throw Error("Missing guest ID");
  const key = createHash("sha256").update(token).digest("hex");
  if(typeof op==="string"&&op.startsWith("fight")){
    if(op==="fightCreate")code=randomBytes(4).toString("hex").toUpperCase()
    if(!/^[A-F0-9]{8}$/.test(code))throw Error("Invalid code")
    return fightRoom(body,key,code,load,save)
  }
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
    s.ground = ground; s.lobby=true;
    if(game==="boat"||game==="cycle") launch(s,Date.now(),game);
    if(game==="gilli") startGilli(s);
    if(game==="kite") launchKites(s);
  }
  if (!s||s.game==="fight") throw Error("Room not found");
  // Older rooms put every unplayed shooter on the same starting point.
  if (!s.spread && !create) {
    const old = s.players.map((p) => p.pos);
    placeStarters(s);
    old.forEach(([x, z], i) => {
      if (x !== 0 || z !== s.r + 0.45) s.players[i].pos = [x, z];
    });
  }
  let seat = s.players.findIndex((p) => p.key === key);
  if (op === "resume" && seat < 0) return { joined: false };
  if (s.players[seat]?.left) throw Error("You left this round");
  if(s.lobby&&['shoot','again'].includes(op))throw Error('Wait for the host to start')
  if(seat>=0&&['ready','start'].includes(op)){
    if(!s.lobby)throw Error('Match already started')
    if(op==='ready'){
      validateGear(body.asset,ground)
      if(body.look!==undefined&&!modelIds.includes(body.look))throw Error('Choose a character')
      Object.assign(s.players[seat],{look:resolveLook(body.look,seat),asset:body.asset,soil:ground,confirmed:body.confirmed===true})
    }else{
      if(seat!==0)throw Error('Host only')
      if(s.players.length!==s.n||s.players.some(p=>!p.confirmed))throw Error('Waiting for players')
      s.lobby=false
      if(s.game==='boat'||s.game==='cycle')launch(s,Date.now())
      if(s.game==='kite')launchKites(s)
      if(s.game==='gilli')startGilli(s)
    }
    await save(code,s,false)
  }
  if(!s.lobby && seat>=0 && (s.game==="boat"||s.game==="cycle") && ["resume","sync","shoot"].includes(op)){
    const turn=s.turn
    race(s,seat,op==="shoot"?x:null,serial,Date.now())
    if(turn!==s.turn||op==="shoot")await save(code,s,false)
    if(op==="shoot")op="resume"
  }
  if(!s.lobby && seat>=0 && s.game==="gilli" && (op==="sync"||op==="resume"||op==="shoot")){
    const now=Date.now()
    const ended=resolveGilli(s,now)
    if(!ended&&op==="shoot")playGilli(s,seat,{mode,x,y,serial},now)
    if(ended||op==="shoot")await save(code,s,false)
    if(op==="shoot")op="resume"
  }
  if(!s.lobby && seat>=0 && s.game==="kite" && s.players.length===s.n && s.turn>=0){
    const before=s.clock
    advance(s,Date.now())
    if(op==="shoot"){
      if(s.turn>=0&&!s.players[seat].out) fly(s,seat,x,y,mode)
      await save(code,s,false)
      op="resume"
    } else if(op!=="leave"&&op!=="again"&&(!before||s.turn<0||s.clock-before>=3000||s.audioMark?.values.some((v,i)=>v>s.players[i].lives))){
      await save(code,s,false)
    }
  }
  if (seat < 0) {
    if (!create && op !== "join") throw Error("Join room first");
    if (s.players.length >= s.n) throw Error("Room full");
    if (typeof name !== "string" || !name.trim() || name.length > 18)
      throw Error("Enter a name");
    seat = s.players.length;
    s.players.push({
      name: name.trim(),confirmed:false,
      ...(s.game==="gilli"?{catches:0}:{}),
      key,
      wallet: 0,
      pos: [0, s.r + 0.45],
      out: false,
    });
    placeStarters(s);
    if(!s.lobby){if(s.game==="boat"||s.game==="cycle")launch(s,Date.now());if(s.game==="kite")launchKites(s)}
    await save(code, s, create);
  } else if (op === "leave") {
    if (s.lobby||s.players.length < s.n) {
      s.players.splice(seat, 1);
      placeStarters(s);
    } else if((s.game==="boat"||s.game==="cycle")){
      s.players[seat].left=true
      race(s,seat,null,null,Date.now())
    } else if(s.game==="gilli"){
      leaveGilli(s,seat)
    } else {
      const player = s.players[seat];
      player.left = true;
      player.out = true;
      s.flight = null;
      s.frames = null;
      s.until = 0;
      s.note = player.name + " left";
      const active = s.players.filter((p) => !p.out);
      if (s.turn >= 0 && active.length === 1) {
        active[0].wallet += s.balls.length;
        s.note += " · " + active[0].name + " +" + s.balls.length + " remaining";
        s.balls = [];
        s.turn = -1;
      } else if (s.turn === seat) {
        do {
          s.turn = (s.turn + 1) % s.n;
        } while (s.players[s.turn].out);
      }
    }
    await save(code, s, false);
    return { left: true };
  } else if (op === "shoot" || op === "again") {
    if (rev !== s.rev || Date.now() < s.until)
      throw Error("Wait for latest turn");
    if(op==="shoot" && s.game==="kite") fly(s,seat,x,y);
    else if (op === "shoot") await shoot(s, seat, angle, power);
    else {
      if (seat !== s.players.findIndex((p) => !p.left) || s.turn !== -1)
        throw Error("Host only");
      seat = 0;
      Object.assign(
        s,
        round(Math.max(2, s.players.filter((p) => !p.left).length)),
        {
          rev,
          frames: null,
          note: "",
          players: s.players
            .filter((p) => !p.left)
            .map(({ key, name, asset, soil, look }) => ({
              asset,soil,look,confirmed:false,
              name,
              key,
              pos: [0, s.r + 0.45],
              out: false,
              wallet: 0,
            })),
        },
      );
    }
    if (op === "again") { s.lobby=true;placeStarters(s); if(s.game==="gilli") startGilli(s); if((s.game==="boat"||s.game==="cycle")) launch(s,Date.now()); if(s.game==="kite") launchKites(s); }
    await save(code, s, false);
  } else if (op === "sync" && rev === s.rev) return { same: true };
  return {
    ...s,
    serverTime:Date.now(),
    frames: op === "resume" ? null : s.frames,
    code,
    seat,
    players: s.players.map(({ key, ...p }) => p),
  };
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  try {
    for(let attempt=0;;attempt++){
      try {return res.json(await action(req.body))}
      catch(e){
        if(attempt>=3||!["ready","join","shoot","sync","fightReady","fightJoin","fightSignal","fightLeave","fightStart"].includes(req.body.op)||!e.message.includes("Refresh room"))throw e
      }
    }
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}


