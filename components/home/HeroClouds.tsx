"use client";

import { useEffect, useRef } from "react";

/**
 * Drifting clouds over the home hero photo: a camera flies slowly through a field of soft cloud sprites and leans with the
 * pointer (after mrdoob's "clouds" WebGL demo). It sits above the photo and below the hero's darkening gradient, so the
 * headline and quote bar keep their contrast.
 *
 * Light on purpose: three.js loads only once the page is idle, the cloud texture is drawn here (no image download), fewer
 * clouds are drawn on small or low-memory devices, drawing pauses while the hero is off screen or the tab is hidden, and
 * nothing runs for visitors who prefer reduced motion (they keep the still photo).
 */
const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const fragmentShader = `
  uniform sampler2D map;
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;
  varying vec2 vUv;
  void main() {
    float depth = gl_FragCoord.z / gl_FragCoord.w;
    float fogFactor = smoothstep(fogNear, fogFar, depth);
    gl_FragColor = texture2D(map, vUv);
    gl_FragColor.w *= pow(gl_FragCoord.z, 20.0);
    gl_FragColor = mix(gl_FragColor, vec4(fogColor, gl_FragColor.w), fogFactor);
  }
`;

/** One soft cloud puff: overlapping white radial gradients on a transparent square. */
function cloudCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d")!;
  // A fixed pattern (no Math.random) so every visit draws the same puff.
  const blobs = [
    [0.5, 0.55, 0.36, 0.9], [0.36, 0.5, 0.24, 0.7], [0.64, 0.48, 0.26, 0.7], [0.46, 0.38, 0.2, 0.55],
    [0.6, 0.62, 0.22, 0.6], [0.3, 0.62, 0.18, 0.45], [0.72, 0.6, 0.16, 0.45], [0.54, 0.3, 0.14, 0.4],
  ];
  for (const [x, y, r, a] of blobs) {
    const gradient = context.createRadialGradient(x * size, y * size, 0, x * size, y * size, r * size);
    gradient.addColorStop(0, `rgba(255,255,255,${a})`);
    gradient.addColorStop(0.55, `rgba(255,255,255,${a * 0.45})`);
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  }
  return canvas;
}

export default function HeroClouds({ fogColor = 0x4584b4 }: { fogColor?: number }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Large screens with a mouse only (December 2026): on phones and tablets the 3D library (about 290 KB) and the drawing cost more
    // than the faint clouds add, so they keep the still photo.
    if (window.innerWidth < 1024 || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    // Some browsers or devices have no WebGL; the photo then stays as it is.
    const probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return;

    let disposed = false;
    let cleanup = () => {};
    void (async () => {
      const idleWindow = window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number };
      await new Promise<void>((resolve) => {
        if (idleWindow.requestIdleCallback) idleWindow.requestIdleCallback(() => resolve(), { timeout: 2000 });
        else window.setTimeout(resolve, 400);
      });
      if (disposed) return;
      const [THREE, { mergeGeometries }] = await Promise.all([
        import("three"),
        import("three/addons/utils/BufferGeometryUtils.js"),
      ]);
      if (disposed) return;

      const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
      const small = window.innerWidth < 760;
      const lowEnd = small || memory <= 4;
      // Clouds per field (two fields are chained so the flight loops); the demo uses 8000.
      const count = small ? 2200 : memory <= 4 ? 3500 : 8000;
      const depth = 8000;

      const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowEnd ? 1 : 1.5));
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.setAttribute("aria-hidden", "true");
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 1, 3000);
      camera.position.z = 6000;
      const fog = new THREE.Fog(fogColor, -100, 3000);

      const texture = new THREE.CanvasTexture(cloudCanvas());
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipMapLinearFilter;

      const material = new THREE.ShaderMaterial({
        uniforms: {
          map: { value: texture },
          fogColor: { value: fog.color },
          fogNear: { value: fog.near },
          fogFar: { value: fog.far },
        },
        vertexShader,
        fragmentShader,
        depthWrite: false,
        depthTest: false,
        transparent: true,
      });

      // Seeded positions, so the cloud field is the same on every visit.
      let seed = 20261123;
      const random = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
      const plane = new THREE.PlaneGeometry(64, 64);
      const placer = new THREE.Object3D();
      const parts: InstanceType<typeof THREE.PlaneGeometry>[] = [];
      for (let i = 0; i < count; i += 1) {
        placer.position.x = random() * 1000 - 500;
        placer.position.y = -random() * random() * 200 - 15;
        placer.position.z = (i / count) * depth;
        placer.rotation.z = random() * Math.PI;
        placer.scale.x = placer.scale.y = random() * random() * 1.5 + 0.5;
        placer.updateMatrix();
        const part = plane.clone();
        part.applyMatrix4(placer.matrix);
        parts.push(part);
      }
      const merged = mergeGeometries(parts);
      parts.forEach((part) => part.dispose());
      plane.dispose();
      if (!merged) { renderer.dispose(); renderer.domElement.remove(); return; }
      const near = new THREE.Mesh(merged, material);
      near.renderOrder = 2;
      const far = near.clone();
      far.position.z = -depth;
      far.renderOrder = 1;
      scene.add(near, far);

      const resize = () => {
        const width = host.clientWidth || window.innerWidth;
        const height = host.clientHeight || window.innerHeight;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      };
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(host);

      // The camera leans toward the pointer (desktop); touch screens keep the straight flight.
      const pointer = { x: 0, y: 0 };
      const onPointer = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        pointer.x = (event.clientX - window.innerWidth / 2) * 0.25;
        pointer.y = (event.clientY - window.innerHeight / 2) * 0.15;
      };
      window.addEventListener("pointermove", onPointer, { passive: true });

      // Draw only while the hero is on screen and the tab is visible.
      let visible = true;
      let frame = 0;
      const start = performance.now();
      const draw = () => {
        frame = 0;
        if (!visible || document.hidden) return;
        const travel = ((performance.now() - start) * 0.03) % depth;
        camera.position.x += (pointer.x - camera.position.x) * 0.01;
        camera.position.y += (-pointer.y - camera.position.y) * 0.01;
        camera.position.z = -travel + depth;
        renderer.render(scene, camera);
        frame = requestAnimationFrame(draw);
      };
      const resume = () => { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw); };
      const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; resume(); }, { threshold: 0 });
      seen.observe(host);
      document.addEventListener("visibilitychange", resume);
      host.classList.add("is-ready");
      resume();

      cleanup = () => {
        if (frame) cancelAnimationFrame(frame);
        seen.disconnect();
        observer.disconnect();
        window.removeEventListener("pointermove", onPointer);
        document.removeEventListener("visibilitychange", resume);
        merged.dispose();
        material.dispose();
        texture.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => { disposed = true; cleanup(); };
  }, [fogColor]);

  return <div ref={hostRef} className="fig-hero__clouds" aria-hidden="true" />;
}
