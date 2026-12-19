import type { NodeKind } from "./sim/model";

export const KIND_LABEL: Record<NodeKind, string> = {
  internet: "Internet",
  firewall: "Firewall",
  switch: "Switch",
  server: "Servidor",
  workstation: "Estação",
  vm: "VM",
  attacker: "Atacante",
};
