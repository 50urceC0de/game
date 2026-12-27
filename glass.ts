import * as T from "three";

// Bake a glass lens once per tint so a 200-marble room needs no transmission passes.
const tints = [
  "#008c85",
  "#1657c1",
  "#19a447",
  "#8b36ad",
  "#ed411b",
  "#ffae00",
];
export const lenses = tints.map((tint, i) => {
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const g = c.getContext("2d")!;
  g.translate(96, 96);
  g.beginPath();
  g.arc(0, 0, 96, 0, Math.PI * 2);
  g.clip();
  function wash(gradient, stops) {
    for (const [p, v] of stops) gradient.addColorStop(p, v);
    g.fillStyle = gradient;
    g.fillRect(-100, -100, 200, 200);
  }
  const gold = i === 5;
  wash(g.createLinearGradient(0, -96, 0, 96), [
    [0, "#faffff"],
    [0.18, "#91cde0eb"],
    [0.37, "#365655e0"],
    [0.48, "#32271bc9"],
    [0.7, gold ? "#ffad00" : "#e6cda195"],
    [1, "#fff7c9"],
  ]);
  g.save();
  g.rotate([0.46, -0.84, 1.23, -0.2, 0.8, -0.54][i]);
  for (const side of [1, -1]) {
    g.scale(side, side);
    g.beginPath();
    g.moveTo(-95, 0);
    g.bezierCurveTo(-36, -105, 12, 55, 95, 0);
    g.bezierCurveTo(38, 10, -17, 4, -95, 0);
    const stripe = g.createLinearGradient(0, -55, 0, 23);
    stripe.addColorStop(0, "#fffae9");
    stripe.addColorStop(0.22, tint);
    stripe.addColorStop(0.59, tint);
    stripe.addColorStop(0.84, gold ? "#bc5200" : "#051a2a");
    stripe.addColorStop(1, tint);
    g.fillStyle = stripe;
    g.fill();
    g.strokeStyle = "#ffffff9c";
    g.lineWidth = 2;
    g.stroke();
  }
  g.restore();
  wash(g.createRadialGradient(0, 0, 0, 0, 0, 96), [
    [0, "#ffffff00"],
    [0.56, tint + "35"],
    [0.77, tint + "a0"],
    [0.91, gold ? "#a54300" : "#071f29ed"],
    [0.98, gold ? "#ffea71" : "#c3f3ec"],
    [1, "#42301c"],
  ]);
  wash(g.createRadialGradient(31, 59, 0, 31, 59, 56), [
    [0, "#fffdd7ed"],
    [0.45, gold ? "#ffef64bb" : "#d7ffff80"],
    [1, "#ffffff00"],
  ]);
  g.fillStyle = "#dff8ff7d";
  g.beginPath();
  g.ellipse(-8, -57, 61, 27, -0.16, 0, Math.PI * 2);
  g.fill();
  for (const [x, y, r] of [
    [-33, -49, 14],
    [-8, -62, 5],
    [56, 38, 4],
  ]) {
    g.fillStyle = "white";
    g.shadowBlur = 10;
    g.shadowColor = "white";
    g.beginPath();
    g.arc(x, y, r, 0, 2 * Math.PI);
    g.fill();
  }
  return c;
});
export function glass(image) {
  const lens = new T.CanvasTexture(image);
  lens.colorSpace = T.SRGBColorSpace;
  return new T.ShaderMaterial({
    transparent: true,
    uniforms: { lens: { value: lens } },
    vertexShader: `varying vec2 lensUV;
 void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 vec3 center=modelViewMatrix[3].xyz;
 vec3 axis=normalize(-center);
 vec3 right=normalize(cross(vec3(0.,1.,0.),axis));
 vec3 n=normalMatrix*normal;
 lensUV=.5+.491*vec2(dot(n,right),dot(n,cross(axis,right)));
 gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `uniform sampler2D lens;
 varying vec2 lensUV;
 void main(){
 gl_FragColor=texture2D(lens,lensUV);
 #include <colorspace_fragment>
 }`,
  });
}
export const shadow = document.createElement("canvas");
shadow.width = shadow.height = 128;
const ctx = shadow.getContext("2d")!;
const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
for (const [i, v] of [
  "#271207ea",
  "#2c1408b5",
  "#3418008a",
  "#34180000",
].entries())
  fade.addColorStop([0, 0.44, 0.71, 1][i], v);
ctx.fillStyle = fade;
ctx.fillRect(0, 0, 128, 128);
