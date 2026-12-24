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

const data = graphData as unknown as GraphData;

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

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selRef = useRef(-1);
  const [selection, setSelection] = useState<SelectionInfo | null>(null);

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
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      gc.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", handleResize);

    // --- Background stars --------------------------------------------------------
    const stars = Array.from({ length: 260 }, () => ({
      x: rand() * width,
      y: rand() * height,
      size: rand() * 1.15 + 0.35,
      alpha: rand() * 0.28 + 0.06,
      phase: rand() * Math.PI * 2,
    }));

    let time = 0;
    let animId = 0;

    function draw() {
      time += 0.016;
      gc.clearRect(0, 0, width, height);

      // Nebula glow over the dark page background.
      const backdrop = gc.createRadialGradient(
        width / 2, height / 2, 0,
        width / 2, height / 2, Math.hypot(width, height) * 0.62,
      );
      backdrop.addColorStop(0, "rgba(40, 56, 96, 0.26)");
      backdrop.addColorStop(0.45, "rgba(28, 36, 62, 0.12)");
      backdrop.addColorStop(1, "rgba(12, 14, 24, 0)");
      gc.fillStyle = backdrop;
      gc.fillRect(0, 0, width, height);

      // Distant starfield (screen space).
      gc.fillStyle = "#ffffff";
      for (const s of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(time * 1.1 + s.phase);
        gc.globalAlpha = clamp(s.alpha + twinkle * 0.14, 0, 0.75);
        gc.beginPath();
        gc.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        gc.fill();
      }
      gc.globalAlpha = 1;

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
          const t = fract(time * 0.31 + edge.seed * 0.6180339);
          const px = ax + (bx - ax) * t;
          const py = ay + (by - ay) * t;
          gc.beginPath();
          gc.arc(px, py, clamp(lineWidth * 0.9, 0.6, 2.2), 0, Math.PI * 2);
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

        const pulse = 0.5 + 0.5 * Math.sin(time * 1.4 + n.phase);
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
          gc.arc(sx, sy, glowSize, 0, Math.PI * 2);
          gc.fill();
        }

        // Hub halo ring: visual anchor without drowning neighbours.
        if (n.degree >= 40) {
          gc.strokeStyle = `hsla(${hue}, 78%, 64%, ${0.18 * (0.6 + pulse * 0.4)})`;
          gc.lineWidth = 1;
          gc.beginPath();
          gc.arc(sx, sy, radius * 1.9, 0, Math.PI * 2);
          gc.stroke();
        }

        // Freshness aurora: pages revised in the last 30 days wear a warm ring.
        if (n.fresh) {
          gc.strokeStyle = `hsla(${hue}, 90%, 74%, ${0.22 * (0.7 + pulse * 0.3)})`;
          gc.lineWidth = 0.9;
          gc.beginPath();
          gc.arc(sx, sy, radius * 1.35, 0, Math.PI * 2);
          gc.stroke();
        }

        gc.fillStyle = `hsl(${hue} 78% 64%)`;
        gc.globalAlpha = alpha;
        gc.beginPath();
        gc.arc(sx, sy, radius, 0, Math.PI * 2);
        gc.fill();
        gc.globalAlpha = 1;

        // Focus rings around the selected node.
        if (isSelected) {
          for (let r = 1.6; r <= 2.6; r += 0.35) {
            gc.strokeStyle = `hsla(${hue}, 88%, 74%, ${0.28})`;
            gc.lineWidth = 1.2;
            gc.beginPath();
            gc.arc(sx, sy, radius * r + pulse * 2, 0, Math.PI * 2);
            gc.stroke();
          }
        }
      }

      // Gentle continuous settling keeps the web alive without jitter.
      applyForces(0.06);
      animId = requestAnimationFrame(draw);
    }

    draw();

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
        aria-label="Anonymous knowledge constellation: an interactive graph of nodes and edges"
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
        <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>
          {data.meta.nodes.toLocaleString()} nodes · {data.meta.edges.toLocaleString()} edges ·{" "}
          {data.meta.components.toLocaleString()} islands · {freshCount.toLocaleString()} fresh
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
          background: "rgba(13, 14, 24, 0.55)",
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
            background: "rgba(20, 20, 34, 0.85)",
            border: "1px solid rgba(255,255,255,0.14)",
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
        </div>
      )}
    </div>
  );
}
