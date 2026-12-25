"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

import { formatPercent, formatPrice } from "@/lib/format";
import type { StockQuote } from "@/lib/types";

type FloatingTickersProps = {
  stocks: StockQuote[];
  onSelect?: (symbol: string) => void;
};

const CARD_COUNT = 8;

export function FloatingTickers({ stocks, onSelect }: FloatingTickersProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const selectRef = useRef(onSelect);
  const [failed, setFailed] = useState(false);
  selectRef.current = onSelect;

  const visible = stocks.slice(0, CARD_COUNT);
  const signature = visible
    .map((stock) => `${stock.symbol}:${stock.price}:${stock.changePercent}`)
    .join("|");

  useEffect(() => {
    const host = hostRef.current;
    if (!host || visible.length === 0) return;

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
    camera.position.set(0, 0.1, 7.6);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.setAttribute("aria-hidden", "true");

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const light = new THREE.DirectionalLight(0x9ff3ff, 0.8);
    light.position.set(2, 4, 6);
    scene.add(light);

    const group = new THREE.Group();
    scene.add(group);

    const cards = visible.map((stock, index) => {
      const texture = makeTickerTexture(stock);
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.94), material);
      const angle = (index / visible.length) * Math.PI * 2;
      const radiusX = 3.35 + (index % 3) * 0.12;
      const radiusZ = 1.05 + (index % 2) * 0.08;
      mesh.position.set(Math.cos(angle) * radiusX, Math.sin(index * 1.7) * 0.28, Math.sin(angle) * radiusZ);
      mesh.userData = {
        symbol: stock.symbol,
        angle,
        radiusX,
        radiusZ,
        phase: index * 0.7,
        spin: 0.55 + (index % 4) * 0.12,
      };
      group.add(mesh);
      return mesh;
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let frame = 0;
    let yaw = 0;

    const resize = () => {
      const widthPx = host.clientWidth || 1;
      const heightPx = host.clientHeight || 1;
      camera.aspect = widthPx / heightPx;
      camera.updateProjectionMatrix();
      const narrow = widthPx < 640;
      camera.position.z = narrow ? 5.4 : 7.7;
      camera.position.y = 0.15;
      camera.lookAt(0, 0.42, 0);
      group.position.y = 0.42;
      group.scale.setScalar(1);
      const halfW =
        Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z * camera.aspect;
      const cardScale = narrow ? 0.82 : 1;
      const radiusX = Math.min(5.4, Math.max(1.2, halfW - 1.2));
      cards.forEach((card, index) => {
        const data = card.userData as { angle: number; radiusZ: number };
        card.visible = !narrow || index < 4;
        card.scale.setScalar(cardScale);
        if (narrow) {
          const slot = index - 1.5;
          card.position.x = slot * 0.72;
          card.position.z = Math.abs(slot) * 0.12;
        } else {
          card.position.x = Math.cos(data.angle) * radiusX;
          card.position.z = Math.sin(data.angle) * data.radiusZ;
        }
      });
      renderer.setSize(widthPx, heightPx, false);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const onClick = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(cards.filter((card) => card.visible))[0];
      const symbol = hit?.object.userData.symbol;
      if (typeof symbol === "string") selectRef.current?.(symbol);
    };
    renderer.domElement.addEventListener("click", onClick);

    const started = performance.now();
    const render = (now: number) => {
      frame = window.requestAnimationFrame(render);
      const elapsed = (now - started) / 1000;
      if (!reduceMotion) yaw += 0.0045;
      group.rotation.y = yaw;
      cards.forEach((card) => {
        const data = card.userData as {
          phase: number;
          spin: number;
        };
        if (!reduceMotion) {
          card.position.y = Math.sin(elapsed * 1.1 + data.phase) * 0.16;
        }
        card.lookAt(camera.position);
        if (!reduceMotion) {
          card.rotateY(Math.sin(elapsed * data.spin + data.phase) * 0.28);
          card.rotateZ(Math.sin(elapsed * 0.7 + data.phase) * 0.06);
        }
      });
      renderer.render(scene, camera);
    };
    frame = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("click", onClick);
      cards.forEach((card) => {
        card.geometry.dispose();
        const material = card.material as THREE.MeshBasicMaterial;
        material.map?.dispose();
        material.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
    // signature captures the quote fields drawn onto the cards
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  if (visible.length === 0) return null;

  return (
    <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#101624]">
      <div className="flex flex-wrap items-end justify-between gap-2 px-5 pt-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Market orbit</p>
          <h2 className="text-lg font-semibold text-white">Floating tickers</h2>
        </div>
        <p className="text-xs text-slate-500">The orbit turns and each card floats. Select one to load its chart.</p>
      </div>
      {failed ? (
        <p className="px-5 py-8 text-sm text-slate-400">3D tickers need WebGL in this browser.</p>
      ) : (
        <div ref={hostRef} className="h-72 w-full cursor-pointer sm:h-80" />
      )}
      <ul className="sr-only">
        {visible.map((stock) => (
          <li key={stock.symbol}>
            {stock.symbol} {formatPrice(stock.price, stock.currency)} {formatPercent(stock.changePercent)}
          </li>
        ))}
      </ul>
    </section>
  );
}

function makeTickerTexture(stock: StockQuote) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 280;
  const context = canvas.getContext("2d");
  if (context) {
    const positive = stock.changePercent >= 0;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "rgba(8, 14, 26, 0.92)";
    roundRect(context, 8, 8, 496, 264, 36);
    context.fill();
    context.strokeStyle = positive ? "rgba(52, 211, 153, 0.8)" : "rgba(251, 113, 133, 0.8)";
    context.lineWidth = 8;
    roundRect(context, 8, 8, 496, 264, 36);
    context.stroke();
    context.fillStyle = "#f8fafc";
    context.font = "700 72px sans-serif";
    context.fillText(stock.symbol, 40, 110);
    context.fillStyle = "#cbd5e1";
    context.font = "500 42px sans-serif";
    context.fillText(formatPrice(stock.price, stock.currency), 40, 172);
    context.fillStyle = positive ? "#34d399" : "#fb7185";
    context.font = "600 40px sans-serif";
    context.fillText(formatPercent(stock.changePercent), 40, 228);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function roundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}
