"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

import type { Candle } from "@/lib/candles";
import type { chart3dLayout } from "@/lib/chart3dLayout";
import {
  CHART_DOWN,
  CHART_DOWN_SIDE,
  CHART_DOWN_TOP,
  CHART_DOWN_WICK,
  CHART_UP,
  CHART_UP_SIDE,
  CHART_UP_TOP,
  CHART_UP_WICK,
} from "@/lib/chartLook";

const YAW = THREE.MathUtils.degToRad(-26);
const PITCH = THREE.MathUtils.degToRad(19);

// Bake a bright cap, a shaded side and a satin front into each shared box.
function candleBox(up: boolean) {
  const box = new THREE.BoxGeometry();
  const { position, normal } = box.attributes;
  const front = new THREE.Color(up ? CHART_UP : CHART_DOWN);
  const top = new THREE.Color(up ? CHART_UP_TOP : CHART_DOWN_TOP);
  const side = new THREE.Color(up ? CHART_UP_SIDE : CHART_DOWN_SIDE).multiplyScalar(0.58);
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const color = normal.getY(i) > 0 ? top.clone() : normal.getZ(i) > 0 ? front.clone() : side.clone();
    if (normal.getZ(i) > 0 && position.getX(i) < 0) color.lerp(top, 0.65);
    if (position.getY(i) < 0) color.multiplyScalar(0.68);
    colors.push(color.r, color.g, color.b);
  }
  box.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return box;
}

type MeshProps = {
  candles: Candle[];
  layout: ReturnType<typeof chart3dLayout>;
  width: number;
  height: number;
  onError: () => void;
};

export function CandleMeshes({ candles, layout, width, height, onError }: MeshProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<THREE.WebGLRenderer | null>(null);

  useEffect(() => {
    if (!canvas.current) return;
    try {
      renderer.current = new THREE.WebGLRenderer({
        canvas: canvas.current,
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      });
    } catch {
      onError();
      return;
    }
    return () => {
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, [onError]);

  useEffect(() => {
    const gl = renderer.current;
    if (!gl) return;
    gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    gl.setSize(width, height, false);

    // Only rotate individual boxes: a given price must stay level across the chart.
    const camera = new THREE.OrthographicCamera(0, width, height, 0, 0.1, 200);
    camera.position.z = 100;
    const scene = new THREE.Scene();
    const bodyMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });
    const wickMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.72 });
    const up = new THREE.InstancedMesh(candleBox(true), bodyMaterial, candles.length);
    const down = new THREE.InstancedMesh(candleBox(false), bodyMaterial, candles.length);
    const wicks = new THREE.InstancedMesh(new THREE.BoxGeometry(), wickMaterial, candles.length);
    up.count = down.count = 0;
    const box = new THREE.Object3D();
    const { slot, xFor, yFor } = layout;
    // Give the shaded side about one pixel even on a dense phone chart,
    // without letting the rotated silhouette spill into the next time slot.
    const depth = slot < 5 ? 1.2 : 0.84;
    const faceWidth = Math.min(20, slot * 0.82) / (Math.cos(YAW) + depth * Math.abs(Math.sin(YAW)));
    const wickWidth = Math.min(slot * 0.36, Math.max(1, faceWidth * 0.15));
    candles.forEach((candle, index) => {
      const x = xFor(index);
      const high = yFor(candle.high);
      const low = yFor(candle.low);
      // Leave room behind even a full-height, pitched candle.
      box.position.set(x, height - (high + low) / 2, -80);
      box.rotation.set(0, 0, 0);
      box.scale.set(wickWidth, Math.max(1, low - high), 1);
      box.updateMatrix();
      wicks.setMatrixAt(index, box.matrix);
      wicks.setColorAt(index, new THREE.Color(candle.up ? CHART_UP_WICK : CHART_DOWN_WICK));

      const open = yFor(candle.open);
      const close = yFor(candle.close);
      box.position.set(x, height - (open + close) / 2, 0);
      box.rotation.set(PITCH, YAW, 0);
      box.scale.set(
        faceWidth,
        Math.max(1.5, Math.abs(close - open)) / Math.cos(PITCH),
        faceWidth * depth,
      );
      box.updateMatrix();
      const bodies = candle.up ? up : down;
      bodies.setMatrixAt(bodies.count++, box.matrix);
    });
    scene.add(wicks, up, down);
    gl.render(scene, camera);
    return () => {
      for (const mesh of [wicks, up, down]) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      bodyMaterial.dispose();
      wickMaterial.dispose();
    };
  }, [candles, layout, width, height]);

  return <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden="true" />;
}
