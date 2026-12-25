"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

import { formatPrice, formatTime } from "@/lib/format";
import type { ChartPoint } from "@/lib/types";

type Chart3DProps = {
  points: ChartPoint[];
  positive: boolean;
};

const SCENE_YAW = 0.38;
const SCENE_PITCH = 0.16;
const REVEAL_MS = 900;

export function Chart3D({ points, positive }: Chart3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const scrubRef = useRef<HTMLDivElement>(null);
  const pointsRef = useRef(points);
  const [failed, setFailed] = useState(false);
  pointsRef.current = points;

  const sceneRef = useRef<{
    renderer: THREE.WebGLRenderer;
    camera: THREE.PerspectiveCamera;
    group: THREE.Group;
    series: THREE.Group;
    reduceMotion: boolean;
    revealStarted: number;
    scrubIndex: number | null;
    applySeries: (next: ChartPoint[], nextPositive: boolean) => void;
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

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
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
    let markers: THREE.Mesh[] = [];
    let markerGeometry: THREE.OctahedronGeometry | null = null;
    let tube: THREE.Mesh | null = null;
    let fill: THREE.Mesh | null = null;
    let rim: THREE.PointLight | null = null;
    let scrubMarker: THREE.Mesh | null = null;
    let guide: THREE.Line | null = null;
    const started = performance.now();

    const state = {
      renderer,
      camera,
      group,
      series,
      reduceMotion,
      revealStarted: performance.now(),
      scrubIndex: null as number | null,
      applySeries: (_next: ChartPoint[], _nextPositive: boolean) => {},
    };
    sceneRef.current = state;

    const clearSeries = () => {
      markers.forEach((marker) => {
        series.remove(marker);
        (marker.material as THREE.Material).dispose();
      });
      markerGeometry?.dispose();
      markerGeometry = null;
      markers = [];
      if (tube) {
        tube.geometry.dispose();
        (tube.material as THREE.Material).dispose();
        series.remove(tube);
        tube = null;
      }
      if (fill) {
        fill.geometry.dispose();
        (fill.material as THREE.Material).dispose();
        series.remove(fill);
        fill = null;
      }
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
      if (rim) {
        scene.remove(rim);
        rim.dispose();
        rim = null;
      }
    };

    state.applySeries = (next, nextPositive) => {
      clearSeries();
      vectors = [];
      state.scrubIndex = null;
      hideScrub(scrubRef.current);
      if (next.length < 2) return;

      const color = new THREE.Color(nextPositive ? "#34d399" : "#fb7185");
      rim = new THREE.PointLight(color, 18, 24);
      rim.position.set(-3, 2, 4);
      scene.add(rim);

      const closes = next.map((point) => point.close);
      const min = Math.min(...closes);
      const max = Math.max(...closes);
      const span = max - min || 1;
      const width = 6.1;
      const height = 2.35;
      vectors = next.map((point, index) => {
        const x = (index / (next.length - 1) - 0.5) * width;
        const y = ((point.close - min) / span) * height - height / 2;
        return new THREE.Vector3(x, y, 0);
      });

      const curve = new THREE.CatmullRomCurve3(vectors);
      const tubularSegments = Math.min(240, Math.max(32, next.length * 2));
      tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, tubularSegments, 0.055, 10, false),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.45,
          roughness: 0.35,
          metalness: 0.2,
        }),
      );
      series.add(tube);

      const fillShape = new THREE.Shape();
      fillShape.moveTo(vectors[0].x, -height / 2 - 0.15);
      vectors.forEach((vector) => fillShape.lineTo(vector.x, vector.y));
      fillShape.lineTo(vectors[vectors.length - 1].x, -height / 2 - 0.15);
      fillShape.closePath();
      fill = new THREE.Mesh(
        new THREE.ShapeGeometry(fillShape),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      fill.position.z = -0.02;
      series.add(fill);

      markerGeometry = new THREE.OctahedronGeometry(0.12, 0);
      markers = markerIndexes(next.length, closes, min, max).map((index, markerIndex) => {
        const material = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: color,
          emissiveIntensity: 0.85,
          roughness: 0.3,
          metalness: 0.15,
        });
        const mesh = new THREE.Mesh(markerGeometry!, material);
        mesh.position.copy(vectors[index]);
        mesh.userData.index = index;
        mesh.scale.setScalar(reduceMotion ? 1 : 0.01);
        mesh.rotation.set(markerIndex * 0.4, markerIndex * 0.55, 0);
        series.add(mesh);
        return mesh;
      });

      scrubMarker = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 16, 16),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: new THREE.Color("#67e8f9"),
          emissiveIntensity: 0.9,
        }),
      );
      scrubMarker.visible = false;
      series.add(scrubMarker);

      const guideGeometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -height / 2 - 0.15, 0.04),
        new THREE.Vector3(0, height / 2, 0.04),
      ]);
      guide = new THREE.Line(
        guideGeometry,
        new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85 }),
      );
      guide.visible = false;
      series.add(guide);

      state.revealStarted = performance.now();
      if (reduceMotion && tube) {
        tube.geometry.setDrawRange(0, Infinity);
        (fill.material as THREE.MeshBasicMaterial).opacity = 0.16;
      }
    };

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
      state.scrubIndex = best;
      const point = pointsRef.current[best];
      if (!point) return;
      scrubMarker.visible = true;
      scrubMarker.position.copy(vectors[best]);
      guide.visible = true;
      guide.position.x = vectors[best].x;
      placeScrub(scrubRef.current, vectors[best], group, projected, camera, host, point);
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
      state.scrubIndex = null;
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
      const elapsed = (now - started) / 1000;
      const reveal = reduceMotion ? 1 : Math.min(1, (now - state.revealStarted) / REVEAL_MS);
      const eased = 1 - (1 - reveal) ** 3;
      if (tube) {
        const indexCount = tube.geometry.index?.count ?? 0;
        tube.geometry.setDrawRange(0, Math.max(6, Math.floor(eased * indexCount)));
      }
      if (fill) {
        (fill.material as THREE.MeshBasicMaterial).opacity = 0.16 * eased;
        fill.visible = eased > 0.15;
      }
      markers.forEach((marker, index) => {
        const pointIndex = Number(marker.userData.index ?? 0);
        const appear = vectors.length > 1 ? pointIndex / (vectors.length - 1) : 1;
        const shown = eased >= appear - 0.02;
        marker.scale.setScalar(shown ? 1 : 0.01);
        if (!reduceMotion && shown) {
          marker.rotation.y = elapsed * (1.4 + index * 0.12);
          marker.rotation.x = elapsed * (0.9 + index * 0.08);
        }
      });
      renderer.render(scene, camera);
      if (state.scrubIndex != null && vectors[state.scrubIndex] && pointsRef.current[state.scrubIndex]) {
        placeScrub(
          scrubRef.current,
          vectors[state.scrubIndex],
          group,
          projected,
          camera,
          host,
          pointsRef.current[state.scrubIndex],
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
    sceneRef.current?.applySeries(points, positive);
  }, [points, positive, failed]);

  if (failed) {
    return (
      <div className="flex h-96 items-center justify-center rounded-2xl border border-dashed border-white/10 text-sm text-slate-400">
        3D charts need WebGL in this browser.
      </div>
    );
  }

  const high = points.length ? Math.max(...points.map((point) => point.close)) : 0;
  const low = points.length ? Math.min(...points.map((point) => point.close)) : 0;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
      <div className="relative h-96 min-h-96 w-full min-w-0 shrink-0 overflow-hidden rounded-2xl bg-[#070b14] sm:flex-1">
        <div ref={hostRef} className="h-full w-full cursor-crosshair" />
        <div
          ref={scrubRef}
          className="pointer-events-none absolute left-0 top-0 rounded-lg border border-cyan-300/30 bg-[#0b1220]/95 px-2 py-1 text-xs text-slate-100 opacity-0"
        />
        <p className="pointer-events-none absolute bottom-3 left-3 text-[11px] text-slate-500">
          Slide along the line to read the price at that time.
        </p>
      </div>
      <aside className="flex shrink-0 flex-row gap-4 rounded-2xl border border-white/10 bg-[#070b14] px-4 py-3 sm:w-48 sm:flex-col sm:justify-center sm:gap-6">
        <div>
          <p className="text-xs leading-5 text-slate-400">Stock high price</p>
          <p className="mt-1 text-lg font-semibold text-white">{formatPrice(high)}</p>
        </div>
        <div>
          <p className="text-xs leading-5 text-slate-400">Stock low price</p>
          <p className="mt-1 text-lg font-semibold text-white">{formatPrice(low)}</p>
        </div>
      </aside>
    </div>
  );
}

function markerIndexes(count: number, closes: number[], min: number, max: number) {
  const indexes = new Set<number>([0, count - 1]);
  const high = closes.indexOf(max);
  const low = closes.indexOf(min);
  if (high >= 0) indexes.add(high);
  if (low >= 0) indexes.add(low);
  const samples = Math.min(6, count);
  for (let step = 1; step < samples - 1; step += 1) {
    indexes.add(Math.round((step / (samples - 1)) * (count - 1)));
  }
  return [...indexes].sort((a, b) => a - b);
}

function placeScrub(
  label: HTMLDivElement | null,
  local: THREE.Vector3,
  group: THREE.Group,
  projected: THREE.Vector3,
  camera: THREE.PerspectiveCamera,
  host: HTMLDivElement,
  point: ChartPoint,
) {
  if (!label) return;
  projected.copy(local);
  group.localToWorld(projected);
  projected.project(camera);
  const x = (projected.x * 0.5 + 0.5) * host.clientWidth;
  const y = (-projected.y * 0.5 + 0.5) * host.clientHeight;
  label.textContent = `${formatPrice(point.close)} · ${formatTime(point.time)}`;
  const width = label.offsetWidth || 140;
  const height = label.offsetHeight || 28;
  const left = Math.min(Math.max(8, x - width / 2), host.clientWidth - width - 8);
  const top = Math.min(Math.max(8, y - height - 12), host.clientHeight - height - 8);
  label.style.opacity = projected.z < 1 ? "1" : "0";
  label.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}

function hideScrub(label: HTMLDivElement | null) {
  if (!label) return;
  label.style.opacity = "0";
  label.textContent = "";
}
