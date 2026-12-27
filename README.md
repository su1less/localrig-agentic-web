# LocalRig — Open Agentic Web Hardware & VRAM Sizing Planner

**Live Site:** [https://su1less.github.io/localrig-agentic-web/](https://su1less.github.io/localrig-agentic-web/)
**Manifest:** `https://su1less.github.io/localrig-agentic-web/agent-manifest.json`
**Network Endpoint:** `https://su1less.github.io/localrig-agentic-web/localrig`
**License:** MIT

LocalRig is an open agentic website built on the [Cognizant Open Agentic Web MVP Spec](https://github.com/cognizant-ai-labs/agentic-web). It helps developers size GPU / unified-memory VRAM and KV cache for open-weight LLMs (including quantized weights `Q4_K_M`, `Q8_0`, `FP16`, KV cache quantization `f16` / `q8_0`, and GQA-aware KV calculations), generate ready-to-run `llama.cpp`, `vLLM`, `SGLang`, and `Ollama` launch commands, estimate cloud API break-even payback, lock deployment snapshots, and verify external agentic sites through a live linked partner network.

---

## Multi-Agent Network Architecture (§6)

LocalRig publishes a two-agent Neuro SAN network in `localrig.hocon` / `localrig.network.json`:

1. **`localrig_architect` (`front_man`)**
   - Handles visitor chat, CRUSE UI rendering (`render_cruse`), planner state updates, and irreversible deployment snapshot locks.
   - Delegates deterministic sizing and model selection to `hardware_sizing_specialist`.
   - Tools: `hardware_sizing_specialist`, `website_get_rig_state`, `website_apply_rig_config`, `website_lock_deployment_plan`, and partner network `https://montbaga.github.io/agent-customs/agent_customs` (*Agent Customs*).
2. **`hardware_sizing_specialist`**
   - Dedicated read-only specialist computing deterministic VRAM budgets, KV cache footprints, decode speed estimates, serving commands, and open-weight model recommendations.
   - Tools: `website_get_rig_state`, `website_evaluate_vram_fit`, `website_recommend_models`.

### Registered Website Actions

| Action | Effect | Purpose | Shared via Bridge? |
| --- | --- | --- | --- |
| `get_rig_state` | `read` | Read GPU/RAM/model catalogs, current planner state, `version`, launch command, and locked plan | Public read (`*`) |
| `evaluate_vram_fit` | `read` | Compute VRAM breakdown, KV cache size, decode tok/s estimate, launch command, and cloud payback | Public read (`*`) |
| `recommend_models` | `read` | Rank fitting open-weight models by target GPU, RAM, context, quant, and workload role | Public read (`*`) |
| `apply_rig_config` | `write` | Update the interactive hardware planner controls on the page (`ok: false` on invalid args) | Local-only |
| `lock_deployment_plan` | `irreversible` | Persist an immutable build snapshot using optimistic locking (`expectedVersion` + human confirm dialog) | Local-only |

### Security & Grounding Guarantees

- **Zero Demo Mode / Zero Secret Leakage:** All calculations use deterministic catalog math (`calculator.js`, `catalog.js`). Visitor BYOK keys stay strictly in the visitor's browser and go only to the configured LLM router (`https://api.otari.ai/api/v1`).
- **Closed Peer Policy:** `peer_policy.mode` is `"closed"`, allowing only explicit consent-gated partner calls to `https://montbaga.github.io`.
- **Site-Owned Confirmation Dialog (`site.js`):** `lock_deployment_plan` invokes a dedicated modal showing the exact configuration summary, VRAM fit, and monthly payback, defaults initial focus to the heading (`autofocus`, `tabIndex=-1`), rejects batched forms bundling irreversible calls, and pre-validates stale versions before opening a dialog.

---

## Local Verification & Conformance

Prerequisites: **Node.js >= 22**, **Google Chrome** (for headless conformance runner).

```bash
# 1. Validate HOCON, network, manifest, and generated discovery files
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs localrig.hocon --manifest agent-manifest.json --check

# 2. Run integrated Node tests (network, dialog safety, bridge policies, VRAM math)
node --test "tests/*.test.mjs"

# 3. Serve locally with public CORS headers and run official partner & site conformance checks
node <agentic-web>/skills/agentify-website/scripts/serve_site.mjs . --port 8765
node <agentic-web>/skills/agentify-website/scripts/check_partner.mjs http://127.0.0.1:8765/localrig
node <agentic-web>/conformance/check_site.mjs http://127.0.0.1:8765/ --local-site --scripted-only
```

Latest verified results (2-agent build):
- `build_network.mjs --check`: `0 errors, 0 warnings`
- `node --test "tests/*.test.mjs"`: `23 / 23 PASS` (`10,846 / 16,000` model-call char budget)
- `check_partner.mjs`: `OK: http://127.0.0.1:8765/localrig can be called from other sites.`
- `conformance/check_site.mjs`: `Result: PASS` (`0 FAILs` across `S1, M1-M5, L1, N1-N12, F1, R1, P1, P3-P6`; see [`CONFORMANCE_REPORT.txt`](./CONFORMANCE_REPORT.txt) for live HTTPS results)

---

## Limitations & Hosting Notes

- **Static Hosting + CORS:** Designed for static hosting (GitHub Pages) where `agent-manifest.json`, `localrig.network.json`, `links.json`, `.well-known/*`, and `bridge/*` are served with `Access-Control-Allow-Origin: *`.
- **BYOK Model Execution:** Visitor chat and partner calls run in the browser using the visitor's own LLM router key.
- **No Unchecked Hardware Claims:** Specs and speed estimates are deterministic formula estimates from `catalog.js`; LocalRig never purchases GPUs, provisions cloud instances, or inspects local PC files.

## AI Assistance Disclosure

Portions of the scaffolding, deterministic test harness, and agentification boilerplate were created with coding-agent assistance and verified locally against Cognizant's official `build_network.mjs`, `check_partner.mjs`, and `conformance/check_site.mjs` conformance suite.
