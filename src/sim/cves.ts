// Catálogo de vulnerabilidades usadas na demo.
// CVEs listadas abaixo são públicas e conhecidas (NVD/MITRE). Os identificadores de
// regra do agente e do TippingPoint (DV/filtro) NÃO estão preenchidos: devem ser
// confirmados em docs.trendmicro.com antes da demo com cliente.
export interface Cve {
  id: string;
  name: string;
  product: string;
  cvss: number;
  vector: string;
  summary: string;
  // Porta e serviço explorados, para o painel técnico.
  service: string;
  port: number;
  // Regra de virtual patch (identificadores a preencher após validação)
  agentRuleRef: string;
  tippingPointRef: string;
}

export const CVES: Cve[] = [
  {
    id: "CVE-2021-44228",
    name: "Log4Shell",
    product: "Apache Log4j 2.0–2.14.1",
    cvss: 10.0,
    vector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H",
    summary: "Lookup JNDI em mensagens de log permite execução remota de código sem autenticação.",
    service: "Aplicação Java (log)",
    port: 8080,
    agentRuleRef: "PENDENTE",
    tippingPointRef: "PENDENTE",
  },
  {
    id: "CVE-2017-0144",
    name: "EternalBlue",
    product: "SMBv1 (Windows)",
    cvss: 8.1,
    vector: "CVSS:3.0/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:H/A:H",
    summary: "Falha de corrupção de memória no SMBv1 que permite execução remota de código.",
    service: "SMBv1",
    port: 445,
    agentRuleRef: "PENDENTE",
    tippingPointRef: "PENDENTE",
  },
  {
    id: "CVE-2019-0708",
    name: "BlueKeep",
    product: "RDP (Windows)",
    cvss: 9.8,
    vector: "CVSS:3.0/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H",
    summary: "Falha de pré-autenticação no serviço RDP que permite execução remota de código.",
    service: "RDP",
    port: 3389,
    agentRuleRef: "PENDENTE",
    tippingPointRef: "PENDENTE",
  },
];

export const cveById = (id: string) => CVES.find((c) => c.id === id);
