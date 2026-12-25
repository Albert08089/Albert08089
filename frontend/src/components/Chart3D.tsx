"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

import { formatPrice } from "@/lib/format";
import type { ChartPoint } from "@/lib/types";

type Chart3DProps = {
  points: ChartPoint[];
  positive: boolean;
};

export function Chart3D({ points, positive }: Chart3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const highRef = useRef<HTMLSpanElement>(null);
  const lowRef = useRef<HTMLSpanElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || points.length < 2) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const color = new THREE.Color(positive ? "#34d399" : "#fb7185");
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
    renderer.domElement.setAttribute("aria-hidden", "true");

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(4, 8, 6);
    scene.add(key);
    const rim = new THREE.PointLight(color, 18, 24);
    rim.position.set(-3, 2, 4);
    scene.add(rim);

    const group = new THREE.Group();
    scene.add(group);

    const closes = points.map((point) => point.close);
    const min = Math.min(...closes);
    const max = Math.max(...closes);
    const span = max - min || 1;
    const width = 6.1;
    const height = 2.35;
    const vectors = points.map((point, index) => {
      const x = (index / (points.length - 1) - 0.5) * width;
      const y = ((point.close - min) / span) * height - height / 2;
      return new THREE.Vector3(x, y, 0);
    });

    const curve = new THREE.CatmullRomCurve3(vectors);
    const tubularSegments = Math.min(240, Math.max(32, points.length * 2));
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, tubularSegments, 0.055, 10, false),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.2,
      }),
    );
    group.add(tube);

    const fillShape = new THREE.Shape();
    fillShape.moveTo(vectors[0].x, -height / 2 - 0.15);
    vectors.forEach((vector) => fillShape.lineTo(vector.x, vector.y));
    fillShape.lineTo(vectors[vectors.length - 1].x, -height / 2 - 0.15);
    fillShape.closePath();
    const fill = new THREE.Mesh(
      new THREE.ShapeGeometry(fillShape),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    fill.position.z = -0.02;
    group.add(fill);

    const grid = new THREE.GridHelper(7.2, 10, 0x1e3a4c, 0x13202c);
    grid.position.y = -height / 2 - 0.2;
    group.add(grid);

    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: 0.8 }),
    );
    group.add(marker);

    const highAnchor = new THREE.Object3D();
    highAnchor.position.set(width / 2, height / 2, 0);
    group.add(highAnchor);
    const lowAnchor = new THREE.Object3D();
    lowAnchor.position.set(width / 2, -height / 2, 0);
    group.add(lowAnchor);
    const projected = new THREE.Vector3();

    let frame = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let yaw = 0.42;
    let pitch = 0.2;
    let reveal = reduceMotion ? 1 : 0;
    let userAdjusted = false;
    const started = performance.now();

    const resize = () => {
      const widthPx = host.clientWidth || 1;
      const heightPx = host.clientHeight || 1;
      camera.aspect = widthPx / heightPx;
      camera.updateProjectionMatrix();
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      const halfW = halfH * camera.aspect;
      group.scale.setScalar(THREE.MathUtils.clamp(Math.min((halfW * 0.8) / 3.8, (halfH * 0.72) / 2.05), 0.72, 1.25));
      renderer.setSize(widthPx, heightPx, false);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const onPointerDown = (event: PointerEvent) => {
      dragging = true;
      userAdjusted = true;
      lastX = event.clientX;
      lastY = event.clientY;
      renderer.domElement.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      yaw = THREE.MathUtils.clamp(yaw + (event.clientX - lastX) * 0.008, -0.15, 0.95);
      pitch = THREE.MathUtils.clamp(pitch + (event.clientY - lastY) * 0.006, -0.05, 0.48);
      lastX = event.clientX;
      lastY = event.clientY;
    };
    const onPointerUp = (event: PointerEvent) => {
      dragging = false;
      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);

    const render = (now: number) => {
      frame = window.requestAnimationFrame(render);
      const elapsed = (now - started) / 1000;
      if (!reduceMotion) {
        reveal = Math.min(1, (now - started) / 1400);
        if (!dragging && !userAdjusted) {
          yaw = 0.42 + Math.sin(elapsed * 0.45) * 0.28;
          pitch = 0.2 + Math.sin(elapsed * 0.32) * 0.05;
        }
      }
      const index = Math.max(1, Math.floor(reveal * (vectors.length - 1)));
      const indexCount = tube.geometry.index?.count ?? 0;
      tube.geometry.setDrawRange(0, Math.max(6, Math.floor(reveal * indexCount)));
      marker.position.copy(vectors[index]);
      fill.visible = reveal > 0.98;
      group.rotation.y = yaw;
      group.rotation.x = pitch;
      renderer.render(scene, camera);
      placeLabel(highRef.current, highAnchor, projected, camera, host);
      placeLabel(lowRef.current, lowAnchor, projected, camera, host);
    };
    frame = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      tube.geometry.dispose();
      (tube.material as THREE.Material).dispose();
      fill.geometry.dispose();
      (fill.material as THREE.Material).dispose();
      marker.geometry.dispose();
      (marker.material as THREE.Material).dispose();
      grid.geometry.dispose();
      const gridMaterial = grid.material;
      if (Array.isArray(gridMaterial)) gridMaterial.forEach((material) => material.dispose());
      else gridMaterial.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [points, positive]);

  if (failed) {
    return (
      <div className="flex h-96 items-center justify-center rounded-2xl border border-dashed border-white/10 text-sm text-slate-400">
        3D charts need WebGL in this browser.
      </div>
    );
  }

  return (
    <div className="relative h-96 w-full overflow-hidden rounded-2xl bg-[#070b14]">
      <div ref={hostRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      <span
        ref={highRef}
        className="pointer-events-none absolute left-0 top-0 rounded-md bg-black/55 px-1.5 py-0.5 text-xs font-medium text-slate-100"
      >
        {formatPrice(Math.max(...points.map((point) => point.close)))}
      </span>
      <span
        ref={lowRef}
        className="pointer-events-none absolute left-0 top-0 rounded-md bg-black/55 px-1.5 py-0.5 text-xs font-medium text-slate-300"
      >
        {formatPrice(Math.min(...points.map((point) => point.close)))}
      </span>
      <p className="pointer-events-none absolute bottom-3 left-3 text-[11px] text-slate-500">
        Drag to rotate the 3D trend
      </p>
    </div>
  );
}

function placeLabel(
  label: HTMLSpanElement | null,
  anchor: THREE.Object3D,
  projected: THREE.Vector3,
  camera: THREE.PerspectiveCamera,
  host: HTMLDivElement,
) {
  if (!label) return;
  anchor.getWorldPosition(projected);
  projected.project(camera);
  const x = (projected.x * 0.5 + 0.5) * host.clientWidth;
  const y = (-projected.y * 0.5 + 0.5) * host.clientHeight;
  const width = label.offsetWidth || 64;
  const height = label.offsetHeight || 22;
  const left = Math.min(Math.max(8, x - width - 6), host.clientWidth - width - 8);
  const top = Math.min(Math.max(8, y - height - 4), host.clientHeight - height - 8);
  const visible = projected.z < 1;
  label.style.opacity = visible ? "1" : "0";
  label.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}
