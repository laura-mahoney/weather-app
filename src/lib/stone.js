// The mood ring stone: warped noise colored like liquid crystal, drawn with
// WebGL. Colors are set to an even brightness, so dark text stays readable.
const VERTEX = 'attribute vec2 a; varying vec2 p; void main() { p = a; gl_Position = vec4(a, 0.0, 1.0); }';

const FRAGMENT = `
precision highp float;
varying vec2 p;
uniform float hue, time, heat;
uniform vec2 touch;
uniform vec3 disc;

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
vec3 even(vec3 color, float target) {
  float light = dot(color, vec3(0.2126, 0.7152, 0.0722));
  return light < target ? mix(color, vec3(1), (target - light) / (1.0 - light)) : color * target / light;
}
// Works in linear light; hue is in degrees.
vec3 tint(float h, float target) {
  vec3 color = clamp(abs(mod(h / 60.0 + vec3(0, 4, 2), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return even(pow(color, vec3(2.2)), target);
}

void main() {
  float r = length(p);
  // Magnifies the middle, like looking through a dome of glass.
  vec2 v = p * (0.8 + 0.4 * r * r);
  vec2 q = vec2(fbm(v + time * 0.05), fbm(v + vec2(5.2, 1.3) - time * 0.04));
  vec2 s = vec2(fbm(v + 1.5 * q + vec2(1.7, 9.2) + time * 0.06), fbm(v + 1.5 * q + vec2(8.3, 2.8) - time * 0.05));
  float flow = fbm(v * 0.9 + 1.7 * s + 3.0);

  // Cooler colors gather at the edge; a touch warms the middle of its spot.
  float shift = (flow - 0.5) * 170.0 + 48.0 * smoothstep(0.5, 1.0, r);
  // Violet is the coldest color, so nothing passes it into red.
  if (hue > 180.0) shift = min(shift, max(318.0 - hue, 0.0));
  float local = hue + shift;
  float base = mod(local + 60.0, 360.0) - 60.0;
  float warmth = heat * exp(-dot(p - touch, p - touch) * 5.0) * (0.75 + 0.5 * s.x);
  local -= warmth * clamp(base + 12.0, 0.0, 150.0);

  // Deep at the rim, brighter in the middle where the text is.
  float light = (0.43 + 0.34 * (s.y - 0.5)) * (1.0 - 0.45 * smoothstep(0.66, 1.0, r));
  // Yellow turns to mud when it is dark, so it stays bright.
  float yellow = mod(local, 360.0) - 62.0;
  light += 0.24 * exp(-yellow * yellow / 1100.0);
  vec3 color = tint(local, light);
  // Soft bands of the weather's own color.
  float vein = smoothstep(0.42, 0.72, s.x) * 0.6 * (1.0 - warmth);
  color = mix(color, even(pow(disc, vec3(2.2)), light * 1.25), vein);
  gl_FragColor = vec4(pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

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
    ['hue', 'time', 'heat', 'touch', 'disc'].map((name) => [name, gl.getUniformLocation(program, name)])
  );

  // disc is [red, green, blue] from 0 to 255; touch runs from -1 to 1, up is positive.
  return ({ hue, disc, time, heat = 0, touch = [0, 0] }) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(at.hue, ((hue % 360) + 360) % 360);
    gl.uniform1f(at.time, time);
    gl.uniform1f(at.heat, heat);
    gl.uniform2f(at.touch, ...touch);
    gl.uniform3f(at.disc, ...disc.map((channel) => channel / 255));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
};

// A still stone for pictures. One canvas is reused, since browsers limit how
// many WebGL drawings can be open.
let still;
export const drawStill = (hue, disc) => {
  if (still === undefined) {
    const canvas = document.createElement('canvas');
    canvas.width = 780;
    canvas.height = 780;
    still = { canvas, draw: createStone(canvas) };
  }
  if (!still.draw) return null;
  still.draw({ hue, disc, time: 40 });
  return still.canvas;
};
