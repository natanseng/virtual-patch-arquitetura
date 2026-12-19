import type { Topology } from "./sim/model";

// Topologia A: dois firewalls de borda em HA (ativo/passivo) -> switch core -> servidores e estações.
export const PRESET_EDGE_HA: Topology = {
  nodes: [
    { id: "net", kind: "internet", label: "Internet", x: 90, y: 260, vulnerableTo: [], agent: "off", agentRules: [], compromised: false },
    { id: "fw", kind: "firewall", label: "Firewall de borda (HA)", x: 270, y: 260, vulnerableTo: [], agent: "off", agentRules: [], compromised: false },
    { id: "sw", kind: "switch", label: "Switch core", x: 460, y: 260, vulnerableTo: [], agent: "off", agentRules: [], compromised: false },
    { id: "app", kind: "server", label: "Servidor de aplicação", x: 680, y: 110, vulnerableTo: ["CVE-2021-44228"], agent: "off", agentRules: [], compromised: false },
    { id: "fs", kind: "server", label: "Servidor de arquivos", x: 680, y: 260, vulnerableTo: ["CVE-2017-0144"], agent: "off", agentRules: [], compromised: false },
    { id: "ws1", kind: "workstation", label: "Estação 01", x: 680, y: 410, vulnerableTo: ["CVE-2019-0708"], agent: "off", agentRules: [], compromised: false },
    { id: "atk", kind: "attacker", label: "Atacante (interno)", x: 460, y: 440, vulnerableTo: [], agent: "off", agentRules: [], compromised: true },
  ],
  links: [
    { id: "l1", a: "net", b: "fw", tippingPoint: false, tpRules: [] },
    { id: "l2", a: "fw", b: "sw", tippingPoint: false, tpRules: [] },
    { id: "l3", a: "sw", b: "app", tippingPoint: false, tpRules: [] },
    { id: "l4", a: "sw", b: "fs", tippingPoint: false, tpRules: [] },
    { id: "l5", a: "sw", b: "ws1", tippingPoint: false, tpRules: [] },
    { id: "l6", a: "sw", b: "atk", tippingPoint: false, tpRules: [] },
  ],
};

// Topologia B: internet -> FW borda -> SW core -> FW datacenter -> VMs.
export const PRESET_DATACENTER: Topology = {
  nodes: [
    { id: "net", kind: "internet", label: "Internet", x: 80, y: 260, vulnerableTo: [], agent: "off", agentRules: [], compromised: false },
    { id: "fwb", kind: "firewall", label: "Firewall de borda", x: 240, y: 260, vulnerableTo: [], agent: "off", agentRules: [], compromised: false },
    { id: "sw", kind: "switch", label: "Switch core", x: 400, y: 260, vulnerableTo: [], agent: "off", agentRules: [], compromised: false },
    { id: "fwd", kind: "firewall", label: "Firewall datacenter", x: 560, y: 260, vulnerableTo: [], agent: "off", agentRules: [], compromised: false },
    { id: "vm1", kind: "vm", label: "VM aplicação", x: 740, y: 130, vulnerableTo: ["CVE-2021-44228"], agent: "off", agentRules: [], compromised: false },
    { id: "vm2", kind: "vm", label: "VM arquivos", x: 740, y: 390, vulnerableTo: ["CVE-2017-0144"], agent: "off", agentRules: [], compromised: false },
    { id: "atk", kind: "attacker", label: "Atacante (interno)", x: 400, y: 440, vulnerableTo: [], agent: "off", agentRules: [], compromised: true },
  ],
  links: [
    { id: "l1", a: "net", b: "fwb", tippingPoint: false, tpRules: [] },
    { id: "l2", a: "fwb", b: "sw", tippingPoint: false, tpRules: [] },
    { id: "l3", a: "sw", b: "fwd", tippingPoint: false, tpRules: [] },
    { id: "l4", a: "fwd", b: "vm1", tippingPoint: false, tpRules: [] },
    { id: "l5", a: "fwd", b: "vm2", tippingPoint: false, tpRules: [] },
    { id: "l6", a: "sw", b: "atk", tippingPoint: false, tpRules: [] },
  ],
};
