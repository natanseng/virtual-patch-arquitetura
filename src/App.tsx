import { useEffect, useMemo, useState } from "react";
import { Canvas } from "./components/Canvas";
import { Inspector } from "./components/Inspector";
import { CVES, cveById } from "./sim/cves";
import { step, type EventKind, type NodeKind, type SimEvent, type Topology, type Node } from "./sim/model";
import { PRESET_DATACENTER, PRESET_EDGE_HA } from "./presets";
import { KIND_LABEL } from "./labels";

interface SimState {
  topo: Topology;
  stepNo: number;
  log: SimEvent[];
  flags: Record<string, EventKind>;
  linkFlags: Record<string, true>;
  path: string[] | null;
  key: number;
}

const PRESETS: Record<string, { name: string; topo: Topology }> = {
  edge: { name: "Borda em HA e switch core", topo: PRESET_EDGE_HA },
  dc: { name: "Internet, SW core, FW datacenter e VMs", topo: PRESET_DATACENTER },
};

function initialState(topo: Topology): SimState {
  return { topo, stepNo: 0, log: [], flags: {}, linkFlags: {}, path: null, key: 0 };
}

const ADDABLE: NodeKind[] = ["server", "workstation", "vm", "switch", "firewall"];

export function App() {
  const [presetId, setPresetId] = useState<keyof typeof PRESETS>("edge");
  const [cveId, setCveId] = useState(CVES[1].id);
  const [sim, setSim] = useState<SimState>(() => initialState(PRESETS.edge.topo));
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [presenting, setPresenting] = useState(false);

  // Motor: um passo por intervalo, função pura sobre o estado anterior.
  const tick = () =>
    setSim((prev) => {
      const { topo, events } = step(prev.topo, prev.stepNo + 1, cveId);
      const flags = { ...prev.flags };
      const linkFlags = { ...prev.linkFlags };
      for (const e of events) {
        flags[e.target] = e.kind;
        if (e.linkId) linkFlags[e.linkId] = true;
      }
      const last = events[events.length - 1];
      return {
        topo,
        stepNo: prev.stepNo + 1,
        log: [...prev.log, ...events],
        flags,
        linkFlags,
        path: last ? last.path : prev.path,
        key: events.length ? prev.key + 1 : prev.key,
      };
    });

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(tick, 1400);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, cveId]);

  const selectedNode = useMemo(() => sim.topo.nodes.find((n) => n.id === selected) ?? null, [sim.topo, selected]);
  const selectedLink = useMemo(() => sim.topo.links.find((l) => l.id === selected) ?? null, [sim.topo, selected]);
  const cve = cveById(cveId)!;

  const loadPreset = (id: keyof typeof PRESETS) => {
    setRunning(false);
    setPresetId(id);
    setSelected(null);
    setSim(initialState(PRESETS[id].topo));
  };

  const reset = () => {
    setRunning(false);
    setSim((prev) => ({
      ...initialState({ ...prev.topo, nodes: prev.topo.nodes.map((n) => ({ ...n, compromised: n.kind === "attacker" })) }),
    }));
  };

  const updateTopo = (fn: (t: Topology) => Topology) => setSim((prev) => ({ ...prev, topo: fn(prev.topo) }));

  const patchNode = (id: string, patch: Partial<Node>) =>
    updateTopo((t) => ({ ...t, nodes: t.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) }));

  const moveNode = (id: string, x: number, y: number) => patchNode(id, { x, y });

  const addDevice = (kind: NodeKind) => {
    const id = `n${Date.now()}`;
    updateTopo((t) => ({
      ...t,
      nodes: [...t.nodes, { id, kind, label: `${KIND_LABEL[kind]} ${t.nodes.length + 1}`, x: 500, y: 300, vulnerableTo: [], agent: "off", agentRules: [], compromised: false }],
    }));
    setSelected(id);
  };

  const deleteNode = (id: string) => {
    updateTopo((t) => ({
      nodes: t.nodes.filter((n) => n.id !== id),
      links: t.links.filter((l) => l.a !== id && l.b !== id),
    }));
    setSelected(null);
  };

  const patchLink = (id: string, patch: Partial<Topology["links"][number]>) =>
    updateTopo((t) => ({ ...t, links: t.links.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));

  const last = sim.log[sim.log.length - 1];
  const compromisedCount = sim.topo.nodes.filter((n) => n.compromised).length;

  return (
    <div className={`app${presenting ? " presenting" : ""}`}>
      <header className="topbar">
        <div className="brand">
          <span className="logo-placeholder" title="PENDENTE: logo em /assets/trendai-logo.svg">[logo pendente]</span>
          <div>
            <h1>Virtual Patching Simulator</h1>
            <p className="muted small">Simulação ilustrativa · dados de CVE a validar</p>
          </div>
        </div>
        <div className="controls">
          <select aria-label="Cenário" value={presetId} onChange={(e) => loadPreset(e.target.value as keyof typeof PRESETS)}>
            {Object.entries(PRESETS).map(([id, p]) => <option key={id} value={id}>{p.name}</option>)}
          </select>
          <select aria-label="Vulnerabilidade do ataque" value={cveId} onChange={(e) => setCveId(e.target.value)}>
            {CVES.map((c) => <option key={c.id} value={c.id}>{c.id} · {c.name}</option>)}
          </select>
          <button onClick={() => setRunning((r) => !r)} className="primary">{running ? "Pausar" : "Executar"}</button>
          <button onClick={tick} disabled={running}>Passo</button>
          <button onClick={reset}>Reiniciar</button>
          <button onClick={() => setPresenting((p) => !p)}>{presenting ? "Sair da apresentação" : "Modo apresentação"}</button>
        </div>
      </header>

      {!presenting && (
        <aside className="panel palette">
          <h2>Dispositivos</h2>
          {ADDABLE.map((k) => (
            <button key={k} className="palette-item" onClick={() => addDevice(k)}>+ {KIND_LABEL[k]}</button>
          ))}
        </aside>
      )}

      <main className="stage">
        <Canvas
          topo={sim.topo}
          flags={sim.flags}
          linkFlags={sim.linkFlags}
          activePath={sim.path}
          activeKey={sim.key}
          selected={selected}
          onSelect={setSelected}
          onMove={moveNode}
        />
        <div className="status">
          <span>Passo {sim.stepNo}</span>
          <span>Comprometidos: {compromisedCount}</span>
          <span>Ataque: <span className="mono">{cve.id}</span> · CVSS {cve.cvss.toFixed(1)}</span>
          {last && <span className={`last ${last.kind}`}>{last.text}</span>}
        </div>
      </main>

      {!presenting && (
        <section className="right">
          <Inspector
            node={selectedNode}
            link={selectedLink}
            onNode={patchNode}
            onLink={patchLink}
            onDelete={deleteNode}
          />
          <div className="panel log">
            <h2>Eventos</h2>
            {sim.log.length === 0 && <p className="muted small">Nenhum evento. Execute ou dê um passo.</p>}
            <ul className="events">
              {sim.log.slice(-30).map((e, i) => (
                <li key={i} className={e.kind}><span className="mono small">{e.step}</span> {e.text}</li>
              ))}
            </ul>
            <p className="muted small">{cve.summary}</p>
          </div>
        </section>
      )}
    </div>
  );
}
