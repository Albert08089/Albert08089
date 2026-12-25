"use client";

import { memo, useEffect, useRef } from "react";
import * as THREE from "three";

import type { Candle } from "@/lib/candles";
import type { chart3dLayout } from "@/lib/chart3dLayout";
import {
  CHART_DOWN,
  CHART_DOWN_EDGE,
  CHART_DOWN_SIDE,
  CHART_DOWN_TOP,
  CHART_DOWN_WICK,
  CHART_UP,
  CHART_UP_EDGE,
  CHART_UP_SIDE,
  CHART_UP_TOP,
  CHART_UP_WICK,
} from "@/lib/chartLook";

const INITIAL_YAW = THREE.MathUtils.degToRad(-26);
const PITCH = THREE.MathUtils.degToRad(19);
const SPIN_SPEED = 0.42; // rad/s (~15s per full 360° turn)

type CandleTransform = {
  x: number;
  y: number;
  height: number;
};

// Bake a top-cap tint, a deeper base, and a crisp vertical falloff so faces stay sharp without bloom.
function shadedCandleBox(up: boolean) {
  const box = new THREE.BoxGeometry();
  const { position, normal } = box.attributes;
  const sideColor = new THREE.Color(up ? CHART_UP : CHART_DOWN);
  const topColor = new THREE.Color(up ? CHART_UP_TOP : CHART_DOWN_TOP);
  const sideShade = new THREE.Color(up ? CHART_UP_SIDE : CHART_DOWN_SIDE);
  const colors: number[] = [];

  for (let i = 0; i < position.count; i++) {
    const ny = normal.getY(i);
    const color = ny > 0.5 ? topColor.clone() : ny < -0.5 ? sideShade.clone() : sideColor.clone();
    if (ny < 0.5 && position.getY(i) < 0) color.multiplyScalar(0.78);
    colors.push(color.r, color.g, color.b);
  }

  box.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return box;
}

function bodyMaterial() {
  return new THREE.MeshPhongMaterial({
    color: 0xffffff,
    specular: new THREE.Color("#f4fbff"),
    shininess: 86,
    vertexColors: true,
  });
}

function applyCandleTransform(
  object: THREE.Object3D,
  item: CandleTransform,
  yaw: number,
  side: number,
) {
  object.position.set(item.x, item.y, 0);
  object.rotation.set(PITCH, yaw, 0);
  object.scale.set(side, item.height, side);
  object.updateMatrix();
}

type MeshProps = {
  candles: Candle[];
  layout: ReturnType<typeof chart3dLayout>;
  width: number;
  height: number;
  onError: () => void;
};

export const CandleMeshes = memo(function CandleMeshes({
  candles,
  layout,
  width,
  height,
  onError,
}: MeshProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<THREE.WebGLRenderer | null>(null);
  const angleRef = useRef(INITIAL_YAW);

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
    // Three.js divides Phong diffuse by PI, so scale light intensities accordingly.
    scene.add(new THREE.AmbientLight(0xffffff, 0.72));

    const keyLight = new THREE.DirectionalLight(0xffffff, 4.1);
    keyLight.position.set(-3.4, 2.3, 2.3);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xd7ecff, 0.55);
    fillLight.position.set(2.6, 1.1, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x9bd8ff, 0.42);
    rimLight.position.set(3.4, -0.4, 0.6);
    scene.add(rimLight);

    const bodyMat = bodyMaterial();
    const wickMaterial = new THREE.MeshBasicMaterial();
    const upEdgeMaterial = new THREE.LineBasicMaterial({ color: CHART_UP_EDGE });
    const downEdgeMaterial = new THREE.LineBasicMaterial({ color: CHART_DOWN_EDGE });

    const { slot, xFor, yFor } = layout;
    // Square cross-section sized by its diagonal so a full 360° spin stays inside each time slot.
    const side = Math.min(18, slot * 0.84) / Math.SQRT2;
    const wickWidth = Math.min(slot * 0.28, Math.max(1, side * 0.12));
    const showEdges = slot >= 5.5;

    const wicks = new THREE.InstancedMesh(
      new THREE.BoxGeometry(),
      wickMaterial,
      Math.max(1, candles.length),
    );
    wicks.count = candles.length;
    const box = new THREE.Object3D();
    const wickColor = new THREE.Color();

    const upTransforms: CandleTransform[] = [];
    const downTransforms: CandleTransform[] = [];

    candles.forEach((candle, index) => {
      const x = xFor(index);
      const high = yFor(candle.high);
      const low = yFor(candle.low);
      // Leave room behind even a full-height, pitched candle.
      box.position.set(x, height - (high + low) / 2, -80);
      box.rotation.set(0, 0, 0);
      box.scale.set(wickWidth, Math.max(1, low - high), Math.max(1, wickWidth * 0.72));
      box.updateMatrix();
      wicks.setMatrixAt(index, box.matrix);
      wicks.setColorAt(index, wickColor.set(candle.up ? CHART_UP_WICK : CHART_DOWN_WICK));

      const open = yFor(candle.open);
      const close = yFor(candle.close);
      const transform: CandleTransform = {
        x,
        y: height - (open + close) / 2,
        height: Math.max(1.5, Math.abs(close - open)) / Math.cos(PITCH),
      };
      if (candle.up) upTransforms.push(transform);
      else downTransforms.push(transform);
    });

    const up = new THREE.InstancedMesh(
      shadedCandleBox(true),
      bodyMat,
      Math.max(1, upTransforms.length),
    );
    const down = new THREE.InstancedMesh(
      shadedCandleBox(false),
      bodyMat,
      Math.max(1, downTransforms.length),
    );
    up.count = upTransforms.length;
    down.count = downTransforms.length;

    const edgeGeometry = showEdges ? new THREE.EdgesGeometry(new THREE.BoxGeometry()) : null;
    const upEdges = edgeGeometry
      ? upTransforms.map(() => new THREE.LineSegments(edgeGeometry, upEdgeMaterial))
      : [];
    const downEdges = edgeGeometry
      ? downTransforms.map(() => new THREE.LineSegments(edgeGeometry, downEdgeMaterial))
      : [];

    scene.add(wicks, up, down, ...upEdges, ...downEdges);

    const drawAt = (yaw: number) => {
      for (let i = 0; i < upTransforms.length; i++) {
        const item = upTransforms[i];
        applyCandleTransform(box, item, yaw, side);
        up.setMatrixAt(i, box.matrix);
        const edge = upEdges[i];
        if (edge) applyCandleTransform(edge, item, yaw, side);
      }
      for (let i = 0; i < downTransforms.length; i++) {
        const item = downTransforms[i];
        applyCandleTransform(box, item, yaw, side);
        down.setMatrixAt(i, box.matrix);
        const edge = downEdges[i];
        if (edge) applyCandleTransform(edge, item, yaw, side);
      }
      up.instanceMatrix.needsUpdate = true;
      down.instanceMatrix.needsUpdate = true;
      gl.render(scene, camera);
    };

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      angleRef.current = INITIAL_YAW;
    }
    drawAt(angleRef.current);

    let frame = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      angleRef.current = (angleRef.current + dt * SPIN_SPEED) % (Math.PI * 2);
      drawAt(angleRef.current);
      frame = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      } else if (!reduceMotion && !frame) {
        lastTime = performance.now();
        frame = window.requestAnimationFrame(tick);
      }
    };

    if (!reduceMotion && !document.hidden) {
      frame = window.requestAnimationFrame(tick);
    }
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
      for (const mesh of [wicks, up, down]) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      edgeGeometry?.dispose();
      bodyMat.dispose();
      wickMaterial.dispose();
      upEdgeMaterial.dispose();
      downEdgeMaterial.dispose();
    };
  }, [candles, layout, width, height]);

  return <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden="true" />;
});
