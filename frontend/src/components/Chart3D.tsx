"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

import { ChartLegend } from "@/components/ChartLegend";
import { candleRange, toCandles, type Candle } from "@/lib/candles";
import { CHART_DOWN, CHART_UP } from "@/lib/chartLook";
import { formatPrice, formatTime } from "@/lib/format";
import type { ChartPoint } from "@/lib/types";

type Chart3DProps = {
  points: ChartPoint[];
};

const SCENE_YAW = 0.42;
const SCENE_PITCH = 0.2;
const REVEAL_MS = 900;
const UP = CHART_UP;
const DOWN = CHART_DOWN;
const NAVY = 0x04101c;

export function Chart3D({ points }: Chart3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const scrubRef = useRef<HTMLDivElement>(null);
  const candles = useMemo(() => toCandles(points), [points]);
  const candlesRef = useRef(candles);
  const [failed, setFailed] = useState(false);
  candlesRef.current = candles;
  const { high, low } = candleRange(candles);

  const sceneRef = useRef<{
    applySeries: (next: Candle[]) => void;
  } | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setFailed(true);
      return;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(NAVY);
    scene.fog = new THREE.FogExp2(NAVY, 0.028);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0.12, 2.35, 7.05);
    camera.lookAt(0, -0.12, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(NAVY, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "pan-y";
    renderer.domElement.setAttribute("aria-hidden", "true");

    scene.add(new THREE.AmbientLight(0x8eb4d4, 0.42));
    const key = new THREE.DirectionalLight(0xf2fbff, 1.15);
    key.position.set(5.2, 8.4, 5.6);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x3a6a88, 0.38);
    fill.position.set(-6, 2.4, -3);
    scene.add(fill);
    const upGlow = new THREE.PointLight(0x3dff8f, 1.15, 9, 1.8);
    upGlow.position.set(2.2, 1.1, 1.4);
    scene.add(upGlow);
    const downGlow = new THREE.PointLight(0xff8c22, 1.05, 9, 1.8);
    downGlow.position.set(-2.1, 0.7, 1.2);
    scene.add(downGlow);

    const group = new THREE.Group();
    group.rotation.y = SCENE_YAW;
    group.rotation.x = SCENE_PITCH;
    scene.add(group);

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(8.4, 3.6),
      new THREE.MeshStandardMaterial({
        color: 0x071828,
        roughness: 0.92,
        metalness: 0.08,
        emissive: 0x061422,
        emissiveIntensity: 0.35,
      }),
    );
    backWall.position.set(0, 0.15, -1.55);
    group.add(backWall);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 4.6),
      new THREE.MeshStandardMaterial({
        color: 0x061422,
        roughness: 0.78,
        metalness: 0.22,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -1.42, 0.15);
    group.add(floor);

    const grid = new THREE.GridHelper(7.4, 12, 0x2a5a72, 0x143044);
    grid.position.y = -1.4;
    group.add(grid);

    const series = new THREE.Group();
    group.add(series);
    const glows = new THREE.Group();
    group.add(glows);

    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.28, 0.22, 0.52);
    composer.addPass(bloom);

    const projected = new THREE.Vector3();
    let frame = 0;
    let vectors: THREE.Vector3[] = [];
    let bodies: THREE.Mesh[] = [];
    let wicks: THREE.Mesh[] = [];
    let halos: THREE.Mesh[] = [];
    let bodyGeometry: THREE.BoxGeometry | null = null;
    let wickGeometry: THREE.BoxGeometry | null = null;
    let scrubMarker: THREE.Mesh | null = null;
    let guide: THREE.Line | null = null;
    let scrubIndex: number | null = null;
    let revealStarted = performance.now();
    const glowTextures: THREE.Texture[] = [];

    const clearGlows = () => {
      glows.children.slice().forEach((child) => {
        glows.remove(child);
        const sprite = child as THREE.Sprite;
        sprite.material.dispose();
      });
      glowTextures.splice(0).forEach((texture) => texture.dispose());
    };

    const clearSeries = () => {
      bodies.forEach((mesh) => {
        series.remove(mesh);
        (mesh.material as THREE.Material).dispose();
      });
      wicks.forEach((mesh) => {
        series.remove(mesh);
        (mesh.material as THREE.Material).dispose();
      });
      halos.forEach((mesh) => {
        series.remove(mesh);
        (mesh.material as THREE.Material).dispose();
      });
      bodyGeometry?.dispose();
      wickGeometry?.dispose();
      bodyGeometry = null;
      wickGeometry = null;
      bodies = [];
      wicks = [];
      halos = [];
      if (scrubMarker) {
        scrubMarker.geometry.dispose();
        (scrubMarker.material as THREE.Material).dispose();
        series.remove(scrubMarker);
        scrubMarker = null;
      }
      if (guide) {
        guide.geometry.dispose();
        (guide.material as THREE.Material).dispose();
        series.remove(guide);
        guide = null;
      }
      clearGlows();
    };

    const applySeries = (next: Candle[]) => {
      clearSeries();
      vectors = [];
      scrubIndex = null;
      hideScrub(scrubRef.current);
      if (next.length < 2) return;

      const { high: seriesHigh, low: seriesLow } = candleRange(next);
      const span = seriesHigh - seriesLow || 1;
      const width = 6.1;
      const chartHeight = 2.35;
      const slot = width / next.length;
      const bodyWidth = THREE.MathUtils.clamp(slot * 0.68, 0.034, 0.19);
      const wickWidth = Math.max(0.012, bodyWidth * 0.16);
      const yFor = (price: number) => ((price - seriesLow) / span) * chartHeight - chartHeight / 2;

      bodyGeometry = new THREE.BoxGeometry(1, 1, 1);
      wickGeometry = new THREE.BoxGeometry(1, 1, 1);

      next.forEach((candle, index) => {
        const x = (index + 0.5) * slot - width / 2;
        const color = new THREE.Color(candle.up ? UP : DOWN);
        const openY = yFor(candle.open);
        const closeY = yFor(candle.close);
        const highY = yFor(candle.high);
        const lowY = yFor(candle.low);
        const bodyHeight = Math.max(0.028, Math.abs(closeY - openY));
        const depth = bodyWidth * 0.92;
        const body = new THREE.Mesh(
          bodyGeometry!,
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.38,
            roughness: 0.28,
            metalness: 0.18,
          }),
        );
        body.position.set(x, (openY + closeY) / 2, 0);
        body.scale.set(bodyWidth, reduceMotion ? bodyHeight : 0.01, depth);
        body.userData.bodyHeight = bodyHeight;
        body.userData.index = index;
        series.add(body);
        bodies.push(body);

        const halo = new THREE.Mesh(
          bodyGeometry!,
          new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.08,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        halo.position.copy(body.position);
        halo.scale.set(bodyWidth * 1.45, reduceMotion ? bodyHeight * 1.18 : 0.01, depth * 1.45);
        halo.userData.bodyHeight = bodyHeight;
        series.add(halo);
        halos.push(halo);

        const wickHeight = Math.max(0.02, highY - lowY);
        const wick = new THREE.Mesh(
          wickGeometry!,
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.32,
            roughness: 0.34,
            metalness: 0.1,
          }),
        );
        wick.position.set(x, (highY + lowY) / 2, 0);
        wick.scale.set(wickWidth, reduceMotion ? wickHeight : 0.01, wickWidth);
        wick.userData.wickHeight = wickHeight;
        wick.userData.index = index;
        series.add(wick);
        wicks.push(wick);

        vectors.push(new THREE.Vector3(x, closeY, 0));
      });

      addMoveGlows(next, yFor, width, glows, glowTextures);

      scrubMarker = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 16, 16),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: new THREE.Color("#67e8f9"),
          emissiveIntensity: 0.9,
        }),
      );
      scrubMarker.visible = false;
      series.add(scrubMarker);

      const guideGeometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -chartHeight / 2 - 0.15, 0.04),
        new THREE.Vector3(0, chartHeight / 2 + 0.08, 0.04),
      ]);
      guide = new THREE.Line(
        guideGeometry,
        new THREE.LineBasicMaterial({ color: 0x8ef0ff, transparent: true, opacity: 0.85 }),
      );
      guide.visible = false;
      series.add(guide);

      revealStarted = performance.now();
    };

    sceneRef.current = { applySeries };

    const resize = () => {
      const widthPx = host.clientWidth || 1;
      const heightPx = host.clientHeight || 1;
      camera.aspect = widthPx / heightPx;
      camera.updateProjectionMatrix();
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      const halfW = halfH * camera.aspect;
      group.scale.setScalar(
        THREE.MathUtils.clamp(Math.min((halfW * 0.92) / 3.55, (halfH * 0.86) / 1.9), 0.82, 1.55),
      );
      renderer.setSize(widthPx, heightPx, false);
      composer.setSize(widthPx, heightPx);
      bloom.resolution.set(widthPx, heightPx);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const showScrubAt = (clientX: number) => {
      if (!scrubMarker || !guide || vectors.length === 0) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const x = clientX - rect.left;
      let best = 0;
      let bestDist = Infinity;
      const sample = new THREE.Vector3();
      vectors.forEach((vector, index) => {
        sample.copy(vector);
        group.localToWorld(sample);
        sample.project(camera);
        const sx = (sample.x * 0.5 + 0.5) * rect.width;
        const dist = Math.abs(sx - x);
        if (dist < bestDist) {
          bestDist = dist;
          best = index;
        }
      });
      scrubIndex = best;
      const candle = candlesRef.current[best];
      if (!candle) return;
      scrubMarker.visible = true;
      scrubMarker.position.copy(vectors[best]);
      guide.visible = true;
      guide.position.x = vectors[best].x;
      placeScrub(scrubRef.current, vectors[best], group, projected, camera, host, candle);
    };

    const onPointerMove = (event: PointerEvent) => {
      showScrubAt(event.clientX);
    };
    const onPointerDown = (event: PointerEvent) => {
      renderer.domElement.setPointerCapture(event.pointerId);
      showScrubAt(event.clientX);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }
    };
    const onPointerLeave = () => {
      scrubIndex = null;
      if (scrubMarker) scrubMarker.visible = false;
      if (guide) guide.visible = false;
      hideScrub(scrubRef.current);
    };
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);

    const render = (now: number) => {
      frame = window.requestAnimationFrame(render);
      const reveal = reduceMotion ? 1 : Math.min(1, (now - revealStarted) / REVEAL_MS);
      const eased = 1 - (1 - reveal) ** 3;
      bodies.forEach((body, index) => {
        const appear = bodies.length > 1 ? index / (bodies.length - 1) : 1;
        const shown = eased >= appear - 0.02;
        const bodyHeight = Number(body.userData.bodyHeight ?? 0.028);
        body.scale.y = shown ? bodyHeight : 0.01;
        const halo = halos[index];
        if (halo) halo.scale.y = shown ? bodyHeight * 1.18 : 0.01;
        const wick = wicks[index];
        if (wick) {
          const wickHeight = Number(wick.userData.wickHeight ?? 0.02);
          wick.scale.y = shown ? wickHeight : 0.01;
        }
      });
      composer.render();
      if (scrubIndex != null && vectors[scrubIndex] && candlesRef.current[scrubIndex]) {
        placeScrub(
          scrubRef.current,
          vectors[scrubIndex],
          group,
          projected,
          camera,
          host,
          candlesRef.current[scrubIndex],
        );
      }
    };
    frame = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      clearSeries();
      backWall.geometry.dispose();
      (backWall.material as THREE.Material).dispose();
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      grid.geometry.dispose();
      const gridMaterial = grid.material;
      if (Array.isArray(gridMaterial)) gridMaterial.forEach((material) => material.dispose());
      else gridMaterial.dispose();
      bloom.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.applySeries(candles);
  }, [candles, failed]);

  if (failed) {
    return (
      <div className="flex h-96 items-center justify-center rounded-2xl border border-dashed border-white/10 text-sm text-slate-400">
        3D charts need WebGL in this browser.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
      <div className="chart-stage relative h-96 min-h-96 w-full min-w-0 shrink-0 overflow-hidden rounded-2xl sm:flex-1">
        <div ref={hostRef} className="h-full w-full cursor-crosshair" />
        <div
          ref={scrubRef}
          className="pointer-events-none absolute left-0 top-0 rounded-lg border border-cyan-300/30 bg-[#04101c]/95 px-2 py-1 text-xs text-slate-100 opacity-0"
        />
        <p className="pointer-events-none absolute bottom-3 left-3 text-[11px] text-slate-500">
          Slide along the chart to read the price at that time.
        </p>
      </div>
      <ChartLegend high={high} low={low} />
    </div>
  );
}

function addMoveGlows(
  candles: Candle[],
  yFor: (price: number) => number,
  width: number,
  glows: THREE.Group,
  textures: THREE.Texture[],
) {
  if (candles.length === 0) return;
  const slot = width / candles.length;
  let start = 0;

  const addBlob = (from: number, to: number, up: boolean) => {
    let x = 0;
    let y = 0;
    for (let index = from; index <= to; index += 1) {
      x += (index + 0.5) * slot - width / 2;
      y += yFor(candles[index].close);
    }
    const count = to - from + 1;
    const texture = glowTexture(up ? "rgba(61,255,143,0.85)" : "rgba(255,140,34,0.88)");
    textures.push(texture);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sprite.position.set(x / count, y / count, -0.42);
    const size = THREE.MathUtils.clamp(0.85 + count * 0.05, 0.95, 1.9);
    sprite.scale.set(size * 1.25, size * 0.82, 1);
    glows.add(sprite);
  };

  for (let index = 1; index <= candles.length; index += 1) {
    if (index === candles.length || candles[index].up !== candles[start].up) {
      if (index - start >= 2) addBlob(start, index - 1, candles[start].up);
      start = index;
    }
  }
}

function glowTexture(color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 6, 64, 64, 62);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function placeScrub(
  label: HTMLDivElement | null,
  local: THREE.Vector3,
  group: THREE.Group,
  projected: THREE.Vector3,
  camera: THREE.PerspectiveCamera,
  host: HTMLDivElement,
  candle: Candle,
) {
  if (!label) return;
  projected.copy(local);
  group.localToWorld(projected);
  projected.project(camera);
  const x = (projected.x * 0.5 + 0.5) * host.clientWidth;
  const y = (-projected.y * 0.5 + 0.5) * host.clientHeight;
  label.textContent = `${formatPrice(candle.close)} · ${formatTime(candle.time)}`;
  const width = label.offsetWidth || 140;
  const height = label.offsetHeight || 28;
  const left = Math.min(Math.max(8, x - width / 2), host.clientWidth - width - 8);
  const top = Math.min(Math.max(8, y - height - 28), host.clientHeight - height - 8);
  label.style.opacity = projected.z < 1 ? "1" : "0";
  label.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}

function hideScrub(label: HTMLDivElement | null) {
  if (!label) return;
  label.style.opacity = "0";
  label.textContent = "";
}
