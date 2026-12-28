import {Boats} from "./Boats"
import {practiceBoats} from "./boats.js"
import {Gilli} from "./Gilli"
import {gilliPractice,practiceStep,practiceHit} from "./gilli.js"
import { Sky, Practice } from "./Sky";
import { grounds } from "./grounds.js";
import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { field } from "./field";
import "./style.css";
const token = (localStorage.guest ||= Array.from(
  crypto.getRandomValues(new Uint8Array(24)),
).join("-"));
const invite = new URLSearchParams(location.search).get("room") || "";
function GroundPicker({ ground, selectGround }) {
  return (
    <fieldset className="grounds">
      <legend>Ground · {grounds[ground][0]}</legend>
      <div>
        {grounds.map(([title, tint], i) => (
          <button
            key={title}
            title={title}
            aria-label={title}
            aria-pressed={ground === i}
            onClick={() => selectGround(i)}
            style={{ backgroundColor: tint }}
          >
            {ground === i ? "✓" : ""}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
function FullScreen() {
  const doc = document as any;
  const root = document.documentElement as any;
  const active = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement);
  const [expanded, update] = state(active);
  useEffect(() => {
    const sync = () => update(active());
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  const supported = request && (doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? true);
  function installHelp() {
    const browser = /CriOS/.test(navigator.userAgent) ? "Chrome" : "your browser";
    alert("To hide the browser bars, tap Share in " + browser +
      " → Add to Home Screen → Add. Keep Open as Web App on if shown. Launch the new icon before joining a game. An existing seat may stay in this tab.");
  }
  if (!expanded && !supported) {
    if (!ios || (navigator as any).standalone || matchMedia("(display-mode: standalone)").matches) return null;
    return <button type="button" onClick={installHelp}>App mode</button>;
  }
  async function toggleScreen() {
    try {
      if (active()) await (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
      else await request.call(root);
    } catch {
      if (ios && !active()) installHelp();
      else alert("Full screen was blocked. Try opening the game directly in your browser.");
    }
  }
  const label = expanded ? "Exit full screen" : "Full screen";
  return <button type="button" aria-label={label} title={label} onClick={toggleScreen}>
    <svg width="18" height="18" style={{verticalAlign:"middle"}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d={expanded ? "M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6" : "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"}/>
    </svg>
  </button>;
}
function App() {
  const [cycle,selectCycle]=state(new URLSearchParams(location.search).get("game")==="cycle")
  const [boat,selectBoat]=state(new URLSearchParams(location.search).get("game")==="boat")
  const [kite,pick]=state(new URLSearchParams(location.search).get("game")==="kite");
  const [gilli,selectGilli]=state(new URLSearchParams(location.search).get("game")==="gilli")
  const [practice,train]=state(false);
  const [resume, resuming] = state(!!invite);
  const [options, toggle] = state(false);
  const [soil, choose] = state<number | null>(null);
  const [fixed, lock] = state(() =>
    localStorage.camera === "fixed",
  );
  const [s, set] = state<any>(),
    [name, N] = state(""),
    [code, C] = state(invite),
    [n, M] = state(2),
    [ground, selectGround] = state(0),
    [err, E] = state(""),
    [busy, B] = state(false),
    [moving, F] = state(false),
    [aim, A] = state(0),
    [power, P] = state(0);
  const camera = useRef({
    zoom: 1,
    target: null as null | [number, number],
    redraw: null as null | (() => void),
  });
  const touches = useRef(new Map<number, [number, number]>());
  const pinch = useRef<any>(null);
  function gesture(el: HTMLElement) {
    const [a, b] = touches.current.values();
    const rect = el.getBoundingClientRect();
    const x = (a[0] + b[0]) / 2 - rect.left;
    const y = (a[1] + b[1]) / 2 - rect.top;
    const rotated = getComputedStyle(el).getPropertyValue("--rotated").trim() === "1";
    return {
      x: rotated ? y : x,
      y: rotated ? rect.width - x : y,
      distance: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])),
    };
  }
  function startGesture(el: HTMLElement) {
    pinch.current = {
      ...gesture(el),
      zoom: camera.current.zoom,
      pinX: parseFloat(el.style.getPropertyValue("--pin-x")) * el.clientWidth / 100,
      pinY: parseFloat(el.style.getPropertyValue("--pin-y")) * el.clientHeight / 100,
    };
  }
  function moveCamera(el: HTMLElement) {
    const from = pinch.current;
    if (!from) return;
    const to = gesture(el);
    const view = camera.current;
    view.zoom = from.zoom * (to.distance / from.distance);
    // Scale around the fingers and translate by their midpoint movement.
    const scale = view.zoom / from.zoom;
    view.target = [
      (to.x + (from.pinX - from.x) * scale) / el.clientWidth,
      (to.y + (from.pinY - from.y) * scale) / el.clientHeight,
    ];
    view.redraw?.();
  }
  function removeTouch(e) {
    if (!touches.current.delete(e.pointerId)) return;
    if (touches.current.size >= 2) startGesture(e.currentTarget);
    else pinch.current = null;
  }
  const guide = useRef<any>(null);
  const el = useRef(null),
    drag = useRef<any>(),
    latest = useRef(0);
  async function startCPU(){
    B(true)
    try {
      const {practiceRound}=await import("./kanchaCPU.js")
      E(""); choose(null); toggle(false); F(false)
      camera.current.zoom=1; camera.current.target=null
      set(practiceRound(n,ground,name))
    } catch(e){E(e.message)} finally {B(false)}
  }
  async function send(op, shot = {}) {
    if (op !== "sync") B(true);
    try {
      if(s?.local){
        if(op==="leave"){
          cancel(); toggle(false); F(false); choose(null); E(""); set(undefined)
          touches.current.clear(); pinch.current=null
          return
        }
        if((s.game==="boat"||s.game==="cycle")){if(op==="again")set(practiceBoats(n,name,s.game));return}
        if(s.game==="gilli"){
          if(op==="again")set(gilliPractice(n,name))
          if(op==="shoot")set(practiceHit(s,shot,Date.now()))
          E("");return
        }
        const cpu=await import("./kanchaCPU.js")
        if(op==="again"){
          F(false);set(cpu.practiceRound(s.n,soil??s.ground,name))
        }else if(op==="shoot"){
          const next=await cpu.takeShot(s,shot)
          set(next);F(true)
        }
        E("")
        return
      }
      const r = await fetch("/api/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op, game:cycle?"cycle":boat?"boat":gilli?"gilli":kite?"kite":"kancha",
          name,
          token,
          n,
          ground,
          code: s?.code || code,
          rev: s?.rev,
          ...shot,
        }),
      });
      const v = await r.json();
      if (v.joined === false) return;
      if (v.left) {
        location.replace("/");
        return;
      }
      if (v.error) {
        if (op === "resume" && v.error === "Join room first") return;
        if (
          op === "sync" &&
          (v.error === "Join room first" || v.error === "You left this round")
        ) {
          location.replace("/");
          return;
        }
        throw Error(v.error);
      }
      if (!v.same && v.rev > latest.current) {
        latest.current = v.rev;
        if (!s) {
          const stored = localStorage.getItem("soil:" + v.code);
          if (stored !== null && grounds[+stored]) choose(+stored);
        }
        if(v.game==="gilli"||v.game==="boat"||v.game==="cycle")v.offset=v.serverTime-Date.now()
        set(v);
        F(!!v.frames);
        history.replaceState(null, "", "?room=" + v.code + (v.game==="cycle"?"&game=cycle":v.game==="boat"?"&game=boat":v.game==="gilli"?"&game=gilli":v.game==="kite"?"&game=kite":""));
      }
      if (op !== "sync") E("");
    } catch (e) {
      if (op === "shoot") guide.current?.(0, 0);
      E(e.message);
    } finally {
      if (op === "resume") resuming(false);
      if (op !== "sync") B(false);
    }
  }
  useEffect(() => {
    if (invite) send("resume");
    const reset = () => {
      cancel();
      touches.current.clear();
      pinch.current = null;
    };
    window.addEventListener("resize", reset);
    return () => window.removeEventListener("resize", reset);
  }, []);
  const full = s && s.players.length === s.n;
  useEffect(() => {
    if (!full) return;
    // Block native page gestures for the match, including drags starting on the HUD.
    // Keep single-finger scrolling inside long settings and results panels.
    function preventPageMove(e: TouchEvent) {
      const panel = e.target instanceof Element
        ? e.target.closest(".settings, article section")
        : null;
      if (panel && e.touches.length === 1 && panel.scrollHeight > panel.clientHeight) return;
      if (e.cancelable) e.preventDefault();
    }
    document.addEventListener("touchmove", preventPageMove, { passive: false });
    return () => document.removeEventListener("touchmove", preventPageMove);
  }, [full]);
  useEffect(() => {
    if (!s || s.local) return;
    const id = setInterval(() => {
      if (!moving && !busy) send("sync");
    }, s.game==="gilli" && full && s.turn>=0 ? 420 : s.game==="kite" && full && s.turn>=0 ? 450 : 900);
    return () => clearInterval(id);
  }, [s, moving, busy]);
  useEffect(() => {
    if(!s?.local||s.game!=="gilli"||busy||s.turn<0||(!s.flight&&!s.toss&&s.turn===0))return
    const deadline=s.flight?.end??s.toss?.strike??s.toss?.end
    const timer=setTimeout(()=>set(practiceStep(s,Date.now())),deadline?Math.max(0,deadline-Date.now()+20):1500)
    return ()=>clearTimeout(timer)
  },[s,busy])
  useEffect(() => {
    if (full && s.game!=="cycle" && s.game!=="boat" && s.game!=="gilli" && s.game!=="kite" && (s.turn >= 0 || moving))
      return field(
        el.current,
        {
          ...s,
          guide,
          camera,
          fixed,
          ground: soil ?? s.ground,
          frames: moving ? s.frames : null,
        },
        () => F(false),
      );
  }, [s, soil, fixed]);
  useEffect(()=>{
    if(!s?.local||(s.game==="boat"||s.game==="cycle")||s.game==="gilli"||moving||busy||options||!s.players[s.turn]?.cpu)return
    const timer=setTimeout(()=>send("shoot"),850)
    return ()=>clearTimeout(timer)
  },[s,moving,busy,options])
  const mine = full && s.seat === s.turn && !busy && !moving && !options;
  const finish = full && s.turn < 0 && !moving;
  function cancel(release = false) {
    if (release !== true) guide.current?.(0, 0);
    drag.current = null;
    A(0);
    P(0);
  }
  function shot(e) {
    const x = e.clientX - drag.current.x,
      y = e.clientY - drag.current.y;
    // Invert the portrait layout's clockwise quarter turn for both cameras.
    const [dx, dy] = drag.current.rotated ? [y, -x] : [x, y];
    if (fixed) {
      const theta = Math.atan2(dx, dy) - bearing;
      return {
        angle: Math.atan2(Math.sin(theta), Math.cos(theta)),
        power: Math.min(1, Math.hypot(dx, dy) / drag.current.travel),
      };
    }
    return {
      angle: Math.max(-1.5, Math.min(1.5, -dx / 135)),
      power: Math.max(0, Math.min(1, dy / drag.current.travel)),
    };
  }
  const pos = full && s.turn >= 0 ? s.players[s.turn].pos : [0, 1];
  const bearing = fixed ? Math.atan2(pos[0], pos[1]) : 0;
  if(practice)return <Practice n={n} exit={()=>train(false)}/>;
  if (resume) return <main>Reconnecting…</main>;
  return (
    <main className={full ? "match" : ""}>
      <header>
        <b>◉ &nbsp; NOSTALGIA GAME</b>
        <FullScreen />
        {s && (
          <>
            {s.game!=="cycle" && s.game!=="boat" && s.game!=="gilli" && s.game!=="kite" && <button
              disabled={moving || busy}
              aria-expanded={options}
              onClick={() => {
                cancel();
                toggle(!options);
              }}
            >
              Soil ⚙
            </button>}
            <button
              disabled={busy}
              onClick={() => {
                if (
                  s.local || confirm(
                    "Exit this game? Your seat will be released or forfeited.",
                  )
                )
                  send("leave");
              }}
            >
              {s.local?"Exit practice":"Exit Game"}
            </button>
          </>
        )}
      </header>
      {s && options && (
        <div className="settings">
          <GroundPicker
            ground={soil ?? s.ground ?? 0}
            selectGround={(i) => {
              localStorage.setItem("soil:" + s.code, String(i));
              choose(i);
            }}
          />
          <label>
            <input
              type="checkbox"
              checked={fixed}
              onChange={(e) => {
                lock(e.target.checked);
                localStorage.camera = e.target.checked ? "fixed" : "follow";
              }}
            />{" "}
            Top-down camera
          </label>
          <p>Turn off for 3D follow view.</p>
          <button onClick={() => toggle(false)}>Done</button>
        </div>
      )}
      {!full ? (
        <section>
          {!(s?s.game==="kite":kite) && <aside>
            <i />
            <i />
            <i />
          </aside>}
          {s ? <small>{s.game==="cycle"?"CYCLE RACE":s.game==="boat"?"BOAT RACE":s.game==="gilli"?"GILLI DANDA":s.game==="kite"?"PATANG":"KANCHE"}</small> :
          <div className="gamepick"><button className={!cycle&&!boat&&!kite&&!gilli?"on":""} onClick={()=>{selectCycle(false);selectBoat(false);pick(false);selectGilli(false)}}>Kanche</button><button className={kite?"on":""} onClick={()=>{selectCycle(false);selectBoat(false);pick(true);selectGilli(false)}}>🪁 Patang</button><button className={gilli?"on":""} onClick={()=>{selectCycle(false);selectBoat(false);pick(false);selectGilli(true)}}>Gilli Danda</button><button className={boat?"on":""} onClick={()=>{selectCycle(false);selectBoat(true);pick(false);selectGilli(false)}}>Boat Race</button><button className={cycle?"on":""} onClick={()=>{selectCycle(true);selectBoat(false);pick(false);selectGilli(false)}}>Cycle Race</button><button onClick={()=>location.assign("/?game=fight")}>Gully Fight</button></div>}
          <h1>{s ? "Gather the gang." : cycle?"कैंची रेस":boat?"कागज़ की नाव":gilli?"गिल्ली डंडा":kite?"पेच लड़ाएँ?":"चल, खेलें?"}</h1>
          {!s ? (
            <>
              <label>
                Your name
                <input
                  placeholder="Enter a nickname"
                  maxLength={18}
                  value={name}
                  onChange={(e) => N(e.target.value)}
                />
              </label>
              <label>Players · {cycle||boat?"75 m sprint":gilli?"3 hits or caught out":kite?"3 kites each":"20 marbles each"}</label>
              <nav>
                {[2, 3, 4].map((i) => (
                  <button
                    key={i}
                    className={i === n ? "on" : ""}
                    onClick={() => M(i)}
                  >
                    {i}
                  </button>
                ))}
                <input
                  aria-label="Custom players"
                  type="number"
                  min="2"
                  max="10"
                  placeholder="5–10"
                  value={n === 1 || n > 4 ? n : ""}
                  onChange={(e) => M(+e.target.value)}
                />
              </nav>
              <div className="grounds intro">
                {cycle?<p>Tap to pedal the big cycle. Keep a steady rhythm to win the race!</p>:boat?<p>Tap anywhere to speed up. Stop tapping and your paper boat drifts to a stop.</p>:gilli?<p>Tap to lift. Tap left, centre or right near the peak to hit. Fielders tap the blue ring to catch.</p>:kite?<p>Tap to turn · Double tap to pull · Hold and release for a jerk · ↓ Pull · ↑ Give line · 3 pulls then ↑ for a rush.</p>
                  :<GroundPicker ground={ground} selectGround={selectGround} />}
                <button className="practice" disabled={busy||!Number.isInteger(n)||n<2||n>10}
                  onClick={()=>cycle?set(practiceBoats(n,name,"cycle")):boat?set(practiceBoats(n,name)):gilli?set(gilliPractice(n,name)):kite?train(true):startCPU()}>
                  {Number.isInteger(n)&&n>=2&&n<=10?`Practice vs CPU · You + ${n-1} bot${n===2?"":"s"}`:"Select 2–10 players"}
                </button>
              </div>
              <button
                className="go"
                disabled={busy}
                onClick={() => send("create")}
              >
                Create room →
              </button>
              <nav>
                <input
                  placeholder="Room code"
                  value={code}
                  onChange={(e) => C(e.target.value.trim().toUpperCase())}
                />
                <button disabled={busy} onClick={() => send("join")}>
                  Join
                </button>
              </nav>
            </>
          ) : (
            <>
              <h2>{s.code}</h2>
              <p>{s.game==="cycle"?"Kainchi cycle · 75 m":s.game==="boat"?"Paper boats · 75 m":s.game==="gilli"?"Gilli Danda · Everyone fields":s.game==="kite"?"Patang · 3 kites each":"Ground · "+grounds[soil ?? s.ground ?? 0][0]}</p>
              <button
                className="go"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(location.href);
                    E("Invite link copied");
                  } catch {
                    E(location.href);
                  }
                }}
              >
                Copy invite link
              </button>
              <p>
                {s.players.map((p) => p.name).join(" · ")} ({s.players.length}/
                {s.n})
              </p>
              Starts when everyone joins.
            </>
          )}
        </section>
      ) : (s.game==="boat"||s.game==="cycle")? <Boats key={s.start} s={s} send={send}/> : s.game==="gilli" ? <Gilli s={s} send={send} busy={busy}/> : s.game==="kite" ? <Sky s={s} busy={busy} move={(x,y,mode)=>send("shoot",{x,y,mode})} again={()=>send("again")}/> : (
        <>
          <nav className="scores">
            {s.players.map((p, i) => (
              <span key={i} className={i === s.turn ? "on" : ""}>
                <b className="seat">{i + 1}</b>
                <bdi>{p.name}{s.seat === i ? " (you)" : ""}</bdi> · <b>{p.wallet}</b>{" "}
                {p.left ? "LEFT" : p.out ? "OUT" : ""}
              </span>
            ))}
          </nav>
          <article
            ref={el}
            onPointerDown={(e) => {
              if (finish || options) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              if (e.pointerType === "touch") {
                touches.current.set(e.pointerId, [e.clientX, e.clientY]);
                if (touches.current.size >= 2) {
                  cancel();
                  startGesture(e.currentTarget);
                  return;
                }
              }
              if (mine && e.isPrimary) {
                drag.current = {
                  travel: e.pointerType === "touch"
                    ? Math.min(100, e.currentTarget.clientHeight * 0.21)
                    : 125,
                  x: e.clientX,
                  y: e.clientY,
                  rotated:
                    getComputedStyle(e.currentTarget)
                      .getPropertyValue("--rotated")
                      .trim() === "1",
                };
              }
            }}
            onPointerMove={(e) => {
              if (touches.current.has(e.pointerId)) {
                touches.current.set(e.pointerId, [e.clientX, e.clientY]);
                if (touches.current.size >= 2) {
                  moveCamera(e.currentTarget);
                  return;
                }
              }
              if (e.isPrimary && drag.current) {
                const v = shot(e);
                guide.current?.(v.angle, v.power);
                A(v.angle);
                P(v.power);
              }
            }}
            onPointerCancel={(e) => {
              removeTouch(e);
              cancel();
            }}
            onLostPointerCapture={(e) => {
              if (touches.current.has(e.pointerId)) {
                removeTouch(e);
                cancel();
              }
            }}
            onPointerUp={(e) => {
              removeTouch(e);
              if (!e.isPrimary || !drag.current) return;
              if (mine && drag.current && shot(e).power >= 0.05) {
                send("shoot", shot(e));
                cancel(true);
                return;
              }
              cancel();
            }}
          >
            {mine && power < 0.05 && (
              <strong
                style={{
                  transform:
                    "translate(-50%,-100%) rotate(" + (-bearing - aim) + "rad)",
                }}
              >
                ↑
              </strong>
            )}
            {finish && (
              <section>
                <small>ROUND COMPLETE</small>
                <h2>अपनी थैली</h2>
                {s.players.map((p, i) => (
                  <p key={i}>
                    {p.name} · {p.wallet}
                  </p>
                ))}
                {s.seat === s.players.findIndex((p) => !p.left) ? (
                  <button className="go" onClick={() => send("again")}>
                    Play again
                  </button>
                ) : (
                  "Waiting for host"
                )}
              </section>
            )}
          </article>
          <footer>
            {moving
              ? "Rolling…"
              : finish
                ? s.note
                : mine
                  ? "Your shot · " + Math.round(power * 100) + "%"
                  : s.players[s.turn].name + " is aiming"}
            <p>
              {finish
                ? null
                : mine
                  ? fixed
                    ? "Pull opposite your shot. Release to flick."
                    : "Drag down for power, sideways to aim. Release to flick."
                  : s.note}
            </p>
            {!finish && (
              <small>
                Gold plays now · White dot predicts a clear stop · Inside = OUT
              </small>
            )}
          </footer>
        </>
      )}
      {err && <output onClick={() => E("")}>{err}</output>}
    </main>
  );
}
const Fight=React.lazy(()=>import("./Fight"))
createRoot(document.getElementById("root")!).render(new URLSearchParams(location.search).get("game")==="fight"?<React.Suspense fallback={<main>Loading…</main>}><Fight FullScreen={FullScreen}/></React.Suspense>:<App />);



