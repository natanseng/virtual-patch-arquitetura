import { useMemo, useRef, useState, type WheelEvent, type PointerEvent as RPointerEvent } from "react";
import type { EventKind, Node, Topology, NodeKind } from "../sim/model";
import { KIND_LABEL } from "../labels";

interface Props {
  topo: Topology;
  flags: Record<string, EventKind>;     // último evento por nó
  linkFlags: Record<string, true>;      // enlaces onde o TippingPoint bloqueou
  activePath: string[] | null;          // caminho do último evento, para animação
  activeKey: number;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onMove: (id: string, x: number, y: number) => void;
}

const COLOR: Record<string, string> = {
  compromised: "var(--state-compromised)",
  detected: "var(--state-detected)",
  blocked: "var(--state-blocked)",
};

function flagColor(kind?: EventKind) {
  if (!kind) return null;
  if (kind === "exploit") return COLOR.compromised;
  if (kind === "detected-agent") return COLOR.detected;
  return COLOR.blocked;
}

// Ícones em traço fino, desenhados em SVG (sem ícones de terceiros).
function Icon({ kind, color }: { kind: NodeKind; color: string }) {
  const s = { fill: "none", stroke: color, strokeWidth: 1.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  switch (kind) {
    case "internet":
      return <g {...s}><circle r="22" /><ellipse rx="10" ry="22" /><line x1="-22" y1="0" x2="22" y2="0" /></g>;
    case "firewall":
      return <g {...s}><rect x="-26" y="-18" width="52" height="36" rx="4" /><line x1="-26" y1="-6" x2="26" y2="-6" /><line x1="-26" y1="6" x2="26" y2="6" /></g>;
    case "switch":
      return <g {...s}><rect x="-26" y="-14" width="52" height="28" rx="4" /><line x1="-16" y1="-4" x2="-16" y2="4" /><line x1="-6" y1="-4" x2="-6" y2="4" /><line x1="4" y1="-4" x2="4" y2="4" /><line x1="14" y1="-4" x2="14" y2="4" /></g>;
    case "server":
      return <g {...s}><rect x="-20" y="-24" width="40" height="48" rx="3" /><line x1="-20" y1="-8" x2="20" y2="-8" /><line x1="-20" y1="8" x2="20" y2="8" /></g>;
    case "vm":
      return <g {...s}><rect x="-24" y="-18" width="48" height="30" rx="3" /><line x1="-10" y1="12" x2="10" y2="12" /><line x1="0" y1="12" x2="0" y2="18" /></g>;
    case "workstation":
      return <g {...s}><rect x="-24" y="-18" width="48" height="30" rx="3" /><line x1="-10" y1="12" x2="10" y2="12" /><line x1="0" y1="12" x2="0" y2="18" /></g>;
    case "attacker":
      return <g {...s}><circle r="16" /><line x1="-24" y1="0" x2="-12" y2="0" /><line x1="24" y1="0" x2="12" y2="0" /><line x1="0" y1="-24" x2="0" y2="-12" /><line x1="0" y1="24" x2="0" y2="12" /></g>;
  }
}

export function Canvas({ topo, flags, linkFlags, activePath, activeKey, selected, onSelect, onMove }: Props) {
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const dragRef = useRef<null | { kind: "pan"; sx: number; sy: number; vx: number; vy: number } | { kind: "node"; id: string; sx: number; sy: number; nx: number; ny: number }>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const byId = useMemo(() => new Map(topo.nodes.map((n) => [n.id, n])), [topo.nodes]);

  const toSvg = (cx: number, cy: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: ((cx - r.left) / r.width) * 1000 / view.k, y: ((cy - r.top) / r.height) * 600 / view.k };
  };

  const onWheel = (e: WheelEvent) => {
    const k = Math.min(2.2, Math.max(0.5, view.k * (e.deltaY < 0 ? 1.1 : 0.9)));
    setView((v) => ({ ...v, k }));
  };

  const onPointerDown = (e: RPointerEvent) => {
    if (e.target === svgRef.current || (e.target as SVGElement).dataset?.bg) {
      dragRef.current = { kind: "pan", sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y };
      onSelect(null);
      (e.target as Element).setPointerCapture?.(e.pointerId);
    }
  };

  const onPointerMove = (e: RPointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    if (d.kind === "pan") {
      const r = svgRef.current!.getBoundingClientRect();
      setView((v) => ({ ...v, x: d.vx + ((e.clientX - d.sx) / r.width) * 1000, y: d.vy + ((e.clientY - d.sy) / r.height) * 600 }));
    } else {
      const p = toSvg(e.clientX, e.clientY);
      onMove(d.id, Math.round(p.x - d.sx + d.nx), Math.round(p.y - d.sy + d.ny));
    }
  };

  const startNodeDrag = (e: RPointerEvent, n: Node) => {
    e.stopPropagation();
    const p = toSvg(e.clientX, e.clientY);
    dragRef.current = { kind: "node", id: n.id, sx: p.x, sy: p.y, nx: n.x, ny: n.y };
    onSelect(n.id);
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };

  const pathPoints = activePath
    ? activePath.map((id) => byId.get(id)).filter((n): n is Node => !!n).map((n) => `${n.x},${n.y}`).join(" ")
    : null;

  return (
    <svg
      ref={svgRef}
      className="canvas"
      viewBox="0 0 1000 600"
      role="img"
      aria-label="Topologia da rede simulada"
      onWheel={onWheel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => (dragRef.current = null)}
      onPointerLeave={() => (dragRef.current = null)}
    >
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="var(--grid-line)" />
        </pattern>
      </defs>
      <rect data-bg="1" x="-2000" y="-2000" width="5000" height="5000" fill="url(#grid)" />
      <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
        {topo.links.map((l) => {
          const a = byId.get(l.a)!;
          const b = byId.get(l.b)!;
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          const blocked = !!linkFlags[l.id];
          return (
            <g key={l.id}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="link" />
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth={18} style={{ cursor: "pointer" }} onClick={(e) => { e.stopPropagation(); onSelect(l.id); }} onPointerDown={(e) => e.stopPropagation()} />
              {l.tippingPoint && (
                <g className={`inline-ips${blocked ? " is-blocked" : ""}`} transform={`translate(${mx} ${my})`}>
                  <rect x="-30" y="-12" width="60" height="24" rx="4" />
                  <text y="4" textAnchor="middle">TippingPoint</text>
                </g>
              )}
            </g>
          );
        })}
        {pathPoints && <polyline key={activeKey} points={pathPoints} className="path-flash" />}
        {topo.nodes.map((n) => {
          const f = flags[n.id];
          const stroke = n.compromised ? COLOR.compromised : flagColor(f) ?? "var(--text-secondary)";
          const isSel = selected === n.id;
          return (
            <g
              key={n.id}
              transform={`translate(${n.x} ${n.y})`}
              className={`node${isSel ? " is-selected" : ""}`}
              onPointerDown={(e) => startNodeDrag(e, n)}
              onClick={(e) => { e.stopPropagation(); onSelect(n.id); }}
            >
              <circle r="30" fill="transparent" />
              <circle r="46" className="halo" style={{ opacity: n.compromised || f ? 1 : 0, stroke }} />
              <Icon kind={n.kind} color={stroke} />
              {n.agent !== "off" && (
                <g transform="translate(26 -26)">
                  <circle r="7" className="agent-badge" />
                  <text y="3" textAnchor="middle">{n.agent === "prevent" ? "P" : "D"}</text>
                </g>
              )}
              <text y="48" textAnchor="middle" className="node-label">{n.label}</text>
              <text y="62" textAnchor="middle" className="node-kind">{KIND_LABEL[n.kind]}</text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
