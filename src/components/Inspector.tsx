import type { AgentMode, Link, Node } from "../sim/model";
import { CVES, cveById } from "../sim/cves";
import { KIND_LABEL } from "../labels";

interface Props {
  node: Node | null;
  link: Link | null;
  onNode: (id: string, patch: Partial<Node>) => void;
  onLink: (id: string, patch: Partial<Link>) => void;
  onDelete: (id: string) => void;
}

const AGENT_LABEL: Record<AgentMode, string> = {
  off: "Não instalado",
  detect: "Detectar (sem bloqueio)",
  prevent: "Virtual patch (bloquear)",
};

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export function Inspector({ node, link, onNode, onLink, onDelete }: Props) {
  if (!node && !link) {
    return (
      <aside className="panel inspector">
        <h2>Propriedades</h2>
        <p className="muted">Selecione um dispositivo ou enlace no canvas para editar.</p>
      </aside>
    );
  }

  if (link) {
    const cves = link.tpRules;
    return (
      <aside className="panel inspector">
        <h2>Enlace</h2>
        <p className="muted small">Entre dispositivos; o IPS inline só enxerga o tráfego que atravessa este enlace.</p>
        <label className="row">
          <input type="checkbox" checked={link.tippingPoint} onChange={() => onLink(link.id, { tippingPoint: !link.tippingPoint, tpRules: link.tippingPoint ? [] : CVES.map((c) => c.id) })} />
          TippingPoint inline neste enlace
        </label>
        {link.tippingPoint && (
          <fieldset>
            <legend>Filtros ativos (CVE)</legend>
            {CVES.map((c) => (
              <label key={c.id} className="row">
                <input type="checkbox" checked={cves.includes(c.id)} onChange={() => onLink(link.id, { tpRules: toggle(cves, c.id) })} />
                <span className="mono">{c.id}</span> {c.name}
              </label>
            ))}
          </fieldset>
        )}
      </aside>
    );
  }

  const n = node!;
  return (
    <aside className="panel inspector">
      <h2>{n.label}</h2>
      <p className="muted small">{KIND_LABEL[n.kind]}</p>

      {n.kind !== "attacker" && n.kind !== "internet" && n.kind !== "switch" && n.kind !== "firewall" && (
        <>
          <label className="field">
            <span>Agente de virtual patch</span>
            <select value={n.agent} onChange={(e) => { const m = e.target.value as AgentMode; onNode(n.id, { agent: m, agentRules: m === "off" ? [] : CVES.map((c) => c.id) }); }}>
              {(Object.keys(AGENT_LABEL) as AgentMode[]).map((m) => <option key={m} value={m}>{AGENT_LABEL[m]}</option>)}
            </select>
          </label>
          <fieldset>
            <legend>Vulnerabilidades presentes</legend>
            {CVES.map((c) => (
              <label key={c.id} className="row">
                <input type="checkbox" checked={n.vulnerableTo.includes(c.id)} onChange={() => onNode(n.id, { vulnerableTo: toggle(n.vulnerableTo, c.id) })} />
                <span className="mono">{c.id}</span> {c.name}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Regras do agente</legend>
            {CVES.map((c) => (
              <label key={c.id} className="row">
                <input type="checkbox" checked={n.agentRules.includes(c.id)} onChange={() => onNode(n.id, { agentRules: toggle(n.agentRules, c.id) })} />
                {c.name}
              </label>
            ))}
          </fieldset>
        </>
      )}

      {n.vulnerableTo.length > 0 && (
        <div className="cve-card">
          {n.vulnerableTo.map((id) => {
            const c = cveById(id)!;
            return (
              <div key={id}>
                <div className="mono small">{c.id} · CVSS {c.cvss.toFixed(1)}</div>
                <div className="small">{c.product}</div>
                <div className="small muted">{c.service} · porta {c.port}</div>
              </div>
            );
          })}
        </div>
      )}

      <button className="danger" onClick={() => onDelete(n.id)}>Remover dispositivo</button>
    </aside>
  );
}
