import { grounds } from "./grounds.js";
import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { field } from "./field";
import "./style.css";
const token = (localStorage.guest ||= Array.from(
  crypto.getRandomValues(new Uint8Array(24)),
).join("-"));
const invite = new URLSearchParams(location.search).get("room") || "";
function App() {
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
  const el = useRef(null),
    drag = useRef<any>(),
    latest = useRef(0);
  async function send(op, shot = {}) {
    if (op !== "sync") B(true);
    try {
      const r = await fetch("/api/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op,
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
      if (v.error) throw Error(v.error);
      if (!v.same && v.rev > latest.current) {
        latest.current = v.rev;
        set(v);
        F(!!v.frames);
        history.replaceState(null, "", "?room=" + v.code);
      }
      if (op !== "sync") E("");
    } catch (e) {
      E(e.message);
    } finally {
      if (op !== "sync") B(false);
    }
  }
  const full = s && s.players.length === s.n;
  useEffect(() => {
    if (!s) return;
    const id = setInterval(() => {
      if (!moving && !busy) send("sync");
    }, 900);
    return () => clearInterval(id);
  }, [s, moving, busy]);
  useEffect(() => {
    if ((full && s.turn >= 0) || (full && s.frames))
      return field(el.current, s, () => F(false));
  }, [s]);
  const mine = full && s.seat === s.turn && !busy && !moving;
  const finish = full && s.turn < 0 && !moving;
  function cancel() {
    drag.current = null;
    A(0);
    P(0);
  }
  function shot(e) {
    return {
      angle: Math.max(-1.5, Math.min(1.5, (drag.current.x - e.clientX) / 135)),
      power: Math.max(0, Math.min(1, (e.clientY - drag.current.y) / 125)),
    };
  }
  return (
    <main className={full ? "match" : ""}>
      <header>
        <b>◉ &nbsp; NOSTALGIA GAME</b>
        {s && <button onClick={() => location.assign("/")}>Home</button>}
      </header>
      {!full ? (
        <section>
          <aside>
            <i />
            <i />
            <i />
          </aside>
          <small>GULLY SERIES &nbsp; / &nbsp; 01</small>
          <h1>{s ? "Gather the gang." : "चल, खेलें?"}</h1>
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
              <label>Players · 20 marbles each</label>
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
              <p>Ground · {grounds[s.ground ?? 0][0]}</p>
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
      ) : (
        <>
          <nav className="scores">
            {s.players.map((p, i) => (
              <span key={i} className={i === s.turn ? "on" : ""}>
                {p.name}
                {s.seat === i ? " (you)" : ""} · {p.wallet} {p.out ? "OUT" : ""}
              </span>
            ))}
          </nav>
          <article
            ref={el}
            onPointerDown={(e) => {
              if (mine) {
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { x: e.clientX, y: e.clientY };
              }
            }}
            onPointerMove={(e) => {
              if (drag.current) {
                const v = shot(e);
                A(v.angle);
                P(v.power);
              }
            }}
            onPointerCancel={cancel}
            onPointerUp={(e) => {
              if (mine && drag.current && shot(e).power >= 0.05)
                send("shoot", shot(e));
              cancel();
            }}
          >
            {mine && (
              <strong style={{ transform: "rotate(" + -aim + "rad)" }}>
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
                {s.seat === 0 ? (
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
              {mine
                ? "Drag down for power, sideways to aim. Release to flick."
                : s.note}
            </p>
            {!finish && (
              <small>
                Knock marbles out to keep them. Gold stops inside = OUT.
              </small>
            )}
          </footer>
        </>
      )}
      {err && <output onClick={() => E("")}>{err}</output>}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
