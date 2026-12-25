"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import { ChartLegend } from "@/components/ChartLegend";
import { candleRange, toCandles, type Candle } from "@/lib/candles";
import { formatPrice, formatTime } from "@/lib/format";
import type { ChartPoint } from "@/lib/types";

type Chart3DProps = {
  points: ChartPoint[];
};

const SCENE_YAW = 0.38;
const SCENE_PITCH = 0.16;
const REVEAL_MS = 900;
const UP = "#34d399";
const DOWN = "#fb7185";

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
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 2.7, 8.6);
    camera.lookAt(0, -0.05, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "pan-y";
    renderer.domElement.setAttribute("aria-hidden", "true");

    scene.add(new THREE.AmbientLight(0xffffff, 0.72));
    const key = new THREE.DirectionalLight(0xffffff, 1.05);
    key.position.set(4, 8, 6);
    scene.add(key);

    const group = new THREE.Group();
    group.rotation.y = SCENE_YAW;
    group.rotation.x = SCENE_PITCH;
    scene.add(group);

    const grid = new THREE.GridHelper(7.2, 10, 0x1e3a4c, 0x13202c);
    grid.position.y = -1.38;
    group.add(grid);

    const series = new THREE.Group();
    group.add(series);

    const projected = new THREE.Vector3();
    let frame = 0;
    let vectors: THREE.Vector3[] = [];
    let bodies: THREE.Mesh[] = [];
    let wicks: THREE.Mesh[] = [];
    let bodyGeometry: THREE.BoxGeometry | null = null;
    let wickGeometry: THREE.BoxGeometry | null = null;
    let scrubMarker: THREE.Mesh | null = null;
    let guide: THREE.Line | null = null;
    let scrubIndex: number | null = null;
    let revealStarted = performance.now();

    const clearSeries = () => {
      bodies.forEach((mesh) => {
        series.remove(mesh);
        (mesh.material as THREE.Material).dispose();
      });
      wicks.forEach((mesh) => {
        series.remove(mesh);
        (mesh.material as THREE.Material).dispose();
      });
      bodyGeometry?.dispose();
      wickGeometry?.dispose();
      bodyGeometry = null;
      wickGeometry = null;
      bodies = [];
      wicks = [];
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
      const bodyWidth = THREE.MathUtils.clamp(slot * 0.62, 0.028, 0.16);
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
        const body = new THREE.Mesh(
          bodyGeometry!,
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.28,
            roughness: 0.38,
            metalness: 0.12,
          }),
        );
        body.position.set(x, (openY + closeY) / 2, 0);
        body.scale.set(bodyWidth, reduceMotion ? bodyHeight : 0.01, bodyWidth * 0.72);
        body.userData.bodyHeight = bodyHeight;
        body.userData.index = index;
        series.add(body);
        bodies.push(body);

        const wickHeight = Math.max(0.02, highY - lowY);
        const wick = new THREE.Mesh(
          wickGeometry!,
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.18,
            roughness: 0.45,
            metalness: 0.08,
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
        new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85 }),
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
        THREE.MathUtils.clamp(Math.min((halfW * 0.8) / 3.8, (halfH * 0.72) / 2.05), 0.72, 1.25),
      );
      renderer.setSize(widthPx, heightPx, false);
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
        const wick = wicks[index];
        if (wick) {
          const wickHeight = Number(wick.userData.wickHeight ?? 0.02);
          wick.scale.y = shown ? wickHeight : 0.01;
        }
      });
      renderer.render(scene, camera);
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
      grid.geometry.dispose();
      const gridMaterial = grid.material;
      if (Array.isArray(gridMaterial)) gridMaterial.forEach((material) => material.dispose());
      else gridMaterial.dispose();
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
      <div className="relative h-96 min-h-96 w-full min-w-0 shrink-0 overflow-hidden rounded-2xl bg-[#070b14] sm:flex-1">
        <div ref={hostRef} className="h-full w-full cursor-crosshair" />
        <div
          ref={scrubRef}
          className="pointer-events-none absolute left-0 top-0 rounded-lg border border-cyan-300/30 bg-[#0b1220]/95 px-2 py-1 text-xs text-slate-100 opacity-0"
        />
        <p className="pointer-events-none absolute bottom-3 left-3 text-[11px] text-slate-500">
          Slide along the chart to read the price at that time.
        </p>
      </div>
      <ChartLegend high={high} low={low} />
    </div>
  );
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
