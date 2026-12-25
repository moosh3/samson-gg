"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "./globals.css";

import graphData from "../public/wiki-graph.json";

interface GraphNode {
  id: string;
  hue: number;
  group: string;
  degree: number;
  component: number;
  component_size: number;
  fresh: boolean;
}

interface GraphEdge {
  source: string;
  target: string;
}

interface GraphMeta {
  version: number;
  nodes: number;
  edges: number;
  components: number;
}

interface GraphData {
  meta: GraphMeta;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

interface SimNode extends GraphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  twinkle: number;
}

interface SimEdge {
  a: number;
  b: number;
  hueA: number;
  hueB: number;
  seed: number;
}

interface SelectionInfo {
  id: string;
  hue: number;
  group: string;
  degree: number;
  componentSize: number;
  neighbors: string[];
  neighborCount: number;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
  drift: number;
}

interface TrailPoint {
  x: number;
  y: number;
}

const data = graphData as unknown as GraphData;

const TAU = Math.PI * 2;

/** Winter-night palette. Hues for graph categories stay untouched; these are scenery only. */
const SKY = {
  top: "#04060e",
  mid: "#0a1224",
  horizon: "#141f3a",
  auroraTeal: "64, 224, 178",
  auroraMint: "125, 249, 208",
  auroraViolet: "167, 139, 250",
  santa: "229, 72, 77",
  pine: "52, 211, 153",
  gold: "245, 196, 81",
  moon: "255, 238, 208",
  ink: "8, 11, 24",
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const fract = (v: number) => v - Math.floor(v);

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Group counts for the legend, derived from the anonymous node categories. */
const legend = (() => {
  const counts = new Map<string, number>();
  const hues = new Map<string, number>();
  for (const node of data.nodes) {
    counts.set(node.group, (counts.get(node.group) ?? 0) + 1);
    hues.set(node.group, node.hue);
  }
  return [...counts.entries()]
    .map(([group, count]) => ({ group, count, hue: hues.get(group) ?? 210 }))
    .sort((a, b) => b.count - a.count);
})();

const freshCount = data.nodes.filter((node) => node.fresh).length;

function roundRect(
  gc: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  gc.beginPath();
  gc.moveTo(x + r, y);
  gc.arcTo(x + w, y, x + w, y + h, r);
  gc.arcTo(x + w, y + h, x, y + h, r);
  gc.arcTo(x, y + h, x, y, r);
  gc.arcTo(x, y, x + w, y, r);
  gc.closePath();
}

/** One reindeer silhouette, legs galloping on `beat`. */
function drawReindeer(
  gc: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  s: number,
  ink: string,
  rim: string,
  beat: number,
) {
  gc.lineCap = "round";
  gc.lineJoin = "round";

  // Legs
  gc.strokeStyle = ink;
  gc.lineWidth = 2.6 * s;
  gc.beginPath();
  gc.moveTo(ox - 6 * s, oy + 3 * s);
  gc.lineTo(ox - 11 * s + beat * 4 * s, oy + 16 * s);
  gc.moveTo(ox + 6 * s, oy + 3 * s);
  gc.lineTo(ox + 11 * s - beat * 4 * s, oy + 16 * s);
  gc.stroke();

  // Body
  gc.fillStyle = ink;
  gc.beginPath();
  gc.ellipse(ox, oy, 13 * s, 6 * s, -0.12, 0, TAU);
  gc.fill();

  // Neck
  gc.strokeStyle = ink;
  gc.lineWidth = 4.2 * s;
  gc.beginPath();
  gc.moveTo(ox + 9 * s, oy - 3 * s);
  gc.lineTo(ox + 19 * s, oy - 13 * s);
  gc.stroke();

  // Head
  gc.fillStyle = ink;
  gc.beginPath();
  gc.ellipse(ox + 22 * s, oy - 15 * s, 4.6 * s, 3.2 * s, -0.4, 0, TAU);
  gc.fill();

  // Antlers
  gc.strokeStyle = ink;
  gc.lineWidth = 1.5 * s;
  gc.beginPath();
  gc.moveTo(ox + 20 * s, oy - 18 * s);
  gc.lineTo(ox + 15 * s, oy - 27 * s);
  gc.moveTo(ox + 20 * s, oy - 18 * s);
  gc.lineTo(ox + 26 * s, oy - 25 * s);
  gc.stroke();

  // Moonlit rim along the back
  gc.strokeStyle = rim;
  gc.lineWidth = 1.1 * s;
  gc.beginPath();
  gc.ellipse(ox, oy, 13 * s, 6 * s, -0.12, Math.PI * 1.1, Math.PI * 2.0);
  gc.stroke();
}

/** Santa's sleigh, drawn in local coordinates with +x pointing along travel. */
function drawSleigh(gc: CanvasRenderingContext2D, scale: number, t: number) {
  const ink = `rgba(${SKY.ink}, 0.95)`;
  const rim = `rgba(${SKY.moon}, 0.45)`;
  const beat = Math.sin(t * 9);

  gc.save();
  gc.scale(scale, scale);
  gc.lineCap = "round";
  gc.lineJoin = "round";

  // Team
  drawReindeer(gc, 48, -4, 1, ink, rim, beat);
  drawReindeer(gc, 70, -2, 0.9, ink, rim, -beat);

  // Harness
  gc.strokeStyle = rim;
  gc.lineWidth = 1.1;
  gc.beginPath();
  gc.moveTo(28, 4);
  gc.lineTo(62, -4);
  gc.moveTo(28, 8);
  gc.lineTo(82, -2);
  gc.stroke();

  // Runner
  gc.strokeStyle = ink;
  gc.lineWidth = 3;
  gc.beginPath();
  gc.moveTo(-34, 14);
  gc.lineTo(34, 14);
  gc.quadraticCurveTo(46, 14, 50, 0);
  gc.stroke();

  // Body
  gc.fillStyle = ink;
  gc.beginPath();
  gc.moveTo(-30, -4);
  gc.quadraticCurveTo(-30, -13, -18, -13);
  gc.lineTo(20, -13);
  gc.quadraticCurveTo(33, -13, 33, -2);
  gc.lineTo(26, 12);
  gc.lineTo(-24, 12);
  gc.closePath();
  gc.fill();

  // Moonlit top edge
  gc.strokeStyle = rim;
  gc.lineWidth = 1.2;
  gc.beginPath();
  gc.moveTo(-28, -7);
  gc.quadraticCurveTo(-18, -14, 18, -14);
  gc.quadraticCurveTo(30, -14, 33, -5);
  gc.stroke();

  // Gift sacks
  gc.fillStyle = `rgba(${SKY.pine}, 0.9)`;
  roundRect(gc, -24, -31, 19, 17, 4);
  gc.fill();
  roundRect(gc, -1, -29, 17, 15, 4);
  gc.fill();

  // Ribbons
  gc.strokeStyle = `rgba(${SKY.gold}, 0.85)`;
  gc.lineWidth = 1.6;
  gc.beginPath();
  gc.moveTo(-14.5, -31);
  gc.lineTo(-14.5, -14);
  gc.moveTo(-24, -23);
  gc.lineTo(-5, -23);
  gc.moveTo(7.5, -29);
  gc.lineTo(7.5, -14);
  gc.stroke();

  // Santa
  gc.fillStyle = `rgba(${SKY.santa}, 0.95)`;
  gc.beginPath();
  gc.arc(12, -27, 6, 0, TAU);
  gc.fill();

  // Beard
  gc.fillStyle = "rgba(240, 244, 255, 0.9)";
  gc.beginPath();
  gc.ellipse(14, -22, 5, 3.4, 0.2, 0, TAU);
  gc.fill();

  // Hat
  gc.fillStyle = `rgba(${SKY.santa}, 0.98)`;
  gc.beginPath();
  gc.moveTo(8, -31);
  gc.quadraticCurveTo(16, -42, 24, -38);
  gc.quadraticCurveTo(16, -36, 9, -30);
  gc.closePath();
  gc.fill();
  gc.fillStyle = "rgba(248, 250, 255, 0.95)";
  gc.beginPath();
  gc.arc(24.5, -38, 2.6, 0, TAU);
  gc.fill();

  // Lead lantern
  const glow = gc.createRadialGradient(40, 0, 0, 40, 0, 14);
  glow.addColorStop(0, `rgba(${SKY.gold}, 0.85)`);
  glow.addColorStop(1, `rgba(${SKY.gold}, 0)`);
  gc.fillStyle = glow;
  gc.beginPath();
  gc.arc(40, 0, 14, 0, TAU);
  gc.fill();
  gc.fillStyle = `rgba(${SKY.gold}, 0.95)`;
  gc.beginPath();
  gc.arc(40, 0, 2.4, 0, TAU);
  gc.fill();

  gc.restore();
}

/** Scratch layer holding the crescent moon; punched out once and reused every frame. */
const MOON_R = 100;

function createMoonLayer(): HTMLCanvasElement {
  const layer = document.createElement("canvas");
  layer.width = 256;
  layer.height = 256;
  const ml = layer.getContext("2d");
  if (!ml) return layer;
  ml.fillStyle = `rgba(${SKY.moon}, 0.92)`;
  ml.beginPath();
  ml.arc(128, 128, MOON_R, 0, TAU);
  ml.fill();
  ml.globalCompositeOperation = "destination-out";
  ml.beginPath();
  ml.arc(128 - MOON_R * 0.45, 128 - MOON_R * 0.28, MOON_R * 0.92, 0, TAU);
  ml.fill();
  ml.globalCompositeOperation = "source-over";
  return layer;
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selRef = useRef(-1);
  const [selection, setSelection] = useState<SelectionInfo | null>(null);
  const [lap, setLap] = useState(0);
  const [giftId, setGiftId] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const gc: CanvasRenderingContext2D = ctx;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    gc.setTransform(dpr, 0, 0, dpr, 0, 0);

    const rand = mulberry32(0x51feb9ce);
    const margin = Math.min(width, height) * 0.07 + 14;
    const cx = width / 2;
    const cy = height / 2;

    // --- Build the graph model -------------------------------------------------
    const nodes: SimNode[] = data.nodes.map((n) => ({
      ...n,
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      radius: 1.9 + Math.min(5.4, Math.log2(n.degree + 1) * 0.4),
      phase: rand() * Math.PI * 2,
      twinkle: rand(),
    }));

    const nodeIndex = new Map<string, number>();
    data.nodes.forEach((n, i) => nodeIndex.set(n.id, i));

    const edges: SimEdge[] = [];
    const adjacency: Set<number>[] = nodes.map(() => new Set<number>());
    for (const e of data.edges) {
      const a = nodeIndex.get(e.source);
      const b = nodeIndex.get(e.target);
      if (a === undefined || b === undefined || a === b) continue;
      edges.push({ a, b, hueA: nodes[a].hue, hueB: nodes[b].hue, seed: edges.length });
      adjacency[a].add(b);
      adjacency[b].add(a);
    }

    // --- Seed layers: giant web inside, secondary clusters on the rim, isolates
    // scattered across the outer annulus. Elliptical scaling fills the viewport.
    const mainComponent = nodes.reduce((best, n) =>
      n.component_size > best.component_size ? n : best, nodes[0]);
    const mainCompId = mainComponent.component;
    const rimA = Math.max(width * 0.47, margin + 10);
    const rimB = Math.max(height * 0.47, margin + 10);

    const clusterMembers = new Map<number, number[]>();
    nodes.forEach((n, i) => {
      if (n.component === mainCompId || n.component_size === 1) return;
      const list = clusterMembers.get(n.component);
      if (list) list.push(i);
      else clusterMembers.set(n.component, [i]);
    });
    const clusters = [...clusterMembers.values()].sort((a, b) => b.length - a.length);

    nodes.forEach((n, i) => {
      if (n.component === mainCompId) {
        const theta = rand() * Math.PI * 2;
        const dist = Math.sqrt(rand()) * 0.9;
        n.x = cx + Math.cos(theta) * dist * rimA;
        n.y = cy + Math.sin(theta) * dist * rimB;
      } else if (n.component_size === 1) {
        const theta = rand() * Math.PI * 2;
        const band = 0.83 + rand() * 0.15;
        n.x = cx + Math.cos(theta) * band * rimA;
        n.y = cy + Math.sin(theta) * band * rimB;
      } else {
        const clusterIndex = clusters.findIndex((members) => members.includes(i));
        const angle = ((clusterIndex + 0.35) / Math.max(1, clusters.length)) * Math.PI * 2;
        const clusterRadius = Math.sqrt(clusterMembers.get(n.component)!.length) *
          Math.min(width, height) * 0.014 + Math.min(width, height) * 0.025;
        const spread = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * clusterRadius;
        const centerX = cx + Math.cos(angle) * rimA * 0.88;
        const centerY = cy + Math.sin(angle) * rimB * 0.88;
        n.x = centerX + Math.cos(spread) * r;
        n.y = centerY + Math.sin(spread) * r;
      }
    });

    // --- Physics ---------------------------------------------------------------
    const MAX_DEGREE = Math.max(1, ...nodes.map((n) => n.degree));
    const CELL = 64;
    const targetDist = Math.min(width, height) * 0.09;

    function applyForces(cooling: number) {
      const cols = Math.ceil(width / CELL) + 1;
      const rows = Math.ceil(height / CELL) + 1;
      const grid = new Map<number, number[]>();
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const gx = clamp(Math.floor(n.x / CELL), 0, cols - 1);
        const gy = clamp(Math.floor(n.y / CELL), 0, rows - 1);
        const key = gx * rows + gy;
        const bucket = grid.get(key);
        if (bucket) bucket.push(i);
        else grid.set(key, [i]);
      }

      // Repulsion inside neighbouring grid cells: O(n) instead of O(n²).
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const gx = clamp(Math.floor(a.x / CELL), 0, cols - 1);
        const gy = clamp(Math.floor(a.y / CELL), 0, rows - 1);
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            const nx = gx + dx;
            const ny = gy + dy;
            if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
            const bucket = grid.get(nx * rows + ny);
            if (!bucket) continue;
            for (const j of bucket) {
              if (j <= i) continue;
              const b = nodes[j];
              const deltaX = a.x - b.x;
              const deltaY = a.y - b.y;
              const dist = Math.sqrt(deltaX * deltaX + deltaY * deltaY) || 1;
              const minDist = a.radius + b.radius + 13;
              if (dist < minDist) {
                const force = ((minDist - dist) / minDist) * 0.62 * cooling;
                const fx = (deltaX / dist) * force;
                const fy = (deltaY / dist) * force;
                a.vx += fx;
                a.vy += fy;
                b.vx -= fx;
                b.vy -= fy;
              }
            }
          }
        }
      }

      // Spring attraction along edges, weighted down for hubs so top hubs don't
      // yank hundreds of leaves into a single blob.
      for (const edge of edges) {
        const a = nodes[edge.a];
        const b = nodes[edge.b];
        const deltaX = b.x - a.x;
        const deltaY = b.y - a.y;
        const dist = Math.sqrt(deltaX * deltaX + deltaY * deltaY) || 1;
        const weight = 1 / Math.sqrt(Math.max(a.degree, b.degree, MAX_DEGREE / 8));
        const force = (dist - targetDist) * 0.00042 * weight * cooling;
        const fx = (deltaX / dist) * force;
        const fy = (deltaY / dist) * force;
        a.vx += fx;
        a.vy += fy;
        b.vx -= fx;
        b.vy -= fy;
      }

      for (const n of nodes) {
        n.vx += (cx - n.x) * 0.0001 * cooling;
        n.vy += (cy - n.y) * 0.0001 * cooling;

        n.vx *= 0.9;
        n.vy *= 0.9;
        n.x += n.vx;
        n.y += n.vy;

        // Soft walls keep the field inside the viewport without hard clamping.
        if (n.x < margin) n.x += (margin - n.x) * 0.12;
        if (n.x > width - margin) n.x -= (n.x - (width - margin)) * 0.12;
        if (n.y < margin) n.y += (margin - n.y) * 0.12;
        if (n.y > height - margin) n.y -= (n.y - (height - margin)) * 0.12;
      }
    }

    for (let i = 0; i < 220; i++) {
      applyForces(clamp(1 - i / 280, 0.35, 1));
    }

    // Fit camera to the settled bounds.
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const n of nodes) {
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x);
      maxY = Math.max(maxY, n.y);
    }
    const fitZoom = clamp(
      Math.min(width / (maxX - minX + 90), height / (maxY - minY + 90)),
      0.55,
      1.25,
    );
    const boundsCenterX = (minX + maxX) / 2;
    const boundsCenterY = (minY + maxY) / 2;

    const cam = { cx: boundsCenterX, cy: boundsCenterY, zoom: fitZoom };
    const pointer = { sx: -1, sy: -1, active: false };

    const screenX = (n: SimNode) => width / 2 + (n.x - cam.cx) * cam.zoom;
    const screenY = (n: SimNode) => height / 2 + (n.y - cam.cy) * cam.zoom;

    function zoomAt(clientX: number, clientY: number, factor: number) {
      const nextZoom = clamp(cam.zoom * factor, 0.3, 8);
      const worldX = cam.cx + (clientX - width / 2) / cam.zoom;
      const worldY = cam.cy + (clientY - height / 2) / cam.zoom;
      cam.zoom = nextZoom;
      cam.cx = worldX - (clientX - width / 2) / nextZoom;
      cam.cy = worldY - (clientY - height / 2) / nextZoom;
    }

    function nearestNode(clientX: number, clientY: number): number {
      let best = -1;
      let bestDist = Infinity;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const sx = screenX(n);
        const sy = screenY(n);
        const dx = sx - clientX;
        const dy = sy - clientY;
        const dist = Math.hypot(dx, dy);
        const hitRadius = Math.max(6, n.radius * cam.zoom + 5);
        if (dist < hitRadius && dist < bestDist) {
          best = i;
          bestDist = dist;
        }
      }
      return best;
    }

    let lastClickId = -1;
    let lastClickAt = 0;

    function selectNode(clientX: number, clientY: number, now: number) {
      const idx = nearestNode(clientX, clientY);
      if (idx < 0) {
        selRef.current = -1;
        setSelection(null);
        return;
      }
      const n = nodes[idx];
      selRef.current = idx;
      const neighbors = [...adjacency[idx]];
      setSelection({
        id: n.id,
        hue: n.hue,
        group: n.group,
        degree: n.degree,
        componentSize: n.component_size,
        neighbors: neighbors.slice(0, 6).map((i) => nodes[i].id),
        neighborCount: neighbors.length,
      });
      // Double-click a node to fly the camera onto it.
      if (idx === lastClickId && now - lastClickAt < 380) {
        cam.cx = n.x;
        cam.cy = n.y;
        cam.zoom = Math.max(cam.zoom, 1.6);
      }
      lastClickId = idx;
      lastClickAt = now;
    }

    // --- Pointer / camera wiring ------------------------------------------------
    let dragId = -1;
    let dragLastX = 0;
    let dragLastY = 0;
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragId = e.pointerId;
      dragLastX = e.clientX;
      dragLastY = e.clientY;
      downX = e.clientX;
      downY = e.clientY;
      pointer.sx = e.clientX;
      pointer.sy = e.clientY;
      pointer.active = true;
      canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.sx = e.clientX;
      pointer.sy = e.clientY;
      pointer.active = true;
      if (dragId === e.pointerId) {
        const dx = e.clientX - dragLastX;
        const dy = e.clientY - dragLastY;
        cam.cx -= dx / cam.zoom;
        cam.cy -= dy / cam.zoom;
        dragLastX = e.clientX;
        dragLastY = e.clientY;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId === dragId) {
        dragId = -1;
        const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
        if (moved < 5) selectNode(e.clientX, e.clientY, performance.now());
      }
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0016));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        selRef.current = -1;
        setSelection(null);
      } else if (e.key === "+" || e.key === "=") {
        zoomAt(width / 2, height / 2, 1.25);
      } else if (e.key === "-") {
        zoomAt(width / 2, height / 2, 0.8);
      } else if (e.key === "f") {
        cam.cx = boundsCenterX;
        cam.cy = boundsCenterY;
        cam.zoom = fitZoom;
      }
    };

    const handleResize = () => {
      const prevWidth = width;
      const prevHeight = height;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      gc.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Keep the scenery anchored to the viewport instead of drifting off-screen.
      const scaleX = width / Math.max(1, prevWidth);
      const scaleY = height / Math.max(1, prevHeight);
      for (const s of stars) {
        s.x *= scaleX;
        s.y *= scaleY;
      }
      for (const f of flakes) {
        f.x *= scaleX;
        f.y *= scaleY;
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", handleResize);

    // --- Background stars --------------------------------------------------------
    // Stored in normalised coordinates so a resize keeps the sky intact.
    const stars = Array.from({ length: 260 }, () => ({
      x: rand() * width,
      y: rand() * height,
      size: rand() * 1.15 + 0.35,
      alpha: rand() * 0.28 + 0.06,
      phase: rand() * Math.PI * 2,
    }));

    // A handful of brighter winter stars with a soft cross flare.
    const brightStars = Array.from({ length: 9 }, () => ({
      x: rand() * width,
      y: rand() * height * 0.8,
      size: rand() * 0.9 + 1.1,
      phase: rand() * Math.PI * 2,
    }));

    // --- Snowfall ----------------------------------------------------------------
    const flakes: Flake[] = Array.from({ length: 170 }, () => {
      const depth = rand();
      return {
        x: rand() * width,
        y: rand() * height,
        r: 0.5 + depth * 2.1,
        vy: 12 + depth * 52,
        phase: rand() * TAU,
        drift: 6 + depth * 16,
      };
    });

    // --- Sleigh flight -----------------------------------------------------------
    const LAP_SECONDS = 46;
    const sleighTrail: TrailPoint[] = [];
    let lastLap = 0;
    let lastSleighX = -1;
    let giftIndex = -1;
    let giftUntil = -1;
    let lastGiftProgress = -1;
    const moonLayer = createMoonLayer();

    function sleighPose(t: number) {
      const p = fract(t / LAP_SECONDS);
      const x = (-0.18 + p * 1.36) * width;
      const y =
        height * (0.16 + 0.05 * Math.sin(p * Math.PI)) +
        Math.sin(t * 1.7) * Math.min(width, height) * 0.012;
      return { x, y, p };
    }

    function dropGift(t: number, x: number, y: number) {
      // The present lands on whichever node sits closest beneath the sleigh.
      let best = -1;
      let bestDist = Infinity;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.degree === 0) continue;
        const dx = screenX(n) - x;
        const dy = screenY(n) - y;
        const d = dx * dx + dy * dy;
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      if (best < 0) return;
      giftIndex = best;
      giftUntil = t + 9;
      setGiftId(nodes[best].id);
    }

    let time = 0;
    let animId = 0;

    function drawSky(t: number) {
      // Winter night: deep indigo overhead, colder light near the horizon.
      const sky = gc.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, SKY.top);
      sky.addColorStop(0.55, SKY.mid);
      sky.addColorStop(1, SKY.horizon);
      gc.fillStyle = sky;
      gc.fillRect(0, 0, width, height);

      // Aurora curtains over the northern horizon.
      gc.save();
      gc.globalCompositeOperation = "screen";
      const bands = [
        { color: SKY.auroraTeal, base: 0.3, amp: 0.07, alpha: 0.2, speed: 0.055, thick: 120 },
        { color: SKY.auroraMint, base: 0.42, amp: 0.05, alpha: 0.13, speed: -0.038, thick: 78 },
        { color: SKY.auroraViolet, base: 0.22, amp: 0.09, alpha: 0.12, speed: 0.026, thick: 150 },
      ];
      for (const band of bands) {
        const baseY = height * band.base;
        const grad = gc.createLinearGradient(0, baseY - band.thick, 0, baseY + band.thick);
        grad.addColorStop(0, `rgba(${band.color}, 0)`);
        grad.addColorStop(0.45, `rgba(${band.color}, ${band.alpha})`);
        grad.addColorStop(1, `rgba(${band.color}, 0)`);
        gc.strokeStyle = grad;
        gc.lineWidth = band.thick;
        gc.beginPath();
        for (let x = -40; x <= width + 40; x += 40) {
          const y =
            baseY +
            Math.sin(x * 0.0042 + t * band.speed) * height * band.amp +
            Math.sin(x * 0.0013 - t * band.speed * 0.7) * height * band.amp * 0.6;
          if (x === -40) gc.moveTo(x, y);
          else gc.lineTo(x, y);
        }
        gc.stroke();
      }
      gc.restore();

      // Distant starfield (screen space).
      gc.fillStyle = "#ffffff";
      for (const s of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(t * 1.1 + s.phase);
        gc.globalAlpha = clamp(s.alpha + twinkle * 0.14, 0, 0.75);
        gc.beginPath();
        gc.arc(s.x, s.y, s.size, 0, TAU);
        gc.fill();
      }

      // Winter stars with a faint cross flare.
      for (const s of brightStars) {
        const twinkle = 0.5 + 0.5 * Math.sin(t * 0.9 + s.phase);
        const flare = s.size * (5 + twinkle * 4);
        gc.globalAlpha = clamp(0.12 + twinkle * 0.24, 0, 0.5);
        gc.strokeStyle = `rgba(${SKY.moon}, 0.9)`;
        gc.lineWidth = 0.7;
        gc.beginPath();
        gc.moveTo(s.x - flare, s.y);
        gc.lineTo(s.x + flare, s.y);
        gc.moveTo(s.x, s.y - flare);
        gc.lineTo(s.x, s.y + flare);
        gc.stroke();
        gc.globalAlpha = clamp(0.35 + twinkle * 0.45, 0, 0.9);
        gc.fillStyle = "#ffffff";
        gc.beginPath();
        gc.arc(s.x, s.y, s.size * 0.9, 0, TAU);
        gc.fill();
      }
      gc.globalAlpha = 1;
    }

    function drawMoon() {
      const mx = width * 0.84;
      const my = height * 0.17;
      const r = Math.min(width, height) * 0.035 + 12;
      const halo = gc.createRadialGradient(mx, my, r * 0.6, mx, my, r * 7);
      halo.addColorStop(0, `rgba(${SKY.moon}, 0.16)`);
      halo.addColorStop(1, `rgba(${SKY.moon}, 0)`);
      gc.fillStyle = halo;
      gc.beginPath();
      gc.arc(mx, my, r * 7, 0, TAU);
      gc.fill();

      // The crescent is carved on a scratch layer so the sky is not punched out.
      const scale = r / MOON_R;
      gc.drawImage(
        moonLayer,
        mx - 128 * scale,
        my - 128 * scale,
        256 * scale,
        256 * scale,
      );
    }

    function drawDistantComet(t: number) {
      const period = 96;
      const p = fract(t / period);
      const visible = p < 0.16;
      if (!visible) return;
      const q = p / 0.16;
      const x = -120 + (width + 260) * q;
      const y = height * (0.08 + 0.22 * q);
      const tail = 90 + q * 40;
      const alpha = clamp(Math.sin(q * Math.PI) * 0.9, 0, 1);

      gc.save();
      gc.globalCompositeOperation = "screen";
      for (let i = 0; i < 16; i++) {
        const f = i / 16;
        const px = x - tail * f;
        const py = y - tail * f * 0.42;
        gc.globalAlpha = alpha * (1 - f) * 0.5;
        gc.fillStyle = `rgba(${SKY.gold}, 1)`;
        gc.beginPath();
        gc.arc(px, py, 2.6 * (1 - f * 0.7), 0, TAU);
        gc.fill();
      }
      const glow = gc.createRadialGradient(x, y, 0, x, y, 22);
      glow.addColorStop(0, `rgba(255, 252, 235, ${alpha})`);
      glow.addColorStop(1, `rgba(${SKY.gold}, 0)`);
      gc.globalAlpha = 1;
      gc.fillStyle = glow;
      gc.beginPath();
      gc.arc(x, y, 22, 0, TAU);
      gc.fill();
      gc.restore();
    }

    function drawSleighScene(t: number) {
      const { x, y, p } = sleighPose(t);

      // The sleigh loops off-screen; drop the trail so it never streaks across the sky.
      if (lastSleighX >= 0 && x < lastSleighX) sleighTrail.length = 0;
      lastSleighX = x;

      // Comet trail behind the sleigh.
      sleighTrail.push({ x, y });
      if (sleighTrail.length > 70) sleighTrail.shift();
      gc.save();
      gc.globalCompositeOperation = "screen";
      for (let i = 0; i < sleighTrail.length; i++) {
        const point = sleighTrail[i];
        const f = i / Math.max(1, sleighTrail.length - 1);
        const fade = f * f;
        const twinkle = 0.6 + 0.4 * Math.sin(t * 6 + i * 0.7);
        gc.globalAlpha = fade * 0.7 * twinkle;
        gc.fillStyle = `rgba(${SKY.gold}, 1)`;
        gc.beginPath();
        gc.arc(point.x - f * 34, point.y - f * 12, 1.1 + f * 2.2, 0, TAU);
        gc.fill();
      }
      gc.restore();

      const scale = clamp(Math.min(width, height) / 1150, 0.5, 1.25);
      const bob = Math.sin(t * 2.3) * 3;
      gc.save();
      gc.translate(x, y + bob);
      const tilt = Math.sin(t * 1.7) * 0.045;
      gc.rotate(tilt);
      drawSleigh(gc, scale, t);
      gc.restore();

      // A present drops from the sleigh as it crosses the apex of its arc.
      if (lastGiftProgress < 0.45 && p >= 0.45) dropGift(t, x, y);
      lastGiftProgress = p;

      // Lap counter for the status readout.
      const lap = Math.floor(t / LAP_SECONDS);
      if (lap !== lastLap) {
        lastLap = lap;
        setLap(lap);
      }
    }

    function drawSnow(t: number, dt: number) {
      gc.fillStyle = "#ffffff";
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.x += Math.sin(t * 0.8 + f.phase) * f.drift * dt;
        if (f.y > height + 6) {
          f.y = -6;
          f.x = rand() * width;
        }
        if (f.x < -6) f.x = width + 6;
        if (f.x > width + 6) f.x = -6;
        gc.globalAlpha = clamp(0.14 + f.r * 0.24, 0, 0.72);
        gc.beginPath();
        gc.arc(f.x, f.y, f.r, 0, TAU);
        gc.fill();
      }
      gc.globalAlpha = 1;
    }

    function draw(t: number, dt: number) {
      gc.clearRect(0, 0, width, height);
      drawSky(t);
      drawMoon();
      drawDistantComet(t);

      const selIdx = selRef.current;
      const egoNodes: Set<number> | null =
        selIdx >= 0 ? new Set([selIdx, ...adjacency[selIdx]]) : null;
      const maxDim = Math.max(width, height);

      // --- Edges ----------------------------------------------------------------
      gc.lineCap = "round";
      for (const edge of edges) {
        const a = nodes[edge.a];
        const b = nodes[edge.b];
        const ax = screenX(a), ay = screenY(a);
        const bx = screenX(b), by = screenY(b);
        const distScreen = Math.hypot(bx - ax, by - ay);
        const degreeWeight = 1 / Math.sqrt(Math.max(a.degree, b.degree, 1));
        const fade = clamp(1 - distScreen / (maxDim * 1.06), 0.08, 1);
        let opacity = clamp((0.16 + degreeWeight * 0.55) * fade, 0.015, 0.78);
        let lineWidth = 0.55 + degreeWeight * 1.1;

        const egoEdge = selIdx >= 0 && (edge.a === selIdx || edge.b === selIdx);
        if (selIdx >= 0) {
          if (egoEdge) {
            opacity = Math.min(1, opacity + 0.35);
            lineWidth += 1.1;
          } else {
            opacity *= 0.1;
          }
        }
        if (opacity < 0.012) continue;

        gc.beginPath();
        gc.moveTo(ax, ay);
        gc.lineTo(bx, by);
        gc.strokeStyle = `hsla(${edge.hueA}, 74%, 68%, ${opacity})`;
        gc.lineWidth = lineWidth;
        gc.stroke();

        // Travelling glint along readable edges.
        if (opacity >= 0.1 && selIdx < 0) {
          const g = fract(t * 0.31 + edge.seed * 0.6180339);
          const px = ax + (bx - ax) * g;
          const py = ay + (by - ay) * g;
          gc.beginPath();
          gc.arc(px, py, clamp(lineWidth * 0.9, 0.6, 2.2), 0, TAU);
          gc.fillStyle = `hsla(${edge.hueA}, 90%, 82%, ${opacity * 0.85})`;
          gc.fill();
        }
      }

      // --- Nodes ----------------------------------------------------------------
      if (pointer.active) {
        pointer.sx = clamp(pointer.sx, 0, width);
        pointer.sy = clamp(pointer.sy, 0, height);
      }
      const hoverRadiusScreen = 42;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const sx = screenX(n);
        const sy = screenY(n);
        if (sx < -40 || sy < -40 || sx > width + 40 || sy > height + 40) continue;

        const pulse = 0.5 + 0.5 * Math.sin(t * 1.4 + n.phase);
        let radius = n.radius * cam.zoom;
        let alpha = 0.42 + pulse * 0.34 + (n.fresh ? 0.12 : 0);

        const hovered = pointer.active
          ? clamp(1 - Math.hypot(sx - pointer.sx, sy - pointer.sy) / hoverRadiusScreen, 0, 1)
          : 0;

        const inEgo = selIdx >= 0 && egoNodes!.has(i);
        const isSelected = selIdx === i;

        if (selIdx >= 0) {
          if (inEgo) {
            alpha = Math.min(1, alpha + 0.1);
            radius *= isSelected ? 1.35 : 1.12;
          } else {
            alpha *= 0.16;
          }
        }

        if (hovered > 0) {
          radius += hovered * 3.2;
          alpha = Math.min(1, alpha + hovered * 0.42);
        }

        const hue = n.hue;
        const glowSize = radius * (isSelected ? 5.2 : n.degree >= 40 ? 3.0 : hovered > 0.05 ? 4.0 : 0);

        if (glowSize > 0) {
          const glowAlpha = isSelected ? 0.5 : hovered > 0.05 ? 0.38 * hovered + 0.12 : 0.2;
          const grad = gc.createRadialGradient(sx, sy, radius * 0.4, sx, sy, glowSize);
          grad.addColorStop(0, `hsla(${hue}, 82%, 70%, ${glowAlpha})`);
          grad.addColorStop(1, `hsla(${hue}, 82%, 70%, 0)`);
          gc.fillStyle = grad;
          gc.beginPath();
          gc.arc(sx, sy, glowSize, 0, TAU);
          gc.fill();
        }

        // Hub halo ring: visual anchor without drowning neighbours.
        if (n.degree >= 40) {
          gc.strokeStyle = `hsla(${hue}, 78%, 64%, ${0.18 * (0.6 + pulse * 0.4)})`;
          gc.lineWidth = 1;
          gc.beginPath();
          gc.arc(sx, sy, radius * 1.9, 0, TAU);
          gc.stroke();
        }

        // Freshness aurora: pages revised in the last 30 days wear a warm ring.
        if (n.fresh) {
          gc.strokeStyle = `hsla(${hue}, 90%, 74%, ${0.22 * (0.7 + pulse * 0.3)})`;
          gc.lineWidth = 0.9;
          gc.beginPath();
          gc.arc(sx, sy, radius * 1.35, 0, TAU);
          gc.stroke();
        }

        gc.fillStyle = `hsl(${hue} 78% 64%)`;
        gc.globalAlpha = alpha;
        gc.beginPath();
        gc.arc(sx, sy, radius, 0, TAU);
        gc.fill();
        gc.globalAlpha = 1;

        // A present just landed here: gold ribbon ring, then Santa's red wrap.
        if (i === giftIndex && t < giftUntil) {
          const life = clamp((giftUntil - t) / 9, 0, 1);
          const giftPulse = 0.5 + 0.5 * Math.sin(t * 3.4);
          gc.strokeStyle = `rgba(${SKY.gold}, ${0.55 * life * (0.6 + giftPulse * 0.4)})`;
          gc.lineWidth = 1.3;
          gc.beginPath();
          gc.arc(sx, sy, radius * 1.75 + giftPulse * 2.4, 0, TAU);
          gc.stroke();
          gc.strokeStyle = `rgba(${SKY.santa}, ${0.4 * life})`;
          gc.lineWidth = 1;
          gc.beginPath();
          gc.arc(sx, sy, radius * 2.25 + giftPulse * 3.2, 0, TAU);
          gc.stroke();
        }

        // Focus rings around the selected node.
        if (isSelected) {
          for (let r = 1.6; r <= 2.6; r += 0.35) {
            gc.strokeStyle = `hsla(${hue}, 88%, 74%, ${0.28})`;
            gc.lineWidth = 1.2;
            gc.beginPath();
            gc.arc(sx, sy, radius * r + pulse * 2, 0, TAU);
            gc.stroke();
          }
        }
      }

      // Santa crosses above the constellation.
      drawSleighScene(t);
      drawSnow(t, dt);
    }

    let previous = performance.now();

    function loop(now: number) {
      const dt = clamp((now - previous) / 1000, 0, 0.05);
      previous = now;
      time += dt;
      draw(time, dt);

      // Gentle continuous settling keeps the web alive without jitter.
      applyForces(0.06);
      animId = requestAnimationFrame(loop);
    }

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const visibleLegend = useMemo(() => legend, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden" style={{ background: "var(--bg-primary)" }}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        style={{ display: "block" }}
        aria-label="Anonymous knowledge constellation: an interactive graph of nodes and edges, seen under a winter sky with Santa's sleigh crossing the aurora"
      />

      {/* Scanlines */}
      <div
        className="fixed inset-0 pointer-events-none z-20"
        style={{
          background:
            "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px)",
        }}
      />

      {/* Top-left: identity + live stats */}
      <div
        className="pointer-events-none z-30"
        style={{
          position: "fixed",
          left: 16,
          top: 14,
          fontFamily: "var(--font-geist-mono, ui-monospace), SFMono-Regular, Menlo, monospace",
          color: "#e4e4e7",
        }}
      >
        <div style={{ fontSize: 10, letterSpacing: "0.14em", opacity: 0.55 }}>
          samson.gg · knowledge constellation
        </div>
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            marginTop: 3,
            color: "var(--festive-gold)",
          }}
        >
          {data.meta.nodes.toLocaleString()} nodes · {data.meta.edges.toLocaleString()} edges ·{" "}
          {data.meta.components.toLocaleString()} islands · {freshCount.toLocaleString()} fresh
        </div>
        <div style={{ fontSize: 10, marginTop: 3, opacity: 0.6, letterSpacing: "0.08em" }}>
          winter night · aurora active · sleigh overhead
        </div>
      </div>

      {/* Top-right: Santa status */}
      <div
        className="pointer-events-none z-30"
        style={{
          position: "fixed",
          right: 14,
          top: 14,
          fontFamily: "var(--font-geist-mono, ui-monospace), SFMono-Regular, Menlo, monospace",
          color: "#e4e4e7",
          background: "rgba(10, 14, 28, 0.55)",
          border: "1px solid rgba(245, 196, 81, 0.28)",
          borderRadius: 10,
          padding: "8px 11px",
          fontSize: 10,
          lineHeight: 1.6,
          minWidth: 168,
        }}
      >
        <div
          style={{
            color: "var(--festive-santa)",
            fontWeight: 700,
            letterSpacing: "0.16em",
            fontSize: 10,
          }}
        >
          SANTA IS HERE
        </div>
        <div style={{ color: "#a1a1aa" }}>
          sleigh pass {lap.toLocaleString()} · comet overhead
        </div>
        <div style={{ color: "#71717a" }}>
          aurora <span style={{ color: "var(--festive-pine)" }}>●</span> snow{" "}
          <span style={{ color: "var(--festive-pine)" }}>●</span> gifts landing
        </div>
      </div>

      {/* Bottom-right: category legend */}
      <div
        className="pointer-events-none z-30"
        style={{
          position: "fixed",
          right: 14,
          bottom: 14,
          fontFamily: "var(--font-geist-mono, ui-monospace), SFMono-Regular, Menlo, monospace",
          color: "#a1a1aa",
          background: "rgba(10, 14, 28, 0.55)",
          padding: "7px 9px",
          borderRadius: 8,
          border: "1px solid rgba(255,255,255,0.09)",
          fontSize: 10,
          lineHeight: 1.5,
        }}
      >
        {visibleLegend.map((entry) => (
          <div key={entry.group} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: `hsl(${entry.hue} 80% 66%)`,
                display: "inline-block",
              }}
            />
            <span style={{ minWidth: 58 }}>{entry.group}</span>
            <span style={{ color: "#71717a", fontSize: 9 }}>{entry.count.toLocaleString()}</span>
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: "hsl(48 90% 70%)",
              display: "inline-block",
            }}
          />
          <span style={{ minWidth: 58 }}>fresh ≤30d</span>
          <span style={{ color: "#71717a", fontSize: 9 }}>{freshCount.toLocaleString()}</span>
        </div>
        <div
          style={{
            marginTop: 5,
            paddingTop: 5,
            borderTop: "1px solid rgba(255,255,255,0.09)",
            color: "#71717a",
            fontSize: 9,
            letterSpacing: "0.1em",
          }}
        >
          scene
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: "var(--festive-gold)",
              boxShadow: "0 0 8px rgba(245, 196, 81, 0.6)",
              display: "inline-block",
            }}
          />
          <span style={{ minWidth: 58 }}>sleigh trail</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: "var(--festive-santa)",
              boxShadow: "0 0 8px rgba(229, 72, 77, 0.6)",
              display: "inline-block",
            }}
          />
          <span style={{ minWidth: 58 }}>present landed</span>
        </div>
      </div>

      {/* Bottom-left: controls hint + selected-node card */}
      <div
        className="pointer-events-none z-30"
        style={{
          position: "fixed",
          left: 16,
          bottom: 14,
          fontFamily: "var(--font-geist-mono, ui-monospace), SFMono-Regular, Menlo, monospace",
          fontSize: 10,
          color: "#71717a",
          opacity: 0.85,
          letterSpacing: "0.05em",
        }}
      >
        scroll zoom · drag pan · click node · double-click fly · esc clear · f fit
      </div>

      {selection && (
        <div
          className="pointer-events-none z-30"
          style={{
            position: "fixed",
            left: 16,
            bottom: 50,
            background: "rgba(14, 18, 34, 0.88)",
            border: "1px solid rgba(229, 72, 77, 0.35)",
            borderRadius: 10,
            padding: "10px 12px",
            fontFamily: "var(--font-geist-mono, ui-monospace), SFMono-Regular, Menlo, monospace",
            color: "#e4e4e7",
            fontSize: 11,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: "50%",
                background: `hsl(${selection.hue} 82% 69%)`,
                boxShadow: `0 0 12px hsla(${selection.hue}, 80%, 68%, 0.55)`,
                display: "inline-block",
              }}
            />
            <span style={{ fontWeight: 700 }}>{selection.id}</span>
            <span style={{ color: "#a1a1aa" }}>
              · {selection.degree} links · {selection.group}
            </span>
          </div>
          <div style={{ marginTop: 6, color: "#71717a", fontSize: 10 }}>
            island of {selection.componentSize.toLocaleString()} · neighbors{" "}
            {selection.neighbors.join(" ")}
            {selection.neighborCount > selection.neighbors.length
              ? ` +${selection.neighborCount - selection.neighbors.length} more`
              : ""}
          </div>
          {giftId === selection.id && (
            <div style={{ marginTop: 4, color: "var(--festive-gold)", fontSize: 10 }}>
              ★ a present landed here tonight
            </div>
          )}
        </div>
      )}
    </div>
  );
}
