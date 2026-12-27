// Deterministic VRAM, KV-cache, throughput, launch-command, and cost-breakeven
// calculators for LocalRig. Zero DOM dependencies.
import { ENGINES, GPUS, KV_QUANTS, MODELS, QUANTS, findGpu, findKvQuant, findModel, findQuant } from "./catalog.js";

const GIB = 1024 ** 3;
const GB_TO_GIB = (1000 ** 3) / GIB;

function round2(n) {
  return Math.round(n * 100) / 100;
}

export function calculateVramFit({
  gpuId,
  modelId,
  quantId = "Q4_K_M",
  contextLength = 32768,
  kvQuantId = "q8_0",
  systemRamGb = 64,
}) {
  const gpu = findGpu(gpuId);
  if (!gpu) return { ok: false, reason: `Unknown gpuId '${gpuId}'.`, field: "gpuId" };
  const model = findModel(modelId);
  if (!model) return { ok: false, reason: `Unknown modelId '${modelId}'.`, field: "modelId" };
  const quant = findQuant(quantId);
  if (!quant) return { ok: false, reason: `Unknown quantId '${quantId}'.`, field: "quantId" };
  const kvQuant = findKvQuant(kvQuantId);
  if (!kvQuant) return { ok: false, reason: `Unknown kvQuantId '${kvQuantId}'.`, field: "kvQuantId" };

  const ctx = Number(contextLength);
  if (!Number.isFinite(ctx) || ctx < 512 || ctx > model.maxCtx) {
    return {
      ok: false,
      reason: `contextLength must be between 512 and ${model.maxCtx} for ${model.name}.`,
      field: "contextLength",
    };
  }
  const ram = Number(systemRamGb);
  if (!Number.isFinite(ram) || ram < 8 || ram > 2048) {
    return { ok: false, reason: "systemRamGb must be between 8 and 2048.", field: "systemRamGb" };
  }

  const weightsGb = model.paramsB * quant.bytesPerParam * GB_TO_GIB + (model.visionOverheadGb || 0);
  // MLA stores compressed latent K+V vector once per layer; GQA stores K and V separately.
  const kvFactor = model.arch === "MLA" ? 1 : 2;
  const kvBytesPerToken = kvFactor * model.layers * model.kvHeads * model.headDim * kvQuant.bytesPerElement;
  const kvCacheGb = (kvBytesPerToken * ctx) / GIB;
  const runtimeOverheadGb = 0.8 + 0.04 * weightsGb;
  const totalVramGb = weightsGb + kvCacheGb + runtimeOverheadGb;

  const activeWeightFraction = model.activeB / model.paramsB;
  const activeWeightsGb = weightsGb * activeWeightFraction;
  const headroomGb = gpu.vramGb - totalVramGb;

  let fitStatus = "OUT_OF_MEMORY";
  let fitLabel = "Out of memory";
  let estDecodeTokPerSec = 0;

  if (totalVramGb <= gpu.vramGb * 0.94) {
    fitStatus = "FITS_ALL_GPU";
    fitLabel = "Fits cleanly in GPU VRAM";
    estDecodeTokPerSec = Math.max(4, Math.round((gpu.bandwidthGbS * 0.72) / Math.max(0.8, activeWeightsGb)));
  } else if (totalVramGb <= gpu.vramGb) {
    fitStatus = "FITS_TIGHT";
    fitLabel = "Fits tightly in VRAM (reduce context if OOM)";
    estDecodeTokPerSec = Math.max(3, Math.round((gpu.bandwidthGbS * 0.65) / Math.max(0.8, activeWeightsGb)));
  } else if (totalVramGb <= gpu.vramGb + ram * 0.68) {
    fitStatus = "CPU_OFFLOAD_NEEDED";
    fitLabel = "Partial CPU/RAM offload required";
    const gpuShare = Math.max(0.1, gpu.vramGb / totalVramGb);
    estDecodeTokPerSec = Math.max(2, Math.round(((gpu.bandwidthGbS * 0.72) / Math.max(1, activeWeightsGb)) * gpuShare * 0.28));
  }

  return {
    ok: true,
    gpu: { id: gpu.id, name: gpu.name, vramGb: gpu.vramGb, gpus: gpu.gpus, bandwidthGbS: gpu.bandwidthGbS },
    model: { id: model.id, name: model.name, paramsB: model.paramsB, activeB: model.activeB, arch: model.arch, maxCtx: model.maxCtx },
    quant: { id: quant.id, label: quant.label },
    kvQuant: { id: kvQuant.id, label: kvQuant.label },
    contextLength: ctx,
    systemRamGb: ram,
    breakdownGb: {
      weightsGb: round2(weightsGb),
      kvCacheGb: round2(kvCacheGb),
      runtimeOverheadGb: round2(runtimeOverheadGb),
      totalVramGb: round2(totalVramGb),
      vramHeadroomGb: round2(headroomGb),
    },
    fitStatus,
    fitLabel,
    estDecodeTokPerSec,
  };
}

export function recommendModelsForHardware({
  gpuId,
  systemRamGb = 64,
  contextLength = 32768,
  quantId = "Q4_K_M",
  kvQuantId = "q8_0",
  role = "all",
  includeOffload = false,
}) {
  const gpu = findGpu(gpuId);
  if (!gpu) return { ok: false, reason: `Unknown gpuId '${gpuId}'.`, field: "gpuId" };

  const candidates = [];
  for (const model of MODELS) {
    if (role !== "all" && model.role !== role) continue;
    const ctx = Math.min(contextLength, model.maxCtx);
    const fit = calculateVramFit({ gpuId, modelId: model.id, quantId, contextLength: ctx, kvQuantId, systemRamGb });
    if (!fit.ok) continue;
    const usable = fit.fitStatus === "FITS_ALL_GPU" || fit.fitStatus === "FITS_TIGHT" || (includeOffload && fit.fitStatus === "CPU_OFFLOAD_NEEDED");
    if (!usable) continue;
    candidates.push({
      modelId: model.id,
      modelName: model.name,
      arch: model.arch,
      role: model.role,
      paramsB: model.paramsB,
      activeB: model.activeB,
      contextLength: ctx,
      totalVramGb: fit.breakdownGb.totalVramGb,
      headroomGb: fit.breakdownGb.vramHeadroomGb,
      fitStatus: fit.fitStatus,
      estDecodeTokPerSec: fit.estDecodeTokPerSec,
    });
  }

  candidates.sort((a, b) => {
    const aGpu = a.fitStatus.startsWith("FITS") ? 1 : 0;
    const bGpu = b.fitStatus.startsWith("FITS") ? 1 : 0;
    if (aGpu !== bGpu) return bGpu - aGpu;
    return b.paramsB - a.paramsB || b.estDecodeTokPerSec - a.estDecodeTokPerSec;
  });

  return {
    ok: true,
    gpu: gpu.name,
    vramGb: gpu.vramGb,
    quantId,
    kvQuantId,
    contextLength,
    recommendations: candidates.slice(0, 8),
  };
}

export function generateLaunchCommand({
  engine = "llama.cpp",
  gpuId,
  modelId,
  quantId = "Q4_K_M",
  contextLength = 32768,
  kvQuantId = "q8_0",
}) {
  if (!ENGINES.includes(engine)) {
    return { ok: false, reason: `engine must be one of: ${ENGINES.join(", ")}.`, field: "engine" };
  }
  const fit = calculateVramFit({ gpuId, modelId, quantId, contextLength, kvQuantId });
  if (!fit.ok) return fit;

  const gpu = findGpu(gpuId);
  const model = findModel(modelId);
  const tp = gpu.gpus > 1 ? gpu.gpus : 1;
  const gpuLayersFlag = fit.fitStatus === "CPU_OFFLOAD_NEEDED"
    ? Math.max(8, Math.floor(model.layers * (gpu.vramGb / Math.max(1, fit.breakdownGb.totalVramGb))))
    : 999;

  let command = "";
  let notes = [];

  if (engine === "llama.cpp") {
    const split = tp > 1 ? ` --split-mode layer --tensor-split ${Array(tp).fill(1).join(",")}` : "";
    const kv = kvQuantId === "fp16" ? "" : ` --flash-attn on --cache-type-k ${kvQuantId} --cache-type-v ${kvQuantId}`;
    command = `llama-server -hf ${model.hfRepo}:${quantId} --alias ${model.id} --ctx-size ${fit.contextLength} --n-gpu-layers ${gpuLayersFlag}${split}${kv} --port 8080`;
    notes.push("Zero-dependency local OpenAI-compatible server.");
  } else if (engine === "vllm") {
    const tpFlag = tp > 1 ? ` --tensor-parallel-size ${tp}` : "";
    const quantFlag = quantId === "FP8" ? " --quantization fp8" : "";
    const kvFlag = kvQuantId === "fp16" ? "" : " --kv-cache-dtype fp8";
    command = `vllm serve ${model.hfRepo} --served-model-name ${model.id} --max-model-len ${fit.contextLength} --gpu-memory-utilization 0.90${tpFlag}${quantFlag}${kvFlag} --port 8000`;
    notes.push("High-throughput continuous batching for multi-request workloads.");
  } else if (engine === "sglang") {
    const tpFlag = tp > 1 ? ` --tp ${tp}` : "";
    const quantFlag = quantId === "FP8" ? " --quantization fp8" : "";
    command = `python3 -m sglang.launch_server --model-path ${model.hfRepo} --served-model-name ${model.id} --context-length ${fit.contextLength} --mem-fraction-static 0.88${tpFlag}${quantFlag} --port 30000`;
    notes.push("RadixAttention prefix caching speeds up repeated agent system prompts.");
  } else {
    command = `OLLAMA_FLASH_ATTENTION=1 OLLAMA_KV_CACHE_TYPE=${kvQuantId} ollama run ${model.ollamaTag}`;
    notes.push("Fastest setup for single-user desktop runs.");
  }

  return {
    ok: true,
    engine,
    gpu: gpu.name,
    model: model.name,
    fitStatus: fit.fitStatus,
    totalVramGb: fit.breakdownGb.totalVramGb,
    command,
    notes,
  };
}

export function compareLocalVsCloudCost({
  monthlyCloudUsd = 100,
  gpuId = "rtx-3090-24g",
  hoursPerDay = 4,
  kwhPriceUsd = 0.12,
  hardwareCostUsd = null,
}) {
  const gpu = findGpu(gpuId);
  if (!gpu) return { ok: false, reason: `Unknown gpuId '${gpuId}'.`, field: "gpuId" };
  const cloud = Number(monthlyCloudUsd);
  const hours = Number(hoursPerDay);
  const kwh = Number(kwhPriceUsd);
  if (!Number.isFinite(cloud) || cloud < 0 || cloud > 50000) {
    return { ok: false, reason: "monthlyCloudUsd must be between 0 and 50000.", field: "monthlyCloudUsd" };
  }
  if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
    return { ok: false, reason: "hoursPerDay must be between 0.1 and 24.", field: "hoursPerDay" };
  }
  if (!Number.isFinite(kwh) || kwh < 0 || kwh > 2) {
    return { ok: false, reason: "kwhPriceUsd must be between 0 and 2.", field: "kwhPriceUsd" };
  }

  const capex = hardwareCostUsd !== null && hardwareCostUsd !== undefined ? Number(hardwareCostUsd) : gpu.priceUsd;
  if (!Number.isFinite(capex) || capex < 0) {
    return { ok: false, reason: "hardwareCostUsd must be a non-negative number.", field: "hardwareCostUsd" };
  }

  // Average inference draw ~68% of GPU TDP + 75W host overhead
  const avgKw = (gpu.tdpWatts * 0.68 + 75) / 1000;
  const monthlyElecUsd = round2(avgKw * hours * 30 * kwh);
  const monthlySavingsUsd = round2(cloud - monthlyElecUsd);
  const breakEvenMonths = monthlySavingsUsd > 0 ? round2(capex / monthlySavingsUsd) : null;
  const annualNetSavingsUsd = round2(monthlySavingsUsd * 12);

  return {
    ok: true,
    gpu: gpu.name,
    hardwareCostUsd: capex,
    monthlyCloudUsd: cloud,
    monthlyElectricityUsd: monthlyElecUsd,
    monthlySavingsUsd,
    breakEvenMonths,
    annualNetSavingsUsd,
  };
}

export function listCatalogSummary() {
  return {
    gpus: GPUS,
    models: MODELS,
    quants: QUANTS,
    kvQuants: KV_QUANTS,
    engines: ENGINES,
  };
}
