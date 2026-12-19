// Modelo: topologia, dispositivos de virtual patching e motor de propagação por caminho.

export type NodeKind = "internet" | "firewall" | "switch" | "server" | "workstation" | "vm" | "attacker";
export type AgentMode = "off" | "detect" | "prevent";

export interface Node {
  id: string;
  kind: NodeKind;
  label: string;
  x: number;
  y: number;
  vulnerableTo: string[];   // CVE ids presentes no host
  agent: AgentMode;         // agente de virtual patch no host
  agentRules: string[];     // CVEs cobertas pelo agente
  compromised: boolean;
}

export interface Link {
  id: string;
  a: string;
  b: string;
  tippingPoint: boolean;    // IPS inline (TippingPoint) neste enlace
  tpRules: string[];       // CVEs cobertas pelo IPS inline
}

export interface Topology {
  nodes: Node[];
  links: Link[];
}

export type EventKind = "exploit" | "blocked-tp" | "blocked-agent" | "detected-agent";

export interface SimEvent {
  step: number;
  kind: EventKind;
  target: string;
  linkId?: string;
  path: string[];          // ids de nó percorridos, para animação
  text: string;
}

// Caminho mais curto no grafo (BFS). Não considera política de firewall:
// tráfego leste-oeste dentro da rede não é filtrado pela borda.
export function shortestPath(topo: Topology, from: string, to: string): Link[] | null {
  const adj = new Map<string, Link[]>();
  for (const l of topo.links) {
    adj.set(l.a, [...(adj.get(l.a) ?? []), l]);
    adj.set(l.b, [...(adj.get(l.b) ?? []), l]);
  }
  const prev = new Map<string, { node: string; link: Link }>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur === to) break;
    for (const l of adj.get(cur) ?? []) {
      const nxt = l.a === cur ? l.b : l.a;
      if (seen.has(nxt)) continue;
      seen.add(nxt);
      prev.set(nxt, { node: cur, link: l });
      queue.push(nxt);
    }
  }
  if (!seen.has(to)) return null;
  const path: Link[] = [];
  let c = to;
  while (c !== from) {
    const p = prev.get(c)!;
    path.unshift(p.link);
    c = p.node;
  }
  return path;
}

// Um passo: cada nó comprometido tenta explorar cada alvo vulnerável ainda não comprometido.
// A primeira camada no caminho que intercepta encerra a tentativa:
// 1) IPS inline no enlace (TippingPoint) com a CVE coberta
// 2) agente no host alvo em modo prevent com a CVE coberta
// 3) agente em modo detect: registra, não bloqueia
export function step(topo: Topology, stepNo: number, cve: string): { topo: Topology; events: SimEvent[] } {
  const nodes = topo.nodes.map((n) => ({ ...n }));
  const events: SimEvent[] = [];
  const sources = nodes.filter((n) => n.compromised).map((n) => n.id);
  const attempted = new Set<string>();

  for (const srcId of sources) {
    for (const tgt of nodes) {
      if (tgt.compromised || attempted.has(tgt.id)) continue;
      if (!tgt.vulnerableTo.includes(cve)) continue;
      const path = shortestPath(topo, srcId, tgt.id);
      if (!path) continue;
      const nodePath = [srcId];
      let cur = srcId;
      for (const l of path) {
        cur = l.a === cur ? l.b : l.a;
        nodePath.push(cur);
      }
      {
        const blockingLink = path.find((l) => l.tippingPoint && l.tpRules.includes(cve));
        if (blockingLink) {
          events.push({ step: stepNo, kind: "blocked-tp", target: tgt.id, linkId: blockingLink.id, path: nodePath, text: `TippingPoint bloqueou ${cve} no enlace antes de ${tgt.label}` });
          attempted.add(tgt.id);
          continue;
        }
        if (tgt.agent === "prevent" && tgt.agentRules.includes(cve)) {
          events.push({ step: stepNo, kind: "blocked-agent", target: tgt.id, path: nodePath, text: `Agente bloqueou ${cve} em ${tgt.label}` });
          attempted.add(tgt.id);
          continue;
        }
        if (tgt.agent === "detect" && tgt.agentRules.includes(cve)) {
          tgt.compromised = true;
          events.push({ step: stepNo, kind: "detected-agent", target: tgt.id, path: nodePath, text: `Agente detectou ${cve} em ${tgt.label}, sem bloqueio` });
          continue;
        }
        tgt.compromised = true;
        events.push({ step: stepNo, kind: "exploit", target: tgt.id, path: nodePath, text: `${cve} explorada com sucesso em ${tgt.label}` });
        continue;
      }
    }
  }
  return { topo: { nodes, links: topo.links }, events };
}
