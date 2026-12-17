/**
 * Black Hole / Accretion Disk Shader from ok/marketing/index.html
 * Relativistic Gargantua Black Hole WebGL Shader
 */

export const BLACKHOLE_VS = `
attribute vec2 a_position;
varying vec2 vUv;

void main() {
  vUv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

export const BLACKHOLE_FS = `
precision highp float;

uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;    // damped pointer, [-1, 1], +y up
uniform vec2 uCenter;   // hole center offset from screen center (scene units)
uniform float uSeed;
uniform vec3 uTintA;    // logo cyan  #59dbee
uniform vec3 uTintB;    // logo pink  #fc73bf
uniform vec3 uTintC;    // logo purple (arc bottoms)
uniform float uInnerWhite; // expands brilliant white core from inside out

varying vec2 vUv;

const float DISK_IN = 2.6;   // inner disk edge (units of rs)
const float DISK_OUT = 10.0; // outer disk edge
const float CAM_DIST = 26.0;
const float FOCAL = 1.4;
const int STEPS = 110;

// ---------------------------------------------------------------- simplex 3D
// Ashima Arts / Ian McEwan simplex noise (MIT licensed).
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

// ------------------------------------------------------------ accretion disk
// Emission (rgb) + opacity (a) where a bent ray crosses the disk plane.
vec4 diskShade(vec3 hit, vec3 rd) {
  float hr = length(hit.xz);
  float ang = atan(hit.z, hit.x);

  // Keplerian differential rotation shears the noise into orbital streaks.
  // We lock the shear factor at optimal fidelity (~7.5) so the streaks never over-wind into harsh concentric rings,
  // while applying smooth continuous rotation and organic turbulence drift along the Z-axis.
  float omega = 2.8 * pow(hr, -1.5);
  const float STREAK_SHEAR = 7.5;
  float sa = ang + STREAK_SHEAR * omega + uTime * 0.32;

  // Log-polar sampling, three octaves: broad ribbons -> streaks -> fine grit.
  vec3 np = vec3(cos(sa) * 1.15, sin(sa) * 1.15, log(hr) * 4.6 - uTime * 0.05 + uSeed);
  float n = 0.52 * snoise(np)
          + 0.31 * snoise(np * vec3(2.3, 2.3, 2.7))
          + 0.17 * snoise(np * vec3(5.1, 5.1, 5.6));
  n = 0.5 + 0.5 * n;
  float streak = 0.25 + 0.75 * pow(n, 2.2);

  // Orbiting hot spots: the brightest turbulence peaks flare up.
  float clump = smoothstep(0.74, 0.95, n);

  // Density: soft inner/outer edges, thinning outward.
  float fade = smoothstep(DISK_IN, DISK_IN + 1.0, hr)
             * (1.0 - smoothstep(6.0, DISK_OUT, hr));
  float density = fade * pow(DISK_IN / hr, 1.7);

  // Temperature ramp: radiant white core -> soft cyan ice -> jade green body -> deep aquamarine trails.
  float t = clamp((hr - DISK_IN) / (DISK_OUT - DISK_IN), 0.0, 1.0);
  vec3 brand = mix(uTintA, uTintB, 0.54 + 0.46 * sin(ang - uTime * 0.05));

  // Lõi sáng trắng pha ánh xanh dương ngọc nhẹ (Soft Cyan / Icy Diamond Blue)
  vec3 coreWhite = vec3(0.98, 1.0, 1.0);
  vec3 softCyan = vec3(0.65, 0.94, 1.0); // Xanh dương ngọc nhạt cyan thanh khiết
  vec3 inner = mix(coreWhite, softCyan, smoothstep(0.02, 0.32, t));
  vec3 outer = mix(brand, uTintC, 0.70);

  // Vùng sáng trắng lan tỏa rộng hơn từ trong ra ngoài theo uInnerWhite
  float whiteCutoff = clamp(0.20 + uInnerWhite * 0.35, 0.12, 0.70);
  float whiteMix = smoothstep(0.02, whiteCutoff, t);
  vec3 base = mix(inner, brand, whiteMix);
  base = mix(base, outer, smoothstep(whiteCutoff * 0.85, 0.95, t));

  // Relativistic Doppler: approaching side beams brighter + cyan; receding side dims toward pink-purple.
  vec3 tangent = normalize(vec3(-hit.z, 0.0, hit.x));
  float dop = dot(tangent, normalize(rd));
  float beam = pow(clamp(1.0 - 0.62 * dop, 0.4, 2.2), 3.0);

  // Bảo vệ vùng sáng trắng ở tâm không bị pha màu xanh quá sớm
  float colorTintStrength = smoothstep(0.02, whiteCutoff * 0.75, t);
  base = mix(base, mix(base, uTintA, clamp(-dop * 0.36, 0.0, 0.36)), colorTintStrength);
  base = mix(base, mix(base, mix(uTintB, uTintC, 0.35), clamp(dop * 0.38, 0.0, 0.38)), colorTintStrength);

  // Vầng sáng trắng phát quang pha ánh xanh dương ngọc cyan tỏa từ sát chân trời sự kiện
  float innerGlow = exp(-(hr - DISK_IN) * 1.5) * (0.35 + uInnerWhite * 0.55);
  vec3 glowColor = mix(vec3(1.0, 1.0, 1.0), vec3(0.68, 0.95, 1.0), 0.45);
  base += glowColor * innerGlow;

  // Slow stochastic flicker - accretion is never steady.
  float flick = 0.93 + 0.07 * sin(uTime * 0.9 + sin(uTime * 0.37) * 2.2);

  float e = density * streak * beam * flick * (1.0 + 0.9 * clump);
  return vec4(base * e * 1.4, clamp(e * 1.5, 0.0, 1.0));
}

// ------------------------------------------------------- lensed background
vec3 starLayer(vec2 sc, float scale, float threshold, float sharp) {
  vec2 cell = floor(sc * scale);
  vec2 cuv = fract(sc * scale);
  float sh = hash21(cell + floor(uSeed));
  vec2 spos = vec2(hash21(cell + 7.13), hash21(cell + 3.71));
  float sd = length(cuv - spos);
  float star = step(threshold, sh) * exp(-sd * sd * sharp);
  float tw = 0.6 + 0.4 * sin(uTime * (0.3 + sh * 2.0) + sh * 41.0);
  vec3 tintC = mix(uTintA, uTintB, 0.15 + hash21(cell + 11.7) * 0.55);
  tintC = mix(vec3(0.86, 0.90, 1.0), tintC, 0.45);
  return tintC * star * tw;
}

vec3 background(vec3 dir) {
  vec3 d = normalize(dir);
  vec2 sc = vec2(atan(d.z, d.x) * 3.2, asin(clamp(d.y, -1.0, 1.0)) * 6.4);

  vec3 col = starLayer(sc, 14.0, 0.92, 380.0) * 0.6;
  col += starLayer(sc + 17.3, 31.0, 0.80, 520.0) * 0.22;

  float nn = snoise(d * 2.3 + uSeed) * 0.5 + 0.5;
  float nn2 = snoise(d * 5.9 - uSeed) * 0.5 + 0.5;
  vec3 nebula = mix(uTintA, uTintB, clamp(0.54 + 0.76 * d.x, 0.0, 1.0));
  nebula = mix(nebula, uTintC, 0.18);
  col += nebula * 0.050 * nn * nn * (0.5 + 0.5 * nn2);

  return col;
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 sp = (vUv - 0.5) * vec2(aspect, 1.0) - uCenter;

  float az = uMouse.x * 0.20;
  float el = 0.115 + uMouse.y * 0.05;
  vec3 ro = CAM_DIST * vec3(cos(el) * sin(az), sin(el), -cos(el) * cos(az));
  vec3 fwd = normalize(-ro);
  vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, fwd);
  vec3 rd = normalize(fwd * FOCAL + right * sp.x + up * sp.y);

  vec3 pos = ro;
  float b = dot(ro, rd);
  float disc = b * b - (dot(ro, ro) - 225.0);
  if (disc > 0.0) {
    float tEnter = -b - sqrt(disc);
    if (tEnter > 0.0) pos = ro + rd * tEnter;
  }

  vec3 hv = cross(pos, rd);
  float h2 = dot(hv, hv);

  vec3 vel = rd;
  vec3 col = vec3(0.0);
  float through = 1.0;
  bool captured = false;

  for (int i = 0; i < STEPS; i++) {
    float r2 = dot(pos, pos);
    float r = sqrt(r2);

    if (r < 1.0) { captured = true; break; }
    if (r > 15.5 && dot(pos, vel) > 0.0) break;

    float dt = clamp(0.30 * (r - 1.0), 0.04, 0.8);
    vel += (-1.5 * h2 * pos / (r2 * r2 * r)) * dt;
    vec3 next = pos + vel * dt;

    if (pos.y * next.y < 0.0) {
      vec3 hit = mix(pos, next, pos.y / (pos.y - next.y));
      float hr = length(hit.xz);
      if (hr > DISK_IN && hr < DISK_OUT) {
        vec4 e = diskShade(hit, vel);
        col += e.rgb * through;
        through *= 1.0 - e.a;
        if (through < 0.03) break;
      }
    }
    pos = next;
  }

  if (!captured) col += background(vel) * through;

  vec2 hp = sp * vec2(1.0, 1.9);
  float halo = exp(-length(hp) * 3.2) * 0.10 + exp(-length(hp) * 7.5) * 0.09;
  vec3 brandHalo = mix(mix(uTintA, uTintB, 0.55), uTintC, 0.18);
  col += brandHalo * halo * smoothstep(0.10, 0.17, length(sp));

  col = 1.0 - exp(-col * 1.7);
  col *= 0.94 + 0.12 * hash21(gl_FragCoord.xy * 0.71);
  col += (hash21(gl_FragCoord.xy) - 0.5) * 0.004;

  gl_FragColor = vec4(col, 1.0);
}
`
