# Virtual Patching Simulator

Simulação visual de propagação de ataque e do efeito de camadas de virtual patching
(agente TrendAI e TrendAI TippingPoint inline).

## Build

```bash
npm install
npm run dev      # desenvolvimento
npm run build    # gera dist/index.html (arquivo único, offline)
```

## Estado atual (rascunho)

- Topologia A: internet → firewall de borda (HA) → switch core → servidores e estações, com atacante interno.
- Topologia B: internet → firewall de borda → switch core → firewall de datacenter → VMs.
- Agente de virtual patch por host (detectar ou bloquear) com regras por CVE.
- TippingPoint inline por enlace, com filtros por CVE.
- Motor por caminho: o IPS só atua sobre tráfego que atravessa o enlace onde está instalado.
- CVEs de demonstração: CVE-2021-44228 (Log4Shell), CVE-2017-0144 (EternalBlue), CVE-2019-0708 (BlueKeep).

## Pendências

- [ ] Tema: extrair cores de `assets/TrendAI_Partners_2026.pptx` (`ppt/theme/theme1.xml`) para `src/theme.css`. Os valores atuais são provisórios.
- [ ] Logo: `assets/trendai-logo.svg` no cabeçalho (hoje há um marcador).
- [ ] Referências das regras do agente e dos filtros do TippingPoint (`agentRuleRef`, `tippingPointRef` em `src/sim/cves.ts`), a validar em docs.trendmicro.com.
- [ ] Dados técnicos dos ataques citados no briefing (ex.: "Nemesis", "PHP2shell") ainda não foram incluídos; confirmar a referência (CVE) antes de adicionar.
- [ ] Criar e remover enlaces pela interface (hoje a topologia muda apenas por presets e por inclusão de dispositivos sem conexão).
- [ ] Arrastar dispositivos da paleta para o canvas.
- [ ] Simulação de failover do par de firewalls (ativo/passivo).
- [ ] Cenários definitivos e regras de propagação, conforme o restante dos requisitos.
