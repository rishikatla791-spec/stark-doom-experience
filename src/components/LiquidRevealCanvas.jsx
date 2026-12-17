import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const BASE_VERT = /* glsl */ `
  uniform vec2 uTexelSize;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;

  void main() {
    vUv = uv;
    vL = vUv - vec2(uTexelSize.x, 0.0);
    vR = vUv + vec2(uTexelSize.x, 0.0);
    vT = vUv + vec2(0.0, uTexelSize.y);
    vB = vUv - vec2(0.0, uTexelSize.y);
    gl_Position = vec4(position, 1.0);
  }
`;

const SPLAT_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uTarget;
  uniform float uAspect;
  uniform vec2 uPoint;
  uniform vec2 uPrevPoint;
  uniform vec3 uValue;
  uniform float uRadius;

  varying vec2 vUv;

  float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float denom = max(dot(ba, ba), 0.0000001);
    float h = clamp(dot(pa, ba) / denom, 0.0, 1.0);
    return length(pa - ba * h);
  }

  void main() {
    vec2 p = vUv * vec2(uAspect, 1.0);
    vec2 a = uPrevPoint * vec2(uAspect, 1.0);
    vec2 b = uPoint * vec2(uAspect, 1.0);

    float d = sdSegment(p, a, b);
    float splat = exp(-(d * d) / max(uRadius, 0.00005));
    vec3 base = texture2D(uTarget, vUv).xyz;
    gl_FragColor = vec4(base + splat * uValue, 1.0);
  }
`;

const CURL_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uVelocity;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;

  void main() {
    float L = texture2D(uVelocity, vL).y;
    float R = texture2D(uVelocity, vR).y;
    float T = texture2D(uVelocity, vT).x;
    float B = texture2D(uVelocity, vB).x;
    float vorticity = R - L - T + B;
    gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
  }
`;

const VORTICITY_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform float uCurlStrength;
  uniform float uDt;

  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;

  void main() {
    float L = texture2D(uCurl, vL).x;
    float R = texture2D(uCurl, vR).x;
    float T = texture2D(uCurl, vT).x;
    float B = texture2D(uCurl, vB).x;
    float C = texture2D(uCurl, vUv).x;

    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 0.0001;
    force *= uCurlStrength * C;
    force.y *= -1.0;

    vec2 vel = texture2D(uVelocity, vUv).xy;
    vel += force * uDt;
    vel = clamp(vel, vec2(-600.0), vec2(600.0));
    gl_FragColor = vec4(vel, 0.0, 1.0);
  }
`;

const DIVERGENCE_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uVelocity;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;

  void main() {
    float L = texture2D(uVelocity, vL).x;
    float R = texture2D(uVelocity, vR).x;
    float T = texture2D(uVelocity, vT).y;
    float B = texture2D(uVelocity, vB).y;

    vec2 C = texture2D(uVelocity, vUv).xy;
    if (vL.x < 0.0) L = -C.x;
    if (vR.x > 1.0) R = -C.x;
    if (vT.y > 1.0) T = -C.y;
    if (vB.y < 0.0) B = -C.y;

    float div = 0.5 * (R - L + T - B);
    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
  }
`;

const CLEAR_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform float uValue;
  varying vec2 vUv;

  void main() {
    gl_FragColor = uValue * texture2D(uTexture, vUv);
  }
`;

const PRESSURE_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;

  void main() {
    float L = texture2D(uPressure, vL).x;
    float R = texture2D(uPressure, vR).x;
    float T = texture2D(uPressure, vT).x;
    float B = texture2D(uPressure, vB).x;
    float divergence = texture2D(uDivergence, vUv).x;
    float pressure = (L + R + B + T - divergence) * 0.25;
    gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
  }
`;

const GRADIENT_SUBTRACT_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uPressure;
  uniform sampler2D uVelocity;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;

  void main() {
    float L = texture2D(uPressure, vL).x;
    float R = texture2D(uPressure, vR).x;
    float T = texture2D(uPressure, vT).x;
    float B = texture2D(uPressure, vB).x;
    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity.xy -= vec2(R - L, T - B);
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`;

const ADVECT_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform vec2 uVelTexelSize;
  uniform float uDt;
  uniform float uDissipation;

  varying vec2 vUv;

  void main() {
    vec2 coord = vUv - uDt * texture2D(uVelocity, vUv).xy * uVelTexelSize;
    vec4 result = texture2D(uSource, clamp(coord, vec2(0.001), vec2(0.999)));
    float decay = 1.0 + uDissipation * uDt;
    gl_FragColor = result / decay;
  }
`;

// Cursor-local (~180px) low-viscosity watery liquid lens revealing Doom only beneath pointer
const COMP_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uIronTex;
  uniform sampler2D uDoomTex;
  uniform sampler2D uDyeTex;
  uniform sampler2D uVelTex;
  uniform vec2 uResolution;
  uniform vec2 uImageRes;
  uniform vec2 uMouse;
  uniform vec2 uSmoothMouse;
  uniform float uHoverStrength;
  uniform float uCursorSpeed;
  uniform float uTime;
  uniform float uForceReveal;

  varying vec2 vUv;

  vec2 getContainUv(vec2 uv, vec2 res, vec2 imgRes) {
    float screenAspect = res.x / max(res.y, 1.0);
    float imgAspect = imgRes.x / max(imgRes.y, 1.0);
    vec2 outUv = uv;
    float fitScale = 1.04;
    if (screenAspect > imgAspect) {
      outUv.x = (uv.x - 0.5) * (screenAspect / imgAspect) * fitScale + 0.5;
      outUv.y = (uv.y - 0.5) * fitScale + 0.5;
    } else {
      outUv.x = (uv.x - 0.5) * fitScale + 0.5;
      outUv.y = (uv.y - 0.5) * (imgAspect / screenAspect) * fitScale + 0.5;
    }
    return outUv;
  }

  vec4 sampleBounded(sampler2D tex, vec2 uv) {
    if (uv.x < 0.001 || uv.x > 0.999 || uv.y < 0.001 || uv.y > 0.999) {
      return vec4(0.0);
    }
    return texture2D(tex, uv);
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 texel = 1.0 / max(uResolution, vec2(1.0));

    float dye = texture2D(uDyeTex, vUv).r;
    vec2 vel = texture2D(uVelTex, vUv).xy;
    float velMag = clamp(length(vel) * 0.015, 0.0, 1.0);

    // Organic watery warp around the pointer using live Navier-Stokes velocity + gentle animated FBM
    vec2 fbmWarp = vec2(
      fbm(vUv * 9.5 + vec2(uTime * 0.85, -uTime * 0.55)) - 0.5,
      fbm(vUv * 9.5 + vec2(-uTime * 0.65, uTime * 0.75)) - 0.5
    );
    vec2 fluidOffsetPx = vel * 0.45 + fbmWarp * (36.0 + uCursorSpeed * 28.0);

    // Contained cursor-local lens (~175px base radius, slightly breathing with cursor speed)
    vec2 deltaPx = (vUv - uSmoothMouse) * uResolution;
    float distPx = length(deltaPx + fluidOffsetPx);
    float rawDistPx = length(deltaPx);

    float lensRadius = (152.0 + clamp(uCursorSpeed * 38.0, 0.0, 40.0)) * uHoverStrength;
    float lensMask = smoothstep(lensRadius + 34.0, max(lensRadius - 42.0, 1.0), distPx) * uHoverStrength;

    // Fast-dissipating Navier-Stokes wake strictly clamped within a 220px local envelope
    float envelope = smoothstep(230.0, 130.0, rawDistPx);
    float wakeMask = smoothstep(0.14, 0.42, dye) * envelope * uHoverStrength;

    float localReveal = clamp(max(lensMask, wakeMask), 0.0, 1.0);
    float fluidMask = mix(localReveal, 1.0, uForceReveal);

    // Compute spatial gradient of localReveal for watery surface meniscus & subtle ripple
    float dL = texture2D(uDyeTex, vUv - vec2(texel.x * 3.0, 0.0)).r;
    float dR = texture2D(uDyeTex, vUv + vec2(texel.x * 3.0, 0.0)).r;
    float dD = texture2D(uDyeTex, vUv - vec2(0.0, texel.y * 3.0)).r;
    float dU = texture2D(uDyeTex, vUv + vec2(0.0, texel.y * 3.0)).r;
    vec2 dyeGrad = clamp(vec2(dR - dL, dU - dD), vec2(-0.35), vec2(0.35));

    // Radial watery lens normal inside the 220px active patch
    vec2 radialDir = normalize(deltaPx + vec2(0.0001));
    float borderWeight = smoothstep(0.02, 0.48, localReveal) * (1.0 - smoothstep(0.52, 0.98, localReveal));

    // Subtle pointer parallax
    vec2 parallax = (uSmoothMouse - 0.5) * 0.012;
    vec2 baseUv = getContainUv(vUv + parallax, uResolution, uImageRes);

    // Thin, watery low-viscosity refraction localized solely to the cursor patch
    vec2 waterRipple = (
      (vel * 0.00014) -
      dyeGrad * 0.004 +
      radialDir * borderWeight * 0.0065 +
      fbmWarp * localReveal * 0.0045
    ) * (1.0 - uForceReveal);

    float chroma = (borderWeight * 0.0024 + velMag * 0.0012 * envelope) * (1.0 - uForceReveal);

    vec4 ironR = sampleBounded(uIronTex, baseUv + waterRipple + vec2(chroma, 0.0));
    vec4 ironG = sampleBounded(uIronTex, baseUv + waterRipple);
    vec4 ironB = sampleBounded(uIronTex, baseUv + waterRipple - vec2(chroma, 0.0));
    vec4 ironCol = vec4(ironR.r, ironG.g, ironB.b, ironG.a);

    vec4 doomR = sampleBounded(uDoomTex, baseUv + waterRipple * 0.7 - vec2(chroma, 0.0));
    vec4 doomG = sampleBounded(uDoomTex, baseUv + waterRipple * 0.7);
    vec4 doomB = sampleBounded(uDoomTex, baseUv + waterRipple * 0.7 + vec2(chroma, 0.0));
    vec4 doomCol = vec4(doomR.r, doomG.g, doomB.b, doomG.a);

    vec4 blended = mix(ironCol, doomCol, fluidMask);
    vec3 color = blended.rgb;
    float alpha = blended.a;

    // Delicate watery specular rim strictly along the local liquid lens edge
    float shimmer = borderWeight * (0.35 + velMag * 0.45) * alpha * (1.0 - uForceReveal);
    color += vec3(0.42, 1.0, 0.68) * shimmer * 0.36;

    // Subtle bottom fade into telemetry bar
    alpha *= smoothstep(0.0, 0.14, vUv.y);

    gl_FragColor = vec4(color, alpha);
  }
`;

export default function LiquidRevealCanvas({
  ironSrc,
  doomSrc,
  forceReveal = false,
  onHoverChange,
  onRevealProgress,
}) {
  const containerRef = useRef(null);
  const forceRevealRef = useRef(forceReveal ? 1 : 0);

  useEffect(() => {
    forceRevealRef.current = forceReveal ? 1 : 0;
  }, [forceReveal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const gl = renderer.getContext();
    const hasFloatExt =
      gl.getExtension('EXT_color_buffer_float') ||
      gl.getExtension('EXT_color_buffer_half_float');
    const simTexType = hasFloatExt ? THREE.HalfFloatType : THREE.FloatType;

    const orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const SIM_RES = 160;
    const DYE_RES = 512;

    const makeFBO = (w, h, filter = THREE.LinearFilter) =>
      new THREE.WebGLRenderTarget(w, h, {
        minFilter: filter,
        magFilter: filter,
        format: THREE.RGBAFormat,
        type: simTexType,
        depthBuffer: false,
        stencilBuffer: false,
      });

    const makeDoubleFBO = (w, h, filter = THREE.LinearFilter) => {
      let read = makeFBO(w, h, filter);
      let write = makeFBO(w, h, filter);
      return {
        width: w,
        height: h,
        texelSize: new THREE.Vector2(1 / w, 1 / h),
        get read() {
          return read;
        },
        get write() {
          return write;
        },
        swap() {
          const tmp = read;
          read = write;
          write = tmp;
        },
        dispose() {
          read.dispose();
          write.dispose();
        },
      };
    };

    const getSimDims = (baseRes) => {
      const aspect = width / Math.max(height, 1);
      return aspect >= 1
        ? { w: Math.round(baseRes * aspect), h: baseRes }
        : { w: baseRes, h: Math.round(baseRes / aspect) };
    };

    const simDim = getSimDims(SIM_RES);
    const dyeDim = getSimDims(DYE_RES);

    let velocity = makeDoubleFBO(simDim.w, simDim.h, THREE.LinearFilter);
    let dye = makeDoubleFBO(dyeDim.w, dyeDim.h, THREE.LinearFilter);
    let pressure = makeDoubleFBO(simDim.w, simDim.h, THREE.NearestFilter);
    let divergence = makeFBO(simDim.w, simDim.h, THREE.NearestFilter);
    let curl = makeFBO(simDim.w, simDim.h, THREE.NearestFilter);

    const loader = new THREE.TextureLoader();
    const imageRes = new THREE.Vector2(840, 1120);
    const ironTex = loader.load(ironSrc, (tex) => {
      if (tex.image) imageRes.set(tex.image.width, tex.image.height);
    });
    const doomTex = loader.load(doomSrc);
    ironTex.minFilter = THREE.LinearFilter;
    ironTex.magFilter = THREE.LinearFilter;
    doomTex.minFilter = THREE.LinearFilter;
    doomTex.magFilter = THREE.LinearFilter;

    const quadGeo = new THREE.PlaneGeometry(2, 2);

    const createPass = (fragmentShader, uniforms = {}, transparent = false) => {
      const mat = new THREE.ShaderMaterial({
        vertexShader: BASE_VERT,
        fragmentShader,
        transparent,
        uniforms: {
          uTexelSize: { value: velocity.texelSize },
          ...uniforms,
        },
      });
      const scene = new THREE.Scene();
      scene.add(new THREE.Mesh(quadGeo, mat));
      return { mat, scene };
    };

    const splatPass = createPass(SPLAT_FRAG, {
      uTarget: { value: null },
      uAspect: { value: width / Math.max(height, 1) },
      uPoint: { value: new THREE.Vector2(0.5, 0.5) },
      uPrevPoint: { value: new THREE.Vector2(0.5, 0.5) },
      uValue: { value: new THREE.Vector3() },
      uRadius: { value: 0.002 },
    });

    const curlPass = createPass(CURL_FRAG, { uVelocity: { value: null } });
    const vorticityPass = createPass(VORTICITY_FRAG, {
      uVelocity: { value: null },
      uCurl: { value: null },
      uCurlStrength: { value: 16.0 },
      uDt: { value: 0.016 },
    });
    const divergencePass = createPass(DIVERGENCE_FRAG, { uVelocity: { value: null } });
    const clearPass = createPass(CLEAR_FRAG, {
      uTexture: { value: null },
      uValue: { value: 0.8 },
    });
    const pressurePass = createPass(PRESSURE_FRAG, {
      uPressure: { value: null },
      uDivergence: { value: null },
    });
    const gradSubPass = createPass(GRADIENT_SUBTRACT_FRAG, {
      uPressure: { value: null },
      uVelocity: { value: null },
    });
    const advectPass = createPass(ADVECT_FRAG, {
      uVelocity: { value: null },
      uSource: { value: null },
      uVelTexelSize: { value: velocity.texelSize },
      uDt: { value: 0.016 },
      uDissipation: { value: 0.85 },
    });
    const compPass = createPass(
      COMP_FRAG,
      {
        uIronTex: { value: ironTex },
        uDoomTex: { value: doomTex },
        uDyeTex: { value: null },
        uVelTex: { value: null },
        uResolution: { value: new THREE.Vector2(width, height) },
        uImageRes: { value: imageRes },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uSmoothMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uHoverStrength: { value: 0 },
        uCursorSpeed: { value: 0 },
        uTime: { value: 0 },
        uForceReveal: { value: 0 },
      },
      true
    );

    const blit = (pass, target) => {
      renderer.setRenderTarget(target);
      renderer.render(pass.scene, orthoCamera);
    };

    const pointer = {
      x: 0.5,
      y: 0.5,
      prevX: 0.5,
      prevY: 0.5,
      smoothX: 0.5,
      smoothY: 0.5,
      dx: 0,
      dy: 0,
      speed: 0,
      moved: false,
      inside: false,
      lastMoveAt: 0,
    };

    let smoothForce = 0;
    let smoothHover = 0;

    // Check if pointer is actually over the central portrait column (rough ~46% center width)
    // so hovering empty black margins doesn't falsely light up telemetry
    const handlePointer = (clientX, clientY) => {
      const rect = container.getBoundingClientRect();
      const nx = Math.min(Math.max((clientX - rect.left) / Math.max(rect.width, 1), 0), 1);
      const ny = Math.min(Math.max(1.0 - (clientY - rect.top) / Math.max(rect.height, 1), 0), 1);

      const portraitHalfSpan = Math.min(0.28, (height * 0.34) / Math.max(width, 1));
      const overPortrait = Math.abs(nx - 0.5) <= portraitHalfSpan && ny >= 0.04 && ny <= 0.94;

      if (!pointer.inside) {
        pointer.prevX = nx;
        pointer.prevY = ny;
        pointer.smoothX = nx;
        pointer.smoothY = ny;
      } else {
        pointer.prevX = pointer.x;
        pointer.prevY = pointer.y;
      }
      pointer.inside = overPortrait;
      pointer.x = nx;
      pointer.y = ny;

      const aspect = width / Math.max(height, 1);
      pointer.dx = (pointer.x - pointer.prevX) * aspect;
      pointer.dy = pointer.y - pointer.prevY;
      const d = Math.hypot(pointer.dx, pointer.dy);
      if (d > 0.0001 && overPortrait) {
        pointer.moved = true;
        pointer.speed = Math.min(d * 35, 1.5);
        pointer.lastMoveAt = performance.now();
      }

      if (onHoverChange) onHoverChange(overPortrait);
    };

    const onMouseMove = (e) => handlePointer(e.clientX, e.clientY);
    const onMouseLeave = () => {
      pointer.inside = false;
      if (onHoverChange) onHoverChange(false);
    };
    const onTouchMove = (e) => {
      if (e.touches && e.touches[0]) {
        handlePointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    container.addEventListener('pointermove', onMouseMove);
    container.addEventListener('pointerenter', onMouseMove);
    container.addEventListener('pointerleave', onMouseLeave);
    container.addEventListener('touchstart', onTouchMove, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: true });
    container.addEventListener('touchend', onMouseLeave);

    const handleResize = () => {
      if (!container) return;
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      renderer.setSize(width, height);
      splatPass.mat.uniforms.uAspect.value = width / Math.max(height, 1);
      compPass.mat.uniforms.uResolution.value.set(width, height);
    };

    window.addEventListener('resize', handleResize);

    let lastTime = performance.now();
    let elapsed = 0;
    let rafId = 0;

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.025);
      lastTime = now;
      elapsed += dt;

      // Smooth cursor tracking & organic heal-back when cursor leaves
      pointer.smoothX += (pointer.x - pointer.smoothX) * 0.28;
      pointer.smoothY += (pointer.y - pointer.smoothY) * 0.28;
      pointer.speed *= 0.9;

      const targetHover = pointer.inside ? 1.0 : 0.0;
      const hoverLerp = pointer.inside ? 0.18 : 0.085;
      smoothHover += (targetHover - smoothHover) * hoverLerp;
      smoothForce += (forceRevealRef.current - smoothForce) * 0.09;

      const aspect = width / Math.max(height, 1);

      // 1. Localized watery velocity & short-lived wake splat
      if (pointer.moved) {
        const speed = Math.hypot(pointer.dx, pointer.dy);
        const radius = THREE.MathUtils.clamp(0.0012 + speed * 0.014, 0.0012, 0.0028);
        const velForce = 2100;

        splatPass.mat.uniforms.uAspect.value = aspect;
        splatPass.mat.uniforms.uPoint.value.set(pointer.x, pointer.y);
        splatPass.mat.uniforms.uPrevPoint.value.set(pointer.prevX, pointer.prevY);
        splatPass.mat.uniforms.uTexelSize.value = velocity.texelSize;

        splatPass.mat.uniforms.uTarget.value = velocity.read.texture;
        splatPass.mat.uniforms.uValue.value.set(pointer.dx * velForce, pointer.dy * velForce, 0);
        splatPass.mat.uniforms.uRadius.value = radius;
        blit(splatPass, velocity.write);
        velocity.swap();

        splatPass.mat.uniforms.uTexelSize.value = dye.texelSize;
        splatPass.mat.uniforms.uTarget.value = dye.read.texture;
        splatPass.mat.uniforms.uValue.value.set(0.75, 0.75, 0.75);
        splatPass.mat.uniforms.uRadius.value = radius * 1.1;
        blit(splatPass, dye.write);
        dye.swap();

        pointer.moved = false;
      }

      // 2. Curl & Vorticity
      curlPass.mat.uniforms.uTexelSize.value = velocity.texelSize;
      curlPass.mat.uniforms.uVelocity.value = velocity.read.texture;
      blit(curlPass, curl);

      vorticityPass.mat.uniforms.uTexelSize.value = velocity.texelSize;
      vorticityPass.mat.uniforms.uVelocity.value = velocity.read.texture;
      vorticityPass.mat.uniforms.uCurl.value = curl.texture;
      vorticityPass.mat.uniforms.uDt.value = dt;
      blit(vorticityPass, velocity.write);
      velocity.swap();

      // 3. Divergence
      divergencePass.mat.uniforms.uTexelSize.value = velocity.texelSize;
      divergencePass.mat.uniforms.uVelocity.value = velocity.read.texture;
      blit(divergencePass, divergence);

      // 4. Pressure solve
      clearPass.mat.uniforms.uTexelSize.value = pressure.texelSize;
      clearPass.mat.uniforms.uTexture.value = pressure.read.texture;
      blit(clearPass, pressure.write);
      pressure.swap();

      pressurePass.mat.uniforms.uTexelSize.value = velocity.texelSize;
      pressurePass.mat.uniforms.uDivergence.value = divergence.texture;
      for (let i = 0; i < 16; i++) {
        pressurePass.mat.uniforms.uPressure.value = pressure.read.texture;
        blit(pressurePass, pressure.write);
        pressure.swap();
      }

      // 5. Gradient subtract
      gradSubPass.mat.uniforms.uTexelSize.value = velocity.texelSize;
      gradSubPass.mat.uniforms.uPressure.value = pressure.read.texture;
      gradSubPass.mat.uniforms.uVelocity.value = velocity.read.texture;
      blit(gradSubPass, velocity.write);
      velocity.swap();

      // 6. Fast-dissipating, low-viscosity localized advection
      advectPass.mat.uniforms.uVelTexelSize.value = velocity.texelSize;
      advectPass.mat.uniforms.uTexelSize.value = velocity.texelSize;
      advectPass.mat.uniforms.uVelocity.value = velocity.read.texture;
      advectPass.mat.uniforms.uSource.value = velocity.read.texture;
      advectPass.mat.uniforms.uDt.value = dt;
      advectPass.mat.uniforms.uDissipation.value = 1.1;
      blit(advectPass, velocity.write);
      velocity.swap();

      // Fast heal-back on wake dye (2.4 dissipation -> lingers ~0.4s locally then heals)
      advectPass.mat.uniforms.uVelTexelSize.value = velocity.texelSize;
      advectPass.mat.uniforms.uTexelSize.value = dye.texelSize;
      advectPass.mat.uniforms.uVelocity.value = velocity.read.texture;
      advectPass.mat.uniforms.uSource.value = dye.read.texture;
      advectPass.mat.uniforms.uDissipation.value = 2.4;
      blit(advectPass, dye.write);
      dye.swap();

      // 7. Composite Iron Man with localized watery Doom lens
      compPass.mat.uniforms.uDyeTex.value = dye.read.texture;
      compPass.mat.uniforms.uVelTex.value = velocity.read.texture;
      compPass.mat.uniforms.uMouse.value.set(pointer.x, pointer.y);
      compPass.mat.uniforms.uSmoothMouse.value.set(pointer.smoothX, pointer.smoothY);
      compPass.mat.uniforms.uHoverStrength.value = smoothHover;
      compPass.mat.uniforms.uCursorSpeed.value = pointer.speed;
      compPass.mat.uniforms.uTime.value = elapsed;
      compPass.mat.uniforms.uForceReveal.value = smoothForce;

      renderer.setRenderTarget(null);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(compPass.scene, orthoCamera);

      if (onRevealProgress) {
        onRevealProgress({
          x: pointer.smoothX,
          y: pointer.smoothY,
          active: smoothHover > 0.08 || smoothForce > 0.1,
          forced: smoothForce > 0.5,
        });
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('pointermove', onMouseMove);
      container.removeEventListener('pointerenter', onMouseMove);
      container.removeEventListener('pointerleave', onMouseLeave);
      container.removeEventListener('touchstart', onTouchMove);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onMouseLeave);

      quadGeo.dispose();
      [
        splatPass,
        curlPass,
        vorticityPass,
        divergencePass,
        clearPass,
        pressurePass,
        gradSubPass,
        advectPass,
        compPass,
      ].forEach((p) => p.mat.dispose());

      velocity.dispose();
      dye.dispose();
      pressure.dispose();
      divergence.dispose();
      curl.dispose();
      ironTex.dispose();
      doomTex.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [ironSrc, doomSrc, onHoverChange, onRevealProgress]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full select-none touch-none"
      aria-label="Interactive Iron Man to Doctor Doom cursor-local WebGL liquid lens reveal"
    />
  );
}
