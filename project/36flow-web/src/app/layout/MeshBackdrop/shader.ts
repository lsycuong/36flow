/**
 * WebGL2 MeshBackdrop Shader Source Codes & Utilities
 * Extracted from GetLayers (ok/index.html)
 */

export const VS_SOURCE = `#version 300 es
  precision mediump float;
  layout(location = 0) in vec4 a_position;
  uniform vec2 u_resolution;
  out vec2 v_objectUV;

  void main() {
    gl_Position = a_position;
    vec2 uv = gl_Position.xy * 0.5;
    float aspect = u_resolution.x / u_resolution.y;
    if (aspect > 1.0) {
      uv.x *= aspect;
    } else {
      uv.y /= aspect;
    }
    v_objectUV = uv;
  }
`

export const FS_SOURCE = `#version 300 es
  precision mediump float;

  uniform float u_time;
  uniform vec2 u_mouse;
  uniform vec4 u_colors[10];
  uniform float u_colorsCount;
  uniform float u_distortion;
  uniform float u_swirl;
  uniform float u_grainMixer;
  uniform float u_grainOverlay;

  uniform vec2 u_resolution;

  #define MAX_WAVES 40
  uniform vec4 u_waves[MAX_WAVES]; // x, y, scale, opacity
  uniform int u_waveCount;

  in vec2 v_objectUV;
  out vec4 fragColor;

  #define TWO_PI 6.28318530718
  #define PI 3.14159265358979323846

  vec2 rotate(vec2 uv, float th) {
    return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv;
  }

  float hash21(vec2 p) {
    p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 st) {
    vec2 i = floor(st);
    vec2 f = fract(st);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    float x1 = mix(a, b, u.x);
    float x2 = mix(c, d, u.x);
    return mix(x1, x2, u.y);
  }

  float noise(vec2 n, vec2 seedOffset) {
    return valueNoise(n + seedOffset);
  }

  vec2 getPosition(int i, float t) {
    float a = float(i) * .37;
    float b = .6 + fract(float(i) / 3.) * .9;
    float c = .8 + fract(float(i + 1) / 4.);

    float x = sin(t * b + a);
    float y = cos(t * c + a * 1.5);

    return .5 + .5 * vec2(x, y);
  }

  void main() {
    vec2 uv = v_objectUV;
    uv += .5;
    vec2 grainUV = uv * 1000.;

    float grain = noise(grainUV, vec2(0.));
    float mixerGrain = .4 * u_grainMixer * (grain - .5);

    const float firstFrameOffset = 41.5;
    float t = .5 * (u_time + firstFrameOffset);

    // RippleDistortion Multi-Wave Liquid Mouse Move Effect (Pixel-perfect Cursor Alignment & 1 Ring)
    vec2 screenUV = gl_FragCoord.xy / u_resolution;
    float aspect = u_resolution.x / u_resolution.y;

    vec2 totalPush = vec2(0.0);
    const float EDGE = 0.006737947;
    const float TAU = 6.283185307179586;

    for (int i = 0; i < MAX_WAVES; i++) {
      if (i >= u_waveCount) break;
      vec4 wave = u_waves[i];
      if (wave.w <= 0.001) continue;

      vec2 wavePos = wave.xy;
      float waveScale = wave.z;
      float waveOpacity = wave.w;

      vec2 diff = screenUV - wavePos;
      diff.x *= aspect;

      vec2 p = diff / max(waveScale * 0.15, 0.001);
      float r = dot(p, p);
      if (r <= 1.0) {
        float brush = (exp(-r * 5.0) - EDGE) / (1.0 - EDGE);
        brush *= 0.55 + 0.45 * cos(sqrt(r) * PI * 2.0 * 1.0); // 1 ring
        float amount = brush * waveOpacity * waveOpacity;

        float theta = amount * 1.0 * TAU; // swirl = 1.0
        vec2 dir = vec2(sin(theta), cos(theta));
        totalPush += dir * amount * 0.22; // strength = 0.22
      }
    }
    uv += totalPush;

    float radius = smoothstep(0., 1., length(uv - .5));
    float center = 1. - radius;
    for (float i = 1.; i <= 2.; i++) {
      uv.x += u_distortion * center / i * sin(t + i * .4 * smoothstep(.0, 1., uv.y)) * cos(.2 * t + i * 2.4 * smoothstep(.0, 1., uv.y));
      uv.y += u_distortion * center / i * cos(t + i * 2. * smoothstep(.0, 1., uv.x));
    }

    vec2 uvRotated = uv;
    uvRotated -= vec2(.5);
    float angle = 3. * u_swirl * radius;
    uvRotated = rotate(uvRotated, -angle);
    uvRotated += vec2(.5);

    vec3 color = vec3(0.);
    float opacity = 0.;
    float totalWeight = 0.;

    for (int i = 0; i < 10; i++) {
      if (i >= int(u_colorsCount)) break;

      vec2 pos = getPosition(i, t) + mixerGrain;
      vec3 colorFraction = u_colors[i].rgb * u_colors[i].a;
      float opacityFraction = u_colors[i].a;

      float dist = length(uvRotated - pos);
      dist = pow(dist, 3.5);
      float weight = 1. / (dist + 1e-3);
      color += colorFraction * weight;
      opacity += opacityFraction * weight;
      totalWeight += weight;
    }

    color /= max(1e-4, totalWeight);
    opacity /= max(1e-4, totalWeight);

    float grainOverlay = valueNoise(rotate(grainUV, 1.) + vec2(3.));
    grainOverlay = mix(grainOverlay, valueNoise(rotate(grainUV, 2.) + vec2(-1.)), .5);
    grainOverlay = pow(grainOverlay, 1.3);

    float grainOverlayV = grainOverlay * 2. - 1.;
    vec3 grainOverlayColor = vec3(step(0., grainOverlayV));
    float grainOverlayStrength = u_grainOverlay * abs(grainOverlayV);
    grainOverlayStrength = pow(grainOverlayStrength, .8);
    color = mix(color, grainOverlayColor, .35 * grainOverlayStrength);

    opacity += .5 * grainOverlayStrength;
    opacity = clamp(opacity, 0., 1.);

    fragColor = vec4(color, opacity);
  }
`

export function hexToRgba(hex: string): number[] {
  const c = hex.replace('#', '')
  return [
    parseInt(c.slice(0, 2), 16) / 255,
    parseInt(c.slice(2, 4), 16) / 255,
    parseInt(c.slice(4, 6), 16) / 255,
    1.0,
  ]
}

export const DEFAULT_MESH_COLORS = ['#0c0d10', '#06070a', '#06070a', '#2e333d', '#586575']
