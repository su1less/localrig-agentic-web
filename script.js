// LocalRig interactive browser page controller.
// Exposes App.page so the page's own UI controls and site-actions.js share one source of truth.
import { ENGINES, GPUS, KV_QUANTS, MODELS, QUANTS } from "./catalog.js";
import {
  calculateVramFit,
  compareLocalVsCloudCost,
  generateLaunchCommand,
  recommendModelsForHardware,
} from "./calculator.js";

export class App {
  static FACTS = {
    pricing: "pricing-note",
    methodology: "benchmark-note",
    scopeAndPartners: "privacy-note",
  };

  static page = null;

  constructor() {
    this.version = 0;
    this.state = {
      gpuId: "2x-rtx-3090-48g",
      systemRamGb: 256,
      modelId: "qwen3-32b",
      quantId: "Q4_K_M",
      kvQuantId: "q8_0",
      contextLength: 32768,
      engine: "vllm",
      monthlyCloudUsd: 120,
      hoursPerDay: 4,
      kwhPriceUsd: 0.12,
    };
    this.lockedPlan = null;

    this.gpuEl = document.querySelector("#gpu-select");
    this.ramEl = document.querySelector("#ram-input");
    this.modelEl = document.querySelector("#model-select");
    this.quantEl = document.querySelector("#quant-select");
    this.kvEl = document.querySelector("#kv-select");
    this.ctxEl = document.querySelector("#ctx-select");
    this.engineEl = document.querySelector("#engine-select");
    this.cloudEl = document.querySelector("#cloud-spend");
    this.hoursEl = document.querySelector("#hours-day");
    this.kwhEl = document.querySelector("#kwh-price");
    this.lockForm = document.querySelector("#lock-plan-form");
    this.planLabelEl = document.querySelector("#plan-label");
    this.lockErrorEl = document.querySelector("#lock-error");
    this.copyCmdBtn = document.querySelector("#copy-cmd-btn");
  }

  static gpuIds() {
    return GPUS.map((g) => g.id);
  }

  static modelIds() {
    return MODELS.map((m) => m.id);
  }

  static quantIds() {
    return QUANTS.map((q) => q.id);
  }

  static kvQuantIds() {
    return KV_QUANTS.map((k) => k.id);
  }

  static engineIds() {
    return [...ENGINES];
  }

  static factsIn(doc) {
    const out = {};
    for (const [key, id] of Object.entries(App.FACTS)) {
      const el = doc.querySelector(`#${id}`);
      out[key] = el ? el.textContent.replace(/\s+/g, " ").trim() : "";
    }
    return out;
  }

  init() {
    this.populateSelects();
    this.syncInputsFromState();
    this.bindEvents();
    this.render();
  }

  populateSelects() {
    if (this.gpuEl) {
      this.gpuEl.innerHTML = "";
      for (const g of GPUS) this.gpuEl.append(new Option(`${g.name} (${g.tier})`, g.id));
    }
    if (this.modelEl) {
      this.modelEl.innerHTML = "";
      for (const m of MODELS) this.modelEl.append(new Option(`${m.name} [${m.arch}]`, m.id));
    }
    if (this.quantEl) {
      this.quantEl.innerHTML = "";
      for (const q of QUANTS) this.quantEl.append(new Option(q.label, q.id));
    }
    if (this.kvEl) {
      this.kvEl.innerHTML = "";
      for (const k of KV_QUANTS) this.kvEl.append(new Option(k.label, k.id));
    }
    if (this.engineEl) {
      this.engineEl.innerHTML = "";
      for (const e of ENGINES) this.engineEl.append(new Option(e, e));
    }
  }

  syncInputsFromState() {
    if (this.gpuEl) this.gpuEl.value = this.state.gpuId;
    if (this.ramEl) this.ramEl.value = String(this.state.systemRamGb);
    if (this.modelEl) this.modelEl.value = this.state.modelId;
    if (this.quantEl) this.quantEl.value = this.state.quantId;
    if (this.kvEl) this.kvEl.value = this.state.kvQuantId;
    if (this.ctxEl) this.ctxEl.value = String(this.state.contextLength);
    if (this.engineEl) this.engineEl.value = this.state.engine;
    if (this.cloudEl) this.cloudEl.value = String(this.state.monthlyCloudUsd);
    if (this.hoursEl) this.hoursEl.value = String(this.state.hoursPerDay);
    if (this.kwhEl) this.kwhEl.value = String(this.state.kwhPriceUsd);
  }

  bindEvents() {
    const onInput = () => {
      this.applyConfig({
        gpuId: this.gpuEl?.value || this.state.gpuId,
        systemRamGb: Number(this.ramEl?.value || this.state.systemRamGb),
        modelId: this.modelEl?.value || this.state.modelId,
        quantId: this.quantEl?.value || this.state.quantId,
        kvQuantId: this.kvEl?.value || this.state.kvQuantId,
        contextLength: Number(this.ctxEl?.value || this.state.contextLength),
        engine: this.engineEl?.value || this.state.engine,
        monthlyCloudUsd: Number(this.cloudEl?.value ?? this.state.monthlyCloudUsd),
        hoursPerDay: Number(this.hoursEl?.value || this.state.hoursPerDay),
        kwhPriceUsd: Number(this.kwhEl?.value ?? this.state.kwhPriceUsd),
      });
    };
    for (const el of [this.gpuEl, this.ramEl, this.modelEl, this.quantEl, this.kvEl, this.ctxEl, this.engineEl, this.cloudEl, this.hoursEl, this.kwhEl]) {
      el?.addEventListener("change", onInput);
    }
    this.lockForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const label = (this.planLabelEl?.value || "").trim();
      const res = this.lockDeploymentPlan(label, this.version);
      if (!res.ok && this.lockErrorEl) {
        this.lockErrorEl.textContent = res.reason;
      } else if (res.ok && this.planLabelEl) {
        this.planLabelEl.value = "";
      }
    });
    this.copyCmdBtn?.addEventListener("click", () => {
      const cmd = document.querySelector("#launch-command")?.textContent || "";
      if (cmd && globalThis.navigator?.clipboard?.writeText) {
        globalThis.navigator.clipboard.writeText(cmd).catch(() => {});
      }
    });
  }

  computeSnapshot() {
    const fit = calculateVramFit(this.state);
    const cmd = generateLaunchCommand(this.state);
    const cost = compareLocalVsCloudCost(this.state);
    const recs = recommendModelsForHardware({
      gpuId: this.state.gpuId,
      systemRamGb: this.state.systemRamGb,
      contextLength: this.state.contextLength,
      quantId: this.state.quantId,
      kvQuantId: this.state.kvQuantId,
    });
    return { fit, cmd, cost, recs };
  }

  getState() {
    const { fit, cmd, cost, recs } = this.computeSnapshot();
    return {
      version: this.version,
      config: { ...this.state },
      fit: fit.ok ? fit : null,
      launch: cmd.ok ? cmd : null,
      payback: cost.ok ? cost : null,
      topFittingModels: recs.ok ? recs.recommendations : [],
      lockedPlan: this.lockedPlan ? { ...this.lockedPlan } : null,
      availableGpus: GPUS.map((g) => ({ id: g.id, name: g.name, vramGb: g.vramGb, priceUsd: g.priceUsd })),
      availableModels: MODELS.map((m) => ({ id: m.id, name: m.name, paramsB: m.paramsB, arch: m.arch, role: m.role })),
      pageFacts: App.factsIn(document),
    };
  }

  applyConfig(patch) {
    const candidate = { ...this.state, ...patch };
    const fit = calculateVramFit(candidate);
    if (!fit.ok) return fit;
    const cmd = generateLaunchCommand(candidate);
    if (!cmd.ok) return cmd;
    const cost = compareLocalVsCloudCost(candidate);
    if (!cost.ok) return cost;

    this.state = candidate;
    this.version += 1;
    this.syncInputsFromState();
    this.clearLockError();
    this.render();
    return { ok: true, ...this.getState() };
  }

  checkLockPlan(planLabel, expectedVersion) {
    const label = typeof planLabel === "string" ? planLabel.trim() : "";
    if (!label) {
      return { ok: false, reason: "Please enter a deployment plan label before locking.", field: "planLabel" };
    }
    if (label.length > 80) {
      return { ok: false, reason: "Plan label must be 80 characters or fewer.", field: "planLabel" };
    }
    if (expectedVersion !== undefined && expectedVersion !== null && Number(expectedVersion) !== this.version) {
      return {
        ok: false,
        reason: `Rig configuration changed (expected version ${expectedVersion}, current ${this.version}). Read state and confirm the latest rig settings.`,
        field: "expectedVersion",
      };
    }
    const { fit, cmd, cost } = this.computeSnapshot();
    if (!fit.ok) return fit;
    if (fit.fitStatus === "OUT_OF_MEMORY") {
      return { ok: false, reason: `${fit.model.name} (${fit.breakdownGb.totalVramGb} GB) exceeds ${fit.gpu.name} VRAM + RAM capacity. Pick a smaller model, quant, or context.`, field: "modelId" };
    }
    return {
      ok: true,
      label,
      version: this.version,
      gpuName: fit.gpu.name,
      modelName: fit.model.name,
      quantId: fit.quant.id,
      contextLength: fit.contextLength,
      totalVramGb: fit.breakdownGb.totalVramGb,
      fitLabel: fit.fitLabel,
      command: cmd.command,
      monthlySavingsUsd: cost.monthlySavingsUsd,
    };
  }

  lockDeploymentPlan(planLabel, expectedVersion) {
    const check = this.checkLockPlan(planLabel, expectedVersion);
    if (!check.ok) return check;
    this.clearLockError();
    this.version += 1;
    this.lockedPlan = {
      id: `PLAN-${String(this.version).padStart(3, "0")}`,
      label: check.label,
      gpuName: check.gpuName,
      modelName: check.modelName,
      quantId: check.quantId,
      contextLength: check.contextLength,
      totalVramGb: check.totalVramGb,
      command: check.command,
      monthlySavingsUsd: check.monthlySavingsUsd,
    };
    this.render();
    return { ok: true, lockedPlan: { ...this.lockedPlan }, version: this.version };
  }

  clearLockError() {
    if (this.lockErrorEl) this.lockErrorEl.textContent = "";
  }

  render() {
    const { fit, cmd, cost, recs } = this.computeSnapshot();
    if (!fit.ok) return;

    const badge = document.querySelector("#fit-badge");
    if (badge) {
      badge.textContent = fit.fitLabel;
      badge.className = "badge " + (fit.fitStatus === "FITS_ALL_GPU" ? "ok" : (fit.fitStatus === "FITS_TIGHT" || fit.fitStatus === "CPU_OFFLOAD_NEEDED" ? "warn" : "bad"));
    }

    const totalEl = document.querySelector("#kpi-total");
    const headroomEl = document.querySelector("#kpi-headroom");
    const speedEl = document.querySelector("#kpi-speed");
    const saveEl = document.querySelector("#kpi-save");
    const elecEl = document.querySelector("#kpi-elec");
    const paybackEl = document.querySelector("#kpi-payback");

    if (totalEl) totalEl.textContent = `${fit.breakdownGb.totalVramGb} GB`;
    if (headroomEl) {
      const hr = fit.breakdownGb.vramHeadroomGb;
      headroomEl.textContent = hr >= 0 ? `${hr} GB free on ${fit.gpu.vramGb} GB GPU` : `${Math.abs(hr)} GB over GPU VRAM`;
    }
    if (speedEl) speedEl.textContent = fit.estDecodeTokPerSec > 0 ? `~${fit.estDecodeTokPerSec} tok/s` : "N/A (OOM)";
    if (cost.ok) {
      if (saveEl) saveEl.textContent = `$${cost.monthlySavingsUsd}/mo`;
      if (elecEl) elecEl.textContent = `Elec ~$${cost.monthlyElectricityUsd}/mo`;
      if (paybackEl) paybackEl.textContent = cost.breakEvenMonths ? `${cost.breakEvenMonths} mo` : "No payback";
    }

    const denom = Math.max(fit.gpu.vramGb, fit.breakdownGb.totalVramGb, 1);
    const wPct = Math.min(100, (fit.breakdownGb.weightsGb / denom) * 100);
    const kvPct = Math.min(100 - wPct, (fit.breakdownGb.kvCacheGb / denom) * 100);
    const ohPct = Math.min(100 - wPct - kvPct, (fit.breakdownGb.runtimeOverheadGb / denom) * 100);
    const segW = document.querySelector("#seg-weights");
    const segKv = document.querySelector("#seg-kv");
    const segOh = document.querySelector("#seg-overhead");
    if (segW) segW.style.width = `${wPct.toFixed(1)}%`;
    if (segKv) segKv.style.width = `${kvPct.toFixed(1)}%`;
    if (segOh) segOh.style.width = `${ohPct.toFixed(1)}%`;

    const legend = document.querySelector("#vram-legend");
    if (legend) {
      legend.innerHTML = `
        <span><i class="dot" style="background:#3b82f6"></i>Weights: ${fit.breakdownGb.weightsGb} GB</span>
        <span><i class="dot" style="background:#38bdf8"></i>KV Cache: ${fit.breakdownGb.kvCacheGb} GB</span>
        <span><i class="dot" style="background:#818cf8"></i>Runtime Overhead: ${fit.breakdownGb.runtimeOverheadGb} GB</span>
      `;
    }

    const cmdBox = document.querySelector("#launch-command");
    const cmdNote = document.querySelector("#cmd-note");
    if (cmdBox && cmd.ok) cmdBox.textContent = cmd.command;
    if (cmdNote && cmd.ok) cmdNote.textContent = cmd.notes.join(" ");

    const tbody = document.querySelector("#rec-tbody");
    if (tbody && recs.ok) {
      tbody.innerHTML = "";
      for (const r of recs.recommendations) {
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${r.modelName}</td><td>${r.arch}</td><td>${r.role}</td><td>${r.totalVramGb} GB</td><td>${r.headroomGb} GB</td><td>~${r.estDecodeTokPerSec} tok/s</td><td>${r.fitStatus}</td>`;
        tbody.append(tr);
      }
    }

    const lockedBox = document.querySelector("#locked-plan-box");
    const lockedSum = document.querySelector("#locked-plan-summary");
    if (lockedBox && lockedSum) {
      if (this.lockedPlan) {
        lockedBox.hidden = false;
        lockedSum.textContent = `${this.lockedPlan.id} · "${this.lockedPlan.label}": ${this.lockedPlan.modelName} (${this.lockedPlan.quantId}, ${this.lockedPlan.contextLength} ctx) on ${this.lockedPlan.gpuName} (${this.lockedPlan.totalVramGb} GB VRAM, est. $${this.lockedPlan.monthlySavingsUsd}/mo net savings vs cloud).`;
      } else {
        lockedBox.hidden = true;
      }
    }
  }
}

App.page = new App();
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => App.page.init());
} else {
  App.page.init();
}
