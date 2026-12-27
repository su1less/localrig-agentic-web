// Public read actions shared with partner agentic websites via LocalRig's action bridge.
// Runs in a hidden frame without the page DOM; fetches index.html only for public policy notes.
import { ENGINES, GPUS, KV_QUANTS, MODELS, QUANTS } from "../catalog.js";
import {
  calculateVramFit,
  compareLocalVsCloudCost,
  generateLaunchCommand,
  recommendModelsForHardware,
} from "../calculator.js";
import { trustedHtml } from "../runtime/trusted-types.js";

class BridgeActions {
  static EVERY_SITE = ["*"];
  static PAGE = new URL("../index.html", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.getRigStateAction());
    actions.register(BridgeActions.evaluateVramFitAction());
    actions.register(BridgeActions.recommendModelsAction());
  }

  static getRigStateAction() {
    return {
      name: "get_rig_state",
      description: "Read available GPU ids, open model ids, quantization options, and LocalRig methodology/policy facts. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  static async readState() {
    const page = await BridgeActions.readPage(BridgeActions.PAGE);
    const readText = (id) => page.querySelector(`#${id}`)?.textContent.replace(/\s+/g, " ").trim() || "";
    return {
      availableGpus: GPUS.map((g) => ({ id: g.id, name: g.name, vramGb: g.vramGb, priceUsd: g.priceUsd })),
      availableModels: MODELS.map((m) => ({ id: m.id, name: m.name, paramsB: m.paramsB, arch: m.arch, role: m.role })),
      quants: QUANTS.map((q) => q.id),
      kvQuants: KV_QUANTS.map((k) => k.id),
      engines: ENGINES,
      pageFacts: {
        pricing: readText("pricing-note"),
        methodology: readText("benchmark-note"),
        scopeAndPartners: readText("privacy-note"),
      },
    };
  }

  static evaluateVramFitAction() {
    return {
      name: "evaluate_vram_fit",
      description: "Compute deterministic VRAM breakdown, KV cache size, decode tok/s estimate, launch command, and cloud payback.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["gpuId", "modelId"],
        properties: {
          gpuId: { type: "string", enum: GPUS.map((g) => g.id), description: "GPU id." },
          modelId: { type: "string", enum: MODELS.map((m) => m.id), description: "Model id." },
          quantId: { type: "string", enum: QUANTS.map((q) => q.id), description: "Weight quant." },
          kvQuantId: { type: "string", enum: KV_QUANTS.map((k) => k.id), description: "KV quant." },
          contextLength: { type: "integer", minimum: 512, maximum: 262144, description: "Context window tokens." },
          systemRamGb: { type: "number", minimum: 8, maximum: 2048, description: "Host RAM GB." },
          engine: { type: "string", enum: ENGINES, description: "Serving engine." },
          monthlyCloudUsd: { type: "number", minimum: 0, maximum: 50000, description: "Monthly cloud spend USD." },
        },
      },
      execute: (args) => {
        const fit = calculateVramFit(args);
        if (!fit.ok) return fit;
        const launch = generateLaunchCommand({
          engine: args.engine || "llama.cpp",
          gpuId: args.gpuId,
          modelId: args.modelId,
          quantId: args.quantId || "Q4_K_M",
          contextLength: args.contextLength || 32768,
          kvQuantId: args.kvQuantId || "q8_0",
        });
        const payback = compareLocalVsCloudCost({ gpuId: args.gpuId, monthlyCloudUsd: args.monthlyCloudUsd ?? 100 });
        return { ok: true, fit, launch, payback };
      },
    };
  }

  static recommendModelsAction() {
    return {
      name: "recommend_models",
      description: "List up to 8 open models that fit a selected GPU at the target context and quantization.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["gpuId"],
        properties: {
          gpuId: { type: "string", enum: GPUS.map((g) => g.id), description: "GPU id." },
          systemRamGb: { type: "number", minimum: 8, maximum: 2048, description: "Host RAM GB." },
          contextLength: { type: "integer", minimum: 512, maximum: 131072, description: "Context length." },
          quantId: { type: "string", enum: QUANTS.map((q) => q.id), description: "Weight quant." },
          role: { type: "string", enum: ["all", "coding", "reasoning", "general", "vision", "edge-agent"], description: "Role filter." },
          includeOffload: { type: "boolean", description: "Include CPU/RAM offload fits." },
        },
      },
      execute: (args) => recommendModelsForHardware(args),
    };
  }

  static async readPage(url) {
    if (typeof DOMParser === "undefined") {
      throw new Error("Reading the site's page needs a browser.");
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The site's page answered ${response.status}.`);
    }
    const page = new DOMParser().parseFromString(trustedHtml(await response.text()), "text/html");
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

export const registerActions = BridgeActions.registerActions;
