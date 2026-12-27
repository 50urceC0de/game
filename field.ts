import * as T from "three";
export function field(el, s, done) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(42, 1, 0.01, 100);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: true });
  const renderer = context
    ? new T.WebGLRenderer({ canvas, context })
    : flatRenderer(canvas, cam);
  el.append(renderer.domElement);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const c = document.createElement("canvas");
  c.width = c.height = 1536;
  const g = c.getContext("2d")!;
  g.fillStyle = "#c99258";
  g.fillRect(0, 0, 1536, 1536);
  for (let i = 0; i < 240000; i++) {
    g.fillStyle = Math.random() < 0.5 ? "#63381928" : "#fff2b636";
    g.fillRect(
      Math.random() * 1536,
      Math.random() * 1536,
      Math.random() * 5,
      Math.random() * 3,
    );
  }
  const soil = new T.CanvasTexture(c);
  soil.colorSpace = T.SRGBColorSpace;
  soil.wrapS = soil.wrapT = T.RepeatWrapping;
  soil.repeat.set(10, 10);
  soil.offset.set(0.5, 0.5);
  const base = new T.Mesh(
    new T.PlaneGeometry(60 * s.r, 60 * s.r),
    new T.MeshBasicMaterial({ map: soil }),
  );
  base.rotation.x = -Math.PI / 2;
  scene.add(base);
  const ring = document.createElement("canvas");
  ring.width = ring.height = 1536;
  const ink = ring.getContext("2d")!;
  for (let i = 0; i < 4; i++) {
    ink.beginPath();
    for (let j = 0; j <= 500; j++) {
      const r = 256 + Math.random() * 2 - 1,
        a = (j * Math.PI) / 250;
      ink.lineTo(768 + r * Math.cos(a), 768 + r * Math.sin(a));
    }
    ink.strokeStyle = "#fff7db99";
    ink.lineWidth = 1.6;
    ink.stroke();
  }
  const tex = new T.CanvasTexture(ring);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  const ground = new T.Mesh(
    new T.PlaneGeometry(6 * s.r, 6 * s.r),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  ground.position.y = 0.0005;

  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const light = new T.DirectionalLight(0xfff5de, 3);
  light.position.set(-3, 5, 1);
  scene.add(light, new T.HemisphereLight(0xfffaff, 0xaa7755, 1.6));
  const geo = new T.SphereGeometry(0.034, 22, 16),
    disk = new T.CircleGeometry(0.039, 20),
    shade = new T.MeshBasicMaterial({
      color: 0x341905,
      transparent: true,
      opacity: 0.4,
    });
  const colors = [0x006c68, 0x124588, 0x19924c, 0x6c2775, 0xac4217];
  const mats = [...colors, 0xffc020].map(
    (color) =>
      new T.MeshPhongMaterial({ color, shininess: 65, specular: 0xffffff }),
  );
  const pool = Array.from({ length: s.n * 20 + 1 }, (_, i) => {
    const m = new T.Mesh(geo, mats[i % 5]),
      d = new T.Mesh(disk, shade);
    d.rotation.x = -Math.PI / 2;
    scene.add(m, d);
    return { m, d };
  });
  const final = s.turn < 0 ? s.balls : [...s.balls, s.players[s.turn].pos];
  let current = final;
  function draw(points) {
    current = points;
    pool.forEach(({ m, d }, i) => {
      m.visible = d.visible = i < points.length;
      if (!m.visible) return;
      const [x, z] = points[i];
      m.position.set(x, 0.034, z);
      d.position.set(x + 0.015, 0.001, z - 0.005);
      m.material = i === points.length - 1 ? mats[5] : mats[i % 5];
    });
    if (context) renderer.render(scene, cam);
    else renderer.paint(points, c, ring, s.r, mats);
  }
  let pointsForCamera = s.frames?.[0]?.at(-1) ?? final.at(-1);
  function resize() {
    const w = el.clientWidth,
      h = el.clientHeight;
    renderer.setSize(w, h);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    const a = pointsForCamera ?? [0, 1];
    const scale =
      Math.max(s.r * 1.24, Math.hypot(...a) * 1.0) / Math.min(1, w / h);
    const phi = Math.atan2(a[0], a[1]);
    cam.position.set(
      Math.sin(phi) * 1.8 * scale,
      2.55 * scale,
      Math.cos(phi) * 1.8 * scale,
    );
    cam.lookAt(0, 0, 0);
    draw(current);
  }
  const obs = new ResizeObserver(resize);
  obs.observe(el);
  resize();
  let id;
  if (s.frames) {
    const start = performance.now();
    function tick() {
      const i = Math.floor((performance.now() - start) / 50);
      if (i >= s.frames.length) {
        pointsForCamera = final.at(-1);
        current = final;
        resize();
        done();
        return;
      }
      draw(s.frames[i]);
      id = requestAnimationFrame(tick);
    }
    tick();
  } else done();
  return () => {
    cancelAnimationFrame(id);
    obs.disconnect();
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
    paint(points, soil, ring, r, mats) {
      const w = domElement.width,
        h = domElement.height;
      camera.updateMatrixWorld();
      function project(x, z, y = 0) {
        const v = new T.Vector3(x, y, z).project(camera);
        return [((1 + v.x) * w) / 2, ((1 - v.y) * h) / 2];
      }
      ctx.fillStyle = ctx.createPattern(soil, "repeat");
      ctx.fillRect(0, 0, w, h);
      const phi = Math.atan2(camera.position.x, camera.position.z);
      const [, top] = project(-r * Math.sin(phi), -r * Math.cos(phi));
      const [, bottom] = project(r * Math.sin(phi), r * Math.cos(phi));
      const [right] = project(r * Math.cos(phi), -r * Math.sin(phi));
      const rx = right - w / 2,
        ry = (bottom - top) / 2;
      ctx.drawImage(
        ring,
        w / 2 - 3 * rx,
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
          ctx.beginPath();
          ctx.arc(u + d * 0.38, v + d * 0.23, d, 0, Math.PI * 2);
          ctx.fillStyle = "#47250e77";
          ctx.fill();
          const gradient = ctx.createRadialGradient(
            u - d * 0.33,
            v - d * 0.42,
            0,
            u,
            v,
            d,
          );
          gradient.addColorStop(0, "white");
          gradient.addColorStop(0.14, "#fff9da");
          gradient.addColorStop(
            0.4,
            "#" +
              mats[i === points.length - 1 ? 5 : i % 5].color.getHexString(),
          );
          gradient.addColorStop(0.88, "#202229");
          gradient.addColorStop(1, "#ffeac6");
          ctx.beginPath();
          ctx.arc(u, v, d, 0, Math.PI * 2);
          ctx.fillStyle = gradient;
          ctx.fill();
        });
    },
  };
}
