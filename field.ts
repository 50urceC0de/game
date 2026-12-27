import * as T from "three";
export function field(el, s, done) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(42, 1, 0.01, 100),
    renderer = new T.WebGLRenderer({ antialias: true });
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
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    for (let j = 0; j <= 500; j++) {
      const r = 256 + Math.random() * 3 + i,
        a = (j * Math.PI) / 250;
      g.lineTo(768 + r * Math.cos(a), 768 + r * Math.sin(a));
    }
    g.strokeStyle = "#fff7db99";
    g.lineWidth = 1.6;
    g.stroke();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  const ground = new T.Mesh(
    new T.PlaneGeometry(60 * s.r, 60 * s.r),
    new T.MeshBasicMaterial({ map: tex }),
  );
  tex.repeat.set(10, 10);
  tex.offset.set(0.5, 0.5);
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
    renderer.render(scene, cam);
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
    [geo, disk, shade, ground.geometry, ground.material, tex, ...mats].forEach(
      (x) => x.dispose(),
    );
  };
}
