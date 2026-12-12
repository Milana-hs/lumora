"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as THREE from "three";
import { ArrowRight, CalendarDays, MapPin, Sparkles } from "lucide-react";
import CountdownWidget from "./CountdownWidget";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Sobel-edge dissolve: as uDissolve rises the video burns away from the
// outside in (noisy radial mask), sparkling along the disintegrating edge.
const fragmentShader = `
  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform vec2 uImageResolution;
  uniform float uDissolve;
  uniform vec2 uCenter;
  uniform float uGrayscale;
  uniform float uEdgeIntensity;
  uniform float uEdgeBrightness;
  varying vec2 vUv;

  mat3 sobelX = mat3(-1.0, 0.0, 1.0, -2.0, 0.0, 2.0, -1.0, 0.0, 1.0);
  mat3 sobelY = mat3(-1.0, -2.0, -1.0, 0.0, 0.0, 0.0, 1.0, 2.0, 1.0);

  float getLuminance(vec3 color) {
    return dot(color, vec3(0.299, 0.587, 0.114));
  }

  float sobel(sampler2D tex, vec2 uv, vec2 texelSize) {
    float gx = 0.0;
    float gy = 0.0;
    for (int i = -1; i <= 1; i++) {
      for (int j = -1; j <= 1; j++) {
        vec2 offset = vec2(float(i), float(j)) * texelSize;
        float lum = getLuminance(texture2D(tex, uv + offset).rgb);
        gx += lum * sobelX[i + 1][j + 1];
        gy += lum * sobelY[i + 1][j + 1];
      }
    }
    return sqrt(gx * gx + gy * gy);
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p * frequency);
      amplitude *= 0.5;
      frequency *= 2.0;
    }
    return value;
  }

  void main() {
    vec2 ratio = vec2(
      min((uResolution.x / uResolution.y) / (uImageResolution.x / uImageResolution.y), 1.0),
      min((uResolution.y / uResolution.x) / (uImageResolution.y / uImageResolution.x), 1.0)
    );
    vec2 uv = vec2(
      vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );

    vec4 texColor = texture2D(uTexture, uv);
    float gray = getLuminance(texColor.rgb);
    texColor.rgb = mix(texColor.rgb, vec3(gray), uGrayscale);

    vec2 centeredUv = vUv - uCenter;
    float aspect = uResolution.x / uResolution.y;
    centeredUv.x *= aspect;
    float dist = length(centeredUv);
    float angle = atan(centeredUv.y, centeredUv.x);

    float noiseScale = 6.0;
    vec2 pixelatedUv = floor(vUv * uResolution / noiseScale) * noiseScale / uResolution;
    float blockNoise = fbm(pixelatedUv * 100.0) * 0.15;
    float angularNoise = fbm(vec2(angle * 5.0, 0.0)) * 0.15;
    float noisyDist = dist + blockNoise + angularNoise;

    float maxDist = length(vec2(aspect * 0.5, 0.5));
    float normalizedDist = noisyDist / maxDist;
    float dissolveThreshold = uDissolve * 1.5;

    vec2 texelSize = 1.0 / uResolution;
    float edge = sobel(uTexture, uv, texelSize);
    edge = clamp(pow(edge, 0.7) * 2.0, 0.0, 1.0);

    float dissolveMask = smoothstep(dissolveThreshold - 0.03, dissolveThreshold, normalizedDist);

    vec3 baseColor = mix(texColor.rgb, vec3(0.0), uGrayscale);
    vec3 finalColor = baseColor;

    float edgeGlow = edge * (uEdgeIntensity * 2.0) * (1.0 + uGrayscale * 3.0);
    finalColor += vec3(1.0) * edgeGlow * uEdgeBrightness;

    float edgeZoneWidth = 0.15 * (1.0 - uDissolve) + 0.02;
    float edgeZone = smoothstep(dissolveThreshold - edgeZoneWidth, dissolveThreshold - edgeZoneWidth + 0.04, normalizedDist)
      * smoothstep(dissolveThreshold + 0.02, dissolveThreshold - 0.02, normalizedDist);
    float sparkle = hash(floor(vUv * uResolution / 4.0)) * edgeZone;
    float edgeBrightness = (1.0 - uDissolve) * uEdgeBrightness * (1.0 + uGrayscale * 2.0);
    finalColor += vec3(sparkle * 3.0 * edgeBrightness);

    float alpha = dissolveMask * texColor.a;
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export default function Hero({ tagline }: { tagline: string }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const mount = mountRef.current;
    const video = videoRef.current;
    const overlay = overlayRef.current;
    if (!section || !sticky || !mount || !video || !overlay) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    video.play().catch(() => {});

    if (prefersReducedMotion) {
      section.style.height = "85vh";
      section.style.minHeight = "560px";
      sticky.style.position = "relative";
      video.className = "absolute inset-0 w-full h-full object-cover";
      overlay.style.opacity = "1";
      overlay.style.pointerEvents = "auto";
      return;
    }

    overlay.style.opacity = "0";
    overlay.style.pointerEvents = "none";

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    const texture = new THREE.VideoTexture(video);

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: texture },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uImageResolution: { value: new THREE.Vector2(16, 9) },
        uDissolve: { value: 0 },
        uCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uGrayscale: { value: 0 },
        uEdgeIntensity: { value: 0 },
        uEdgeBrightness: { value: 1 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
    });

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    scene.add(mesh);

    const resize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      renderer.setSize(w, h);
      material.uniforms.uResolution.value.set(w, h);
    };
    resize();

    const onLoadedMeta = () => {
      material.uniforms.uImageResolution.value.set(video.videoWidth || 16, video.videoHeight || 9);
    };
    video.addEventListener("loadedmetadata", onLoadedMeta);
    if (video.readyState >= 1) onLoadedMeta();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);

    let progress = 0;
    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        progress = self.progress;
      },
    });

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);

      material.uniforms.uDissolve.value = progress;
      material.uniforms.uGrayscale.value = Math.min(1, progress / 0.4);
      material.uniforms.uEdgeIntensity.value = progress * 0.5;
      material.uniforms.uEdgeBrightness.value = 1 - progress;

      // Reveal the hero copy as the video dissolves away (instead of
      // fading both out together), so the sticky section never goes
      // blank before the About section scrolls into view.
      const reveal = Math.min(1, Math.max(0, (progress - 0.35) / 0.4));
      overlay.style.opacity = String(reveal);
      overlay.style.transform = `translateY(${(1 - reveal) * 24}px)`;
      overlay.style.pointerEvents = reveal > 0.5 ? "auto" : "none";

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      trigger.kill();
      resizeObserver.disconnect();
      video.removeEventListener("loadedmetadata", onLoadedMeta);
      mount.removeChild(renderer.domElement);
      renderer.dispose();
      material.dispose();
      texture.dispose();
    };
  }, []);

  return (
    <section ref={sectionRef} className="relative h-[220vh] bg-black">
      <div ref={stickyRef} className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center">
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover opacity-0 pointer-events-none"
          src="/lumora_introduction.mp4"
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
        />
        <div ref={mountRef} className="absolute inset-0 z-0" />
        <div className="absolute inset-0 z-1 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.18)_38%,rgba(0,0,0,0.86)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 z-1 h-48 bg-linear-to-t from-black to-transparent" />

        <div
          ref={overlayRef}
          className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center opacity-0"
          style={{ perspective: 800 }}
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-black/45 px-4 py-2 text-xs font-bold uppercase tracking-[0.22em] text-white/80 shadow-2xl shadow-black/40 backdrop-blur-xl">
            <Sparkles className="h-3.5 w-3.5 text-primary" /> Loyola College of Social Sciences (Autonomous) Trivandrum
          </div>
          <h1
            ref={titleRef}
            className="flex justify-center text-6xl font-black tracking-tight text-white drop-shadow-[0_14px_46px_rgba(0,0,0,0.85)] sm:text-8xl lg:text-[10rem]"
          >
            {"LUMORA".split("").map((letter, i) => (
              <span
                key={i}
                className={`hero-letter inline-block ${i >= 3 ? "text-primary [text-shadow:0_0_32px_rgba(223,37,49,0.42)]" : ""}`}
                style={{ transformStyle: "preserve-3d" }}
              >
                {letter}
              </span>
            ))}
          </h1>
          <div ref={contentRef}>
            <p className="mx-auto mt-5 max-w-3xl text-balance text-lg leading-8 text-zinc-100 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-2xl">
              {tagline}
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 text-sm text-zinc-200">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.08] px-4 py-2 backdrop-blur-xl">
                <CalendarDays className="h-4 w-4 text-primary" /> Three days
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.08] px-4 py-2 backdrop-blur-xl">
                <MapPin className="h-4 w-4 text-primary" /> Trivandrum
              </span>
            </div>
            <div className="mt-10 flex justify-center">
              <CountdownWidget />
            </div>
            <div className="mt-10 flex flex-col sm:flex-row flex-wrap gap-4 justify-center">
              <Link
                href="/register/general"
                className="premium-button px-8 py-3"
              >
                General Registration <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="secondary-button px-8 py-3"
              >
                Competition &amp; Workshop Registration
              </Link>
              <Link
                href="/guidelines"
                className="secondary-button px-8 py-3"
              >
                Guidelines
              </Link>
              <Link
                href="/live-show"
                className="secondary-button px-8 py-3"
              >
                Live Show Pass
              </Link>
            </div>
            <p className="mx-auto mt-5 max-w-2xl text-balance text-xs text-zinc-400 sm:text-sm">
              Note: Individuals registering for competitions/workshops need not register under general
              registration.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
