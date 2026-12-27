// Registers LocalRig's browser actions with the Open Agentic Web runtime.
import { App } from "./script.js";
import {
  calculateVramFit,
  compareLocalVsCloudCost,
  generateLaunchCommand,
  recommendModelsForHardware,
} from "./calculator.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getRigStateAction());
    actions.register(SiteActions.evaluateVramFitAction());
    actions.register(SiteActions.recommendModelsAction());
    actions.register(SiteActions.applyRigConfigAction());
    actions.register(SiteActions.lockDeploymentPlanAction());
  }

  static getRigStateAction() {
    return {
      name: "get_rig_state",
      description: "Read available GPU ids, open model ids, current rig config, version, VRAM fit, launch command, cloud payback, locked plan, and page methodology/policy facts. Call before answering or locking a plan.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static evaluateVramFitAction() {
    return {
      name: "evaluate_vram_fit",
      description: "Compute deterministic VRAM breakdown, KV cache size, decode tok/s estimate, launch command, and cloud payback without changing the page. Use ids from website_get_rig_state.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["gpuId", "modelId"],
        properties: {
          gpuId: { type: "string", enum: App.gpuIds(), description: "GPU id from website_get_rig_state." },
          modelId: { type: "string", enum: App.modelIds(), description: "Model id from website_get_rig_state." },
          quantId: { type: "string", enum: App.quantIds(), description: "Weight quant (default Q4_K_M)." },
          kvQuantId: { type: "string", enum: App.kvQuantIds(), description: "KV cache quant (default q8_0)." },
          contextLength: { type: "integer", minimum: 512, maximum: 262144, description: "Context window tokens (default 32768)." },
          systemRamGb: { type: "number", minimum: 8, maximum: 2048, description: "Host system RAM in GB (default 64)." },
          engine: { type: "string", enum: App.engineIds(), description: "Serving engine for launch command (default llama.cpp)." },
          monthlyCloudUsd: { type: "number", minimum: 0, maximum: 50000, description: "Monthly cloud spend in USD for payback comparison." },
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
        const payback = compareLocalVsCloudCost({
          gpuId: args.gpuId,
          monthlyCloudUsd: args.monthlyCloudUsd ?? 100,
        });
        return { ok: true, fit, launch, payback };
      },
    };
  }

  static recommendModelsAction() {
    return {
      name: "recommend_models",
      description: "List up to 8 open models that fit a selected GPU at the target context and quantization. Read-only.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["gpuId"],
        properties: {
          gpuId: { type: "string", enum: App.gpuIds(), description: "GPU id from website_get_rig_state." },
          systemRamGb: { type: "number", minimum: 8, maximum: 2048, description: "Host system RAM in GB." },
          contextLength: { type: "integer", minimum: 512, maximum: 131072, description: "Target context length." },
          quantId: { type: "string", enum: App.quantIds(), description: "Weight quant (default Q4_K_M)." },
          role: { type: "string", enum: ["all", "coding", "reasoning", "general", "vision", "edge-agent"], description: "Workload filter." },
          includeOffload: { type: "boolean", description: "Include CPU/RAM offload fits." },
        },
      },
      execute: (args) => recommendModelsForHardware(args),
    };
  }

  static applyRigConfigAction() {
    return {
      name: "apply_rig_config",
      description: "Update the planner controls on the page to display a specific GPU, model, quant, context, engine, or cloud spend. Call only when the visitor asks to configure or update the planner. Returns new version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          gpuId: { type: "string", enum: App.gpuIds(), description: "GPU id." },
          systemRamGb: { type: "number", minimum: 8, maximum: 2048, description: "System RAM GB." },
          modelId: { type: "string", enum: App.modelIds(), description: "Model id." },
          quantId: { type: "string", enum: App.quantIds(), description: "Weight quant." },
          kvQuantId: { type: "string", enum: App.kvQuantIds(), description: "KV cache quant." },
          contextLength: { type: "integer", minimum: 512, maximum: 262144, description: "Context window tokens." },
          engine: { type: "string", enum: App.engineIds(), description: "Inference engine." },
          monthlyCloudUsd: { type: "number", minimum: 0, maximum: 50000, description: "Monthly cloud spend USD." },
        },
      },
      execute: (args) => App.page.applyConfig(args),
    };
  }

  static lockDeploymentPlanAction() {
    return {
      name: "lock_deployment_plan",
      description: "Save and lock the current planner configuration as an irreversible deployment snapshot. Call website_get_rig_state first in the same turn to read expectedVersion. The browser asks the visitor to confirm.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["planLabel", "expectedVersion"],
        properties: {
          planLabel: { type: "string", maxLength: 80, description: "Short name for this locked build plan." },
          expectedVersion: { type: "integer", minimum: 0, description: "Current version from website_get_rig_state or website_apply_rig_config." },
        },
      },
      execute: (args) => App.page.lockDeploymentPlan(args.planLabel, args.expectedVersion),
    };
  }
}

export const registerActions = SiteActions.registerActions;
