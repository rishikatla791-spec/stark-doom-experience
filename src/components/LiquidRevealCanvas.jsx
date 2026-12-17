import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const SIM_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

// Ping-pong fluid advection + continuous capsule brush for pure Lando Norris style liquid motion
const SIM_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uPrev;
  uniform vec2 uMouse;
  uniform vec2 uPrevMouse;
  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uHover;
  uniform float uForceReveal;
  uniform float uRadius;
  uniform float uVelocity;

  varying vec2 vUv;

  vec2 hash2(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(dot(hash2(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
          dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
      mix(dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
          dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float denom = max(dot(ba, ba), 0.000001);
    float h = clamp(dot(pa, ba) / denom, 0.0, 1.0);
    return length(pa - ba * h);
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 aspectScale = vec2(aspect, 1.0);

    // Subtle multi-octave curl advection so liquid trails ripple and melt organically
    float n1 = noise(vUv * 5.2 + vec2(uTime * 0.36, -uTime * 0.24));
    float n2 = noise(vUv * 9.0 + vec2(-uTime * 0.24, uTime * 0.42));
    vec2 curlOffset = vec2(n1, n2) * 0.0032;

    vec2 prevUv = clamp(vUv + curlOffset, 0.001, 0.999);
    float prevMask = texture2D(uPrev, prevUv).r;

    // Viscous decay: lingers as a silky liquid wake, then heals back to Iron Man
    float decay = mix(0.958, 0.975, clamp(uVelocity * 12.0, 0.0, 1.0));
    float mask = prevMask * decay;

    // Continuous capsule stroke from previous pointer to current pointer
    vec2 p = vUv * aspectScale;
    vec2 a = uPrevMouse * aspectScale;
    vec2 b = uMouse * aspectScale;
    float dist = sdSegment(p, a, b);

    float edgeNoise = noise(vUv * 7.4 + uTime * 0.95) * 0.034
                    + noise(vUv * 15.0 - uTime * 1.35) * 0.014;
    float dynamicRadius = uRadius + clamp(uVelocity * 0.48, 0.0, 0.085);
    float brush = smoothstep(dynamicRadius + 0.075, max(dynamicRadius - 0.04, 0.001), dist + edgeNoise);

    mask = max(mask, brush * uHover);
    mask = mix(mask, 1.0, uForceReveal);

    gl_FragColor = vec4(clamp(mask, 0.0, 1.0), 0.0, 0.0, 1.0);
  }
`;

const COMP_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

// Composite Iron Man -> Liquid Doctor Doom with refraction, chromatic rim, and alpha containment
const COMP_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uIronTex;
  uniform sampler2D uDoomTex;
  uniform sampler2D uMaskTex;
  uniform vec2 uResolution;
  uniform vec2 uImageRes;
  uniform vec2 uMouse;
  uniform float uTime;
  uniform float uForceReveal;

  varying vec2 vUv;

  vec2 getContainUv(vec2 uv, vec2 res, vec2 imgRes) {
    float screenAspect = res.x / max(res.y, 1.0);
    float imgAspect = imgRes.x / max(imgRes.y, 1.0);
    vec2 outUv = uv;

    // Leave gentle breathing room at top/bottom for navbar & telemetry bar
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

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 texel = 1.0 / max(uResolution, vec2(1.0));
    float mCenter = texture2D(uMaskTex, vUv).r;

    // Mask spatial gradient drives liquid meniscus refraction & chromatic split
    float mL = texture2D(uMaskTex, vUv - vec2(texel.x * 5.0, 0.0)).r;
    float mR = texture2D(uMaskTex, vUv + vec2(texel.x * 5.0, 0.0)).r;
    float mD = texture2D(uMaskTex, vUv - vec2(0.0, texel.y * 5.0)).r;
    float mU = texture2D(uMaskTex, vUv + vec2(0.0, texel.y * 5.0)).r;
    vec2 grad = vec2(mR - mL, mU - mD);
    float edgeStrength = clamp(length(grad) * 3.8, 0.0, 1.0);

    float ripple = (vnoise(vUv * 18.0 + uTime * 1.15) - 0.5) * 0.055;
    float liquidMask = smoothstep(0.24, 0.56, mCenter + ripple * edgeStrength);

    // Subtle pointer parallax depth
    vec2 parallax = (uMouse - 0.5) * 0.015;
    vec2 baseUv = getContainUv(vUv + parallax, uResolution, uImageRes);

    // Liquid refraction & RGB dispersion strictly along the moving boundary
    vec2 refractUv = baseUv - grad * 0.042;
    float chromaShift = edgeStrength * 0.0075;

    vec4 ironR = sampleBounded(uIronTex, refractUv + vec2(chromaShift, 0.0));
    vec4 ironG = sampleBounded(uIronTex, refractUv);
    vec4 ironB = sampleBounded(uIronTex, refractUv - vec2(chromaShift, 0.0));
    vec4 ironCol = vec4(ironR.r, ironG.g, ironB.b, ironG.a);

    vec2 doomUv = refractUv - grad * 0.014;
    vec4 doomR = sampleBounded(uDoomTex, doomUv - vec2(chromaShift * 1.2, 0.0));
    vec4 doomG = sampleBounded(uDoomTex, doomUv);
    vec4 doomB = sampleBounded(uDoomTex, doomUv + vec2(chromaShift * 1.2, 0.0));
    vec4 doomCol = vec4(doomR.r, doomG.g, doomB.b, doomG.a);

    vec4 blended = mix(ironCol, doomCol, liquidMask);
    vec3 color = blended.rgb;
    float alpha = blended.a;

    // Molten emerald specular rim along liquid contour (only where subject exists)
    float rimMask = smoothstep(0.18, 0.5, liquidMask) * (1.0 - smoothstep(0.5, 0.88, liquidMask));
    vec3 rimGlow = vec3(0.13, 1.0, 0.42) * rimMask * (0.45 + edgeStrength * 0.9) * alpha;
    color += rimGlow * (1.0 - uForceReveal * 0.85);

    // Subtle bottom fade so legs melt cleanly into the bottom telemetry bar
    float bottomFade = smoothstep(0.0, 0.14, vUv.y);
    alpha *= bottomFade;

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

    const orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const simScale = 0.5;
    const simRtOpts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: false,
      stencilBuffer: false,
    };
    let rtA = new THREE.WebGLRenderTarget(
      Math.max(2, Math.floor(width * simScale)),
      Math.max(2, Math.floor(height * simScale)),
      simRtOpts
    );
    let rtB = rtA.clone();

    const loader = new THREE.TextureLoader();
    const imageRes = new THREE.Vector2(840, 1120);

    const ironTex = loader.load(ironSrc, (tex) => {
      if (tex.image) {
        imageRes.set(tex.image.width, tex.image.height);
      }
    });
    const doomTex = loader.load(doomSrc);

    ironTex.minFilter = THREE.LinearFilter;
    ironTex.magFilter = THREE.LinearFilter;
    doomTex.minFilter = THREE.LinearFilter;
    doomTex.magFilter = THREE.LinearFilter;

    const quadGeo = new THREE.PlaneGeometry(2, 2);

    const simMaterial = new THREE.ShaderMaterial({
      vertexShader: SIM_VERT,
      fragmentShader: SIM_FRAG,
      uniforms: {
        uPrev: { value: rtA.texture },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uPrevMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uResolution: { value: new THREE.Vector2(width, height) },
        uTime: { value: 0 },
        uHover: { value: 0 },
        uForceReveal: { value: 0 },
        uRadius: { value: 0.145 },
        uVelocity: { value: 0 },
      },
    });

    const compMaterial = new THREE.ShaderMaterial({
      vertexShader: COMP_VERT,
      fragmentShader: COMP_FRAG,
      transparent: true,
      uniforms: {
        uIronTex: { value: ironTex },
        uDoomTex: { value: doomTex },
        uMaskTex: { value: rtB.texture },
        uResolution: { value: new THREE.Vector2(width, height) },
        uImageRes: { value: imageRes },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uTime: { value: 0 },
        uForceReveal: { value: 0 },
      },
    });

    const simScene = new THREE.Scene();
    simScene.add(new THREE.Mesh(quadGeo, simMaterial));

    const compScene = new THREE.Scene();
    compScene.add(new THREE.Mesh(quadGeo, compMaterial));

    const targetMouse = new THREE.Vector2(0.5, 0.5);
    const smoothMouse = new THREE.Vector2(0.5, 0.5);
    const prevSmoothMouse = new THREE.Vector2(0.5, 0.5);
    let targetHover = 0;
    let smoothHover = 0;
    let smoothForce = 0;
    let isPointerInside = false;

    const updatePointer = (clientX, clientY) => {
      const rect = container.getBoundingClientRect();
      const nx = (clientX - rect.left) / Math.max(rect.width, 1);
      const ny = 1.0 - (clientY - rect.top) / Math.max(rect.height, 1);
      targetMouse.set(
        Math.min(Math.max(nx, 0), 1),
        Math.min(Math.max(ny, 0), 1)
      );
      if (!isPointerInside) {
        smoothMouse.copy(targetMouse);
        prevSmoothMouse.copy(targetMouse);
        isPointerInside = true;
      }
      targetHover = 1;
      if (onHoverChange) onHoverChange(true);
    };

    const handlePointerMove = (e) => updatePointer(e.clientX, e.clientY);
    const handlePointerLeave = () => {
      targetHover = 0;
      isPointerInside = false;
      if (onHoverChange) onHoverChange(false);
    };
    const handleTouchMove = (e) => {
      if (e.touches && e.touches[0]) {
        updatePointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerenter', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);
    container.addEventListener('touchstart', handleTouchMove, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: true });
    container.addEventListener('touchend', handlePointerLeave);

    const handleResize = () => {
      if (!container) return;
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      renderer.setSize(width, height);
      simMaterial.uniforms.uResolution.value.set(width, height);
      compMaterial.uniforms.uResolution.value.set(width, height);

      rtA.setSize(
        Math.max(2, Math.floor(width * simScale)),
        Math.max(2, Math.floor(height * simScale))
      );
      rtB.setSize(
        Math.max(2, Math.floor(width * simScale)),
        Math.max(2, Math.floor(height * simScale))
      );
    };

    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      prevSmoothMouse.copy(smoothMouse);
      smoothMouse.lerp(targetMouse, 0.22);
      smoothHover += (targetHover - smoothHover) * 0.14;
      smoothForce += (forceRevealRef.current - smoothForce) * 0.08;

      const velocity = smoothMouse.distanceTo(prevSmoothMouse);

      simMaterial.uniforms.uPrev.value = rtA.texture;
      simMaterial.uniforms.uMouse.value.copy(smoothMouse);
      simMaterial.uniforms.uPrevMouse.value.copy(prevSmoothMouse);
      simMaterial.uniforms.uTime.value = elapsed;
      simMaterial.uniforms.uHover.value = smoothHover;
      simMaterial.uniforms.uForceReveal.value = smoothForce;
      simMaterial.uniforms.uVelocity.value = velocity;

      renderer.setRenderTarget(rtB);
      renderer.render(simScene, orthoCamera);

      compMaterial.uniforms.uMaskTex.value = rtB.texture;
      compMaterial.uniforms.uMouse.value.copy(smoothMouse);
      compMaterial.uniforms.uTime.value = elapsed;
      compMaterial.uniforms.uForceReveal.value = smoothForce;

      renderer.setRenderTarget(null);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(compScene, orthoCamera);

      const temp = rtA;
      rtA = rtB;
      rtB = temp;

      if (onRevealProgress) {
        onRevealProgress({
          x: smoothMouse.x,
          y: smoothMouse.y,
          active: smoothHover > 0.1 || smoothForce > 0.1,
          forced: smoothForce > 0.5,
        });
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerenter', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      container.removeEventListener('touchstart', handleTouchMove);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handlePointerLeave);

      quadGeo.dispose();
      simMaterial.dispose();
      compMaterial.dispose();
      ironTex.dispose();
      doomTex.dispose();
      rtA.dispose();
      rtB.dispose();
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
      aria-label="Interactive Iron Man to Doctor Doom liquid reveal portrait"
    />
  );
}
