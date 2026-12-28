import {pixelRatio} from './renderBudget'
import { flickHand } from "./flick";
import { drawHand } from "./hand";
import { range } from "./positioning.js";
import { grounds } from "./grounds.js";
import { glass, lenses, shadow } from "./glass";
import dirt from "./earth.webp";
const surface = new Image();
surface.src = dirt;
import * as T from "three";
export function field(el, s, done) {
  const scene = new T.Scene(),
    cam = s.fixed
      ? new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100)
      : new T.PerspectiveCamera(42, 1, 0.01, 100);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: true });
  const renderer = context
    ? new T.WebGLRenderer({ canvas, context })
    : flatRenderer(canvas, cam);
  const hand = context ? flickHand(scene) : null;
  if(context){
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    const light=new T.DirectionalLight(0xffecd2,1.85);
    light.castShadow=true;
    light.shadow.mapSize.set(512,512);
    Object.assign(light.shadow.camera,{left:-.65,right:.65,top:.65,bottom:-.65,near:.05,far:6});
    light.shadow.normalBias=.002;
    scene.add(light,light.target,new T.HemisphereLight(0xfff6e9,0xc3a788,1.5));
    const anchor=s.frames?.[0]?.at(-1)??s.players[s.turn]?.pos??[0,0];
    light.target.position.set(anchor[0],0,anchor[1]);
    light.position.copy(light.target.position).add(new T.Vector3(-1.3,2.6,-.9));
  }
  el.append(renderer.domElement);
  renderer.setPixelRatio(pixelRatio(2));
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  const color = grounds[s.ground ?? 0][1];
  g.fillStyle = color;
  g.fillRect(0, 0, 1024, 1024);
  const soil = new T.CanvasTexture(c);
  soil.colorSpace = T.SRGBColorSpace;
  soil.wrapS = soil.wrapT = T.RepeatWrapping;
  soil.repeat.set(10, 10);
  soil.offset.set(0.5, 0.5);
  const base = new T.Mesh(
    new T.PlaneGeometry(60 * s.r, 60 * s.r),
    new T.MeshStandardMaterial({ map:soil, bumpMap:soil, bumpScale:.006, roughness:.98 }),
  );
  base.rotation.x = -Math.PI / 2;
  base.receiveShadow=true;
  scene.add(base);
  // Cover rays beyond the perspective ground plane at very wide views.
  const backdrop = soil.clone();
  backdrop.repeat.set(1, 1);
  scene.background = backdrop;
  const ring = document.createElement("canvas");
  ring.width = ring.height = 1536;
  const ink = ring.getContext("2d")!;
  let seed = 75;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  ink.beginPath();
  for(let k=0;k<=720;k++){
    const a=k*Math.PI/360,d=256+1.45*Math.sin(9*a)+Math.cos(19*a);
    ink.lineTo(768+d*Math.cos(a),768+d*Math.sin(a));
  }
  ink.closePath();
  ink.strokeStyle="#693c2080";ink.lineWidth=9;ink.stroke();
  ink.strokeStyle="#fff4d8e0";ink.lineWidth=6;ink.stroke();
  for (let i = 0; i < 18000; i++) {
    const a = random() * Math.PI * 2;
    const d =
      256 +
      1.45 * Math.sin(9 * a) +
      Math.cos(19 * a) +
      (random() + random() - 1) * (i % 6 ? 6 : 16);
    ink.fillStyle = i % 4 ? "#fff6cf60" : "#58271135";
    ink.fillRect(
      768 + d * Math.cos(a),
      768 + d * Math.sin(a),
      random() * 2 + 0.4,
      random() * 2 + 0.4,
    );
  }
  if(context){
    // Scatter a few stones outside the chalk, leaving the shot area clear.
    const gravel=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:1}),440);
    const obj=new T.Object3D();
    for(let i=0;i<gravel.count;i++){
      const a=random()*Math.PI*2,d=s.r*(1.12+random()*4),r=.002+.014*random()**3;
      obj.position.set(d*Math.cos(a),0,d*Math.sin(a));
      obj.rotation.set(0,a,.25);obj.scale.set(r,r*.54,r*.74);obj.updateMatrix();
      gravel.setMatrixAt(i,obj.matrix);
      gravel.setColorAt(i,new T.Color(color).multiplyScalar(.38+random()*.9));
    }
    scene.add(gravel);
  }
  const tex = new T.CanvasTexture(ring);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  const ground = new T.Mesh(
    new T.PlaneGeometry(6 * s.r, 6 * s.r),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  ground.position.y = 0.0015;

  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  ground.material.polygonOffset=true;
  ground.material.polygonOffsetFactor=-1;
  const geo = new T.SphereGeometry(0.034, 32, 22);
  const disk = new T.PlaneGeometry(0.108, 0.095);
  const shadowMap = new T.CanvasTexture(shadow);
  const shade = new T.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    depthWrite: false,
  });
  const mats = lenses.map(glass);
  const ballSlots = Math.max(s.n*20+1,s.balls.length+1,s.frames?.[0]?.length??0);
  const pool = Array.from({ length: ballSlots + s.n }, (_, i) => {
    const m = new T.Mesh(geo, mats[i % 5]),
      d = new T.Mesh(disk, shade);
    m.rotation.set(i * 1.31, i * 2.47, i * .83);
    d.rotation.x = -Math.PI / 2;
    d.renderOrder = 1;
    m.renderOrder = 2;
    scene.add(m, d);
    return { m, d };
  });
  const overlay = document.createElement("canvas");
  overlay.className = "player-layer";
  el.append(overlay);
  const pen = overlay.getContext("2d")!;
  let replay = !!s.frames;
  const final = s.turn < 0 ? [] : [...s.balls, s.players[s.turn].pos];
  const project = ([x, z]) => {
    const v = new T.Vector3(x, 0.034, z).project(cam);
    return [
      ((1 + v.x) * el.clientWidth) / 2,
      ((1 - v.y) * el.clientHeight) / 2,
    ];
  };
  let flick = 0;
  function markers(angle = 0, power = 0) {
    const w = el.clientWidth,
      h = el.clientHeight;
    pen.clearRect(0, 0, w, h);
    const active = replay ? s.shooter : s.turn;
    if (!replay && active < 0){
      if(context){hand.pose(null,0,0,1);renderer.render(scene,cam)}
      return;
    }
    const anchor = replay ? s.frames[0].at(-1) : current.at(-1);
    if (anchor && (!replay || flick < 1)) {
      const [x, y] = project(anchor);
      const edge = project([
        anchor[0] + 0.034 * Math.cos(phi),
        anchor[1] - 0.034 * Math.sin(phi),
      ]);
      const turnAngle = replay ? (s.shotAngle ?? 0) : angle;
      const dir = Math.atan2(-anchor[0], -anchor[1]) + turnAngle;
      const [ax, ay] = project([
        anchor[0] + Math.sin(dir) * 0.08,
        anchor[1] + Math.cos(dir) * 0.08,
      ]);
      const rotation = Math.atan2(ax - x, y - ay);
      const bend = replay
        ? (s.shotPower ?? 0.35) * Math.max(0, 1 - flick * 2)
        : power;
      if(hand)hand.pose(anchor,dir,bend,Math.max(0,flick*2-1));
      else drawHand(
        pen,
        x,
        y,
        Math.abs(edge[0] - x),
        rotation,
        bend,
        Math.max(0, flick * 2 - 1),
      );
    }
    if(context){
      if(!anchor||flick>=1)hand.pose(null,0,0,1);
      renderer.render(scene,cam);
    }
    const labels = [];
    s.players.forEach((p, i) => {
      if (i !== active && (p.out || p.left)) return;
      const pos = i === active ? current.at(-1) : p.pos;
      if (!pos) return;
      const [x, y] = project(pos);
      const edge = project([
        pos[0] + 0.034 * Math.cos(phi),
        pos[1] - 0.034 * Math.sin(phi),
      ]);
      const d = Math.max(4, Math.abs(edge[0] - x));
      if (!context && i !== active) {
        pen.drawImage(shadow, x - 1.25 * d, y - 1.1 * d, 3.25 * d, 2.8 * d);
        pen.drawImage(lenses[p.asset??i % 5], x - d, y - d, 2 * d, 2 * d);
      }
      pen.strokeStyle = i === active ? "#ffeb85" : "#fff9ed";
      pen.lineWidth = 1.5;
      pen.beginPath();
      pen.arc(x, y, d + 2, 0, 2 * Math.PI);
      pen.stroke();
      labels.push({ x, y, d, i });
    });
    const used = [];
    for (const { x, y, d, i } of labels) {
      let u, v;
      for (const a of [0, Math.PI, 1.57, -1.57, 0.78, -0.78, 2.36, -2.36]) {
        u = x + Math.cos(a) * (d + 14);
        v = y + Math.sin(a) * (d + 14);
        if (
          u > 10 &&
          u < w - 10 &&
          v > 10 &&
          v < h - 10 &&
          used.every(([a, b]) => Math.hypot(a - u, b - v) > 19) &&
          labels.every((p) => Math.hypot(p.x - u, p.y - v) > p.d + 10)
        )
          break;
      }
      u = Math.max(10, Math.min(w - 10, u));
      v = Math.max(10, Math.min(h - 10, v));
      used.push([u, v]);
      pen.fillStyle = i === active ? "#ffbf42" : "#103b33";
      pen.beginPath();
      pen.arc(u, v, 9, 0, 2 * Math.PI);
      pen.fill();
      pen.fillStyle = i === active ? "#231907" : "#fff";
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.font = "bold 11px system-ui";
      pen.fillText(String(i + 1), u, v);
    }
    if (power < 0.05 || replay) return;
    const [x, z] = s.players[active].pos,
      dir = Math.atan2(-x, -z) + angle;
    const dx = Math.sin(dir),
      dz = Math.cos(dir),
      dist = range(power);
    // Clip the guide at first contact. A deflection has no free-roll endpoint.
    let stop = dist;
    for (const [u, v] of s.balls) {
      const along = (u - x) * dx + (v - z) * dz;
      const across = (u - x) * dz - (v - z) * dx;
      if (along > 0 && Math.abs(across) < 0.068)
        stop = Math.min(
          stop,
          Math.max(0, along - Math.sqrt(0.068 ** 2 - across ** 2)),
        );
    }
    const limit = Math.min(stop, Math.max(1, 2 * s.r));
    if (limit > 0.05) {
      const start = project([x + 0.05 * dx, z + 0.05 * dz]);
      const tip = project([x + limit * dx, z + limit * dz]);
      pen.save();
      pen.beginPath();
      pen.moveTo(start[0], start[1]);
      pen.lineTo(tip[0], tip[1]);
      pen.setLineDash([5, 4]);
      pen.strokeStyle = "white";
      pen.shadowColor = "#392104";
      pen.shadowBlur = 3;
      pen.lineWidth = 2;
      pen.stroke();
      pen.restore();
    }
    if (stop < dist || dist > limit) return;
    const end = [x + dist * dx, z + dist * dz];
    const [u, v] = project(end);
    pen.beginPath();
    pen.arc(u, v, 5, 0, 2 * Math.PI);
    pen.fillStyle = Math.hypot(...end) <= s.r ? "#ff6040" : "white";
    pen.fill();
    pen.strokeStyle = "#342515";
    pen.stroke();
  }
  s.guide.current = markers;
  let phi = 0;
  let current = final;
  const axis=new T.Vector3();
  function draw(points) {
    current = points;
    pool.forEach(({ m, d }, i) => {
      const seat=i-ballSlots;
      const player=s.players[seat];
      const active=replay?s.shooter:s.turn;
      m.visible=d.visible=seat<0?i<points.length:!!player&&!player.out&&!player.left&&seat!==active&&active>=0;
      if (!m.visible) return;
      const [x,z]=seat<0?points[i]:player.pos;
      if(replay&&seat<0&&m.position.y>0){
        const dx=x-m.position.x,dz=z-m.position.z;
        const length=Math.hypot(dx,dz);
        if(length>0)m.rotateOnWorldAxis(axis.set(dz,0,-dx).normalize(),length/.034);
      }
      m.position.set(x, 0.034, z);
      d.position.set(x + 0.014, 0.001, z + 0.009);
      m.material = seat>=0?mats[player?.asset??seat%5]:i === points.length - 1 ? mats[s.players[active]?.asset??5] : mats[i % 5];
    });
    if (!context) renderer.paint(points, c, ring, s.r, mats,s.players[replay?s.shooter:s.turn]?.asset??5);
    markers();
  }
  let pointsForCamera = s.frames?.[0]?.at(-1) ?? final.at(-1);
  function resize() {
    const w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    cam.clearViewOffset();
    renderer.setSize(w, h);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    const a = pointsForCamera ?? [0, 1];
    const visible = s.players
      .filter((p) => !p.out && !p.left)
      .map((p) => p.pos);
    visible.push(a);
    if (replay) for (const frame of s.frames) visible.push(frame.at(-1));
    const scale = Math.max(
      (s.r * 0.97 * h) / w,
      s.r * 0.98,
      Math.hypot(...a) * 0.81,
    );
    if (s.fixed) {
      const half = Math.max(
        s.r * 1.13,
        ...visible.map(([x, z]) =>
          Math.max(Math.abs(z) + 0.34, ((Math.abs(x) + 0.34) * h) / w),
        ),
      );
      cam.top = half;
      cam.bottom = -half;
      cam.right = (half * w) / h;
      cam.left = -cam.right;
      cam.up.set(0, 0, -1);
      cam.position.set(0, 5, 0);
      cam.lookAt(0, 0, 0);
      cam.updateProjectionMatrix();
    } else {
      phi = Math.atan2(a[0], a[1]);
      cam.position.set(
        Math.sin(phi) * 2.12 * scale,
        1.88 * scale,
        Math.cos(phi) * 2.12 * scale,
      );
      cam.lookAt(a[0] * 0.22, 0, a[1] * 0.22);
    }
    cam.updateMatrixWorld();
    if (!s.fixed) {
      for (let k = 0; k < 45; k++) {
        if (
          visible.every((p) => {
            const [x, y] = project(p);
            return (
              x >= 28 &&
              x <= w - 28 &&
              y >= 28 &&
              y <= h - Math.min(h * 0.22, 105)
            );
          })
        )
          break;
        const focus = new T.Vector3(a[0] * 0.22, 0, a[1] * 0.22);
        cam.position.sub(focus).multiplyScalar(1.09).add(focus);
        cam.updateMatrixWorld();
      }
    }
    const view = s.camera.current;
    const extent = Math.max(1, w / h / view.zoom);
    base.scale.set(extent, extent, 1);
    soil.repeat.set(10 * extent, 10 * extent);
    backdrop.repeat.set(w / h / view.zoom, 1 / view.zoom);
    const active = replay ? s.shooter : s.turn;
    if (view.active !== active || view.fixed !== s.fixed) {
      view.target = null;
      view.active = active;
      view.fixed = s.fixed;
    }
    if (active >= 0 && (view.target || view.zoom !== 1 || matchMedia("(pointer: coarse)").matches)) {
      const [x, y] = project(a);
      // Start with enough room behind the marble for a full touch stroke.
      // Allow the shooter to leave the viewport when inspecting the ring.
      // At 1x the whole shot can be recovered without hunting for the marble.
      const space = active === s.seat ? Math.min(120, h * 0.27) : 25;
      const offset = (size, point, requested) => {
        const margin = requested == null ? space : 22 - size * Math.max(0, view.zoom - 1);
        const target = requested == null
          ? size / 2 + (point - size / 2) * view.zoom
          : requested * size;
        return point - Math.max(margin, Math.min(size - margin, target)) / view.zoom;
      };
      cam.setViewOffset(w, h, offset(w, x, view.target?.[0]),
        offset(h, y, view.target?.[1]), w / view.zoom, h / view.zoom);
    }
    const ratio = Math.min(devicePixelRatio, 2);
    overlay.width = w * ratio;
    overlay.height = h * ratio;
    overlay.style.width = w + "px";
    overlay.style.height = h + "px";
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    const pin = new T.Vector3(a[0], 0.034, a[1]).project(cam);
    el.style.setProperty("--pin-x", (pin.x + 1) * 50 + "%");
    el.style.setProperty("--pin-y", (1 - pin.y) * 50 + "%");
    draw(current);
  }
  function loadSoil() {
    // Retain texture contrast while centering the soil on the chosen swatch.
    g.drawImage(surface, 0, 0, c.width, c.height);
    const pixels = g.getImageData(0, 0, c.width, c.height);
    const data = pixels.data;
    const [red, green, blue] = color
      .slice(1)
      .match(/../g)!
      .map((x) => parseInt(x, 16));
    for (let i = 0; i < data.length; i += 4) {
      const grain = (data[i] + 2 * data[i + 1] + data[i + 2]) / 4 - 130;
      data[i] = red + grain;
      data[i + 1] = green + grain;
      data[i + 2] = blue + grain;
    }
    g.putImageData(pixels, 0, 0);
    soil.needsUpdate = true;
    backdrop.needsUpdate = true;
    draw(current);
  }
  if (surface.naturalWidth) loadSoil();
  else surface.addEventListener("load", loadSoil);
  s.camera.current.redraw = resize;
  const obs = new ResizeObserver(resize);
  obs.observe(el);
  resize();
  let id;
  if (s.frames) {
    const start = performance.now();
    function tick() {
      const elapsed = performance.now() - start;
      flick = Math.min(1, elapsed / 240);
      const i = Math.max(0, Math.floor((elapsed - 120) / 50));
      if (i >= s.frames.length) {
        replay = false;
        flick = 0;
        pointsForCamera = final.at(-1);
        current = final;
        resize();
        done();
        return;
      }
      const next=s.frames[i+1],mix=Math.max(0,(elapsed-120)/50-i);
      draw(next?s.frames[i].map(([x,z],k)=>[x+(next[k][0]-x)*mix,z+(next[k][1]-z)*mix]):s.frames[i]);
      id = requestAnimationFrame(tick);
    }
    tick();
  } else done();
  return () => {
    cancelAnimationFrame(id);
    surface.removeEventListener("load", loadSoil);
    hand?.dispose();
    scene.traverse(o=>{
      if(o instanceof T.DirectionalLight)o.shadow.dispose();
      if(o instanceof T.InstancedMesh){o.geometry.dispose();o.material.dispose();o.dispose()}
    });
    shadowMap.dispose();
    s.camera.current.redraw = null;
    obs.disconnect();
    overlay.remove();
    s.guide.current = null;
    renderer.domElement.remove();
    renderer.dispose();
    [
      geo,
      disk,
      shade,
      ground.geometry,
      ground.material,
      base.geometry,
      base.material,
      soil,
      backdrop,
      tex,
      ...mats,
    ].forEach((x) => x.dispose());
  };
}

// Use the same camera, recorded positions and shot controls without a GPU.
function flatRenderer(domElement, camera) {
  const ctx = domElement.getContext("2d");
  let ratio = 1;
  return {
    domElement,
    setPixelRatio(v) {
      ratio = v;
    },
    setSize(w, h) {
      domElement.width = w * ratio;
      domElement.height = h * ratio;
      domElement.style.width = w + "px";
      domElement.style.height = h + "px";
    },
    dispose() {},
    paint(points, soil, ring, r, mats,tint) {
      const w = domElement.width,
        h = domElement.height;
      camera.updateMatrixWorld();
      function project(x, z, y = 0) {
        const v = new T.Vector3(x, y, z).project(camera);
        return [((1 + v.x) * w) / 2, ((1 - v.y) * h) / 2];
      }
      const pattern = ctx.createPattern(soil, "repeat");
      if (camera.view?.enabled) {
        const v = camera.view;
        const scale = v.fullWidth / v.width;
        pattern.setTransform(new DOMMatrix().scale(scale).translate(-v.offsetX * ratio, -v.offsetY * ratio));
      }
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
      const phi = Math.atan2(camera.position.x, camera.position.z);
      const [, top] = project(-r * Math.sin(phi), -r * Math.cos(phi));
      const [, bottom] = project(r * Math.sin(phi), r * Math.cos(phi));
      const [right] = project(r * Math.cos(phi), -r * Math.sin(phi));
      const [center] = project(0, 0);
      const rx = right - center,
        ry = (bottom - top) / 2;
      ctx.drawImage(
        ring,
        center - 3 * rx,
        (top + bottom) / 2 - 3 * ry,
        6 * rx,
        6 * ry,
      );
      points
        .map(([x, z], i) => {
          const [u, v] = project(x, z, 0.034);
          const [edge] = project(
            x + 0.034 * Math.cos(phi),
            z - 0.034 * Math.sin(phi),
            0.034,
          );
          return { u, v, d: Math.abs(edge - u), i };
        })
        .sort((a, b) => a.v - b.v)
        .forEach(({ u, v, d, i }) => {
          ctx.drawImage(shadow, u - 1.25 * d, v - 1.1 * d, 3.25 * d, 2.8 * d);
          ctx.drawImage(
            lenses[i === points.length - 1 ? tint : i % 5],
            u - d,
            v - d,
            2 * d,
            2 * d,
          );
        });
    },
  };
}

