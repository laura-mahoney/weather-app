// The mood ring stone: warped noise colored like liquid crystal, drawn with
// WebGL. Its colors come from mood.js.
const VERTEX = 'attribute vec2 a; varying vec2 p; void main() { p = a; gl_Position = vec4(a, 0.0, 1.0); }';

const FRAGMENT = `
precision highp float;
varying vec2 p;
uniform float lean, turn, time, heat;
uniform vec2 finger;
// Colors are in linear light.
uniform vec3 stone[5], touch[2];

float hash(vec2 v) {
  v = fract(v * vec2(123.34, 345.45));
  v += dot(v, v + 34.345);
  return fract(v.x * v.y);
}
float noise(vec2 v) {
  vec2 i = floor(v), f = fract(v);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float fbm(vec2 v) {
  float sum = 0.0, size = 0.5;
  for (int i = 0; i < 2; i++) {
    sum += size * noise(v);
    v = mat2(0.8, 0.6, -0.6, 0.8) * v * 2.03 + 17.0;
    size *= 0.5;
  }
  return sum / 0.75;
}
vec3 swirl(float t) {
  t = clamp(t, 0.0, 1.0) * 4.0;
  vec3 color = mix(stone[0], stone[1], smoothstep(0.0, 1.0, t));
  color = mix(color, stone[2], smoothstep(1.0, 2.0, t));
  color = mix(color, stone[3], smoothstep(2.0, 3.0, t));
  return mix(color, stone[4], smoothstep(3.0, 4.0, t));
}

void main() {
  float r = length(p);
  // Magnifies the middle, like looking through a dome of glass.
  vec2 v = p * (0.8 + 0.4 * r * r);
  vec2 q = vec2(fbm(v + time * 0.05), fbm(v + vec2(5.2, 1.3) - time * 0.04));
  vec2 s = vec2(fbm(v + 1.5 * q + vec2(1.7, 9.2) + time * 0.06), fbm(v + 1.5 * q + vec2(8.3, 2.8) - time * 0.05));
  float flow = fbm(v * 0.9 + 1.7 * s + 3.0);

  // Warmer colors gather at the edge.
  float t = 0.45 + lean + (flow - 0.5) * 1.7 + 0.3 * smoothstep(0.55, 1.0, r);
  // A new lookup runs through every color and back.
  t = 1.0 - abs(1.0 - mod(clamp(t, 0.0, 1.0) + 2.0 * turn, 2.0));
  vec3 color = swirl(t) * (1.0 + 0.5 * (s.y - 0.5));

  float warmth = heat * exp(-dot(p - finger, p - finger) * 5.0) * (0.75 + 0.5 * s.x);
  color = mix(color, touch[0], smoothstep(0.05, 0.5, warmth));
  color = mix(color, touch[1], smoothstep(0.45, 1.0, warmth));

  // Dark colors stay light enough in the middle for the text to be read. They
  // are lifted toward a brighter version of themselves, so the swirl still shows.
  const vec3 eye = vec3(0.2126, 0.7152, 0.0722);
  float light = dot(color, eye);
  float least = 0.23 * (1.0 - smoothstep(0.62, 1.0, r + 0.18 * dot(p, vec2(0.6, -0.8)))) + 0.3 * light;
  vec3 lift = mix(color / max(max(color.r, color.g), color.b), vec3(1), 0.22);
  if (light < least) color = mix(color, lift, (least - light) / (dot(lift, eye) - light));
  color *= 1.0 - 0.28 * smoothstep(0.7, 1.0, r);
  gl_FragColor = vec4(pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

// #rrggbb colors to one list of red, green and blue in linear light.
export const toLight = (colors) =>
  colors.flatMap((color) => [1, 3, 5].map((i) => (parseInt(color.slice(i, i + 2), 16) / 255) ** 2.2));

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
};

// Returns a draw function, or null where WebGL is unavailable.
export const createStone = (canvas) => {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(
    ['lean', 'turn', 'time', 'heat', 'finger', 'stone', 'touch'].map((name) => [name, gl.getUniformLocation(program, name)])
  );

  // stone and touch are flat lists from toLight; finger runs from -1 to 1, up
  // is positive.
  return ({ stone, touch, lean, time, turn = 0, heat = 0, finger = [0, 0] }) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform3fv(at.stone, stone);
    gl.uniform3fv(at.touch, touch);
    gl.uniform1f(at.lean, lean);
    gl.uniform1f(at.turn, turn % 1);
    gl.uniform1f(at.time, time);
    gl.uniform1f(at.heat, heat);
    gl.uniform2f(at.finger, ...finger);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
};

// A still stone for pictures. One canvas is reused, since browsers limit how
// many WebGL drawings can be open.
let still;
export const drawStill = ({ stone, touch, lean }) => {
  if (still === undefined) {
    const canvas = document.createElement('canvas');
    canvas.width = 780;
    canvas.height = 780;
    still = { canvas, draw: createStone(canvas) };
  }
  if (!still.draw) return null;
  still.draw({ stone: toLight(stone), touch: toLight(touch), lean, time: 40 });
  return still.canvas;
};
