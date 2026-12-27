// Deterministic hardware, open-weight model, and quantization catalog for LocalRig.
// Pure ES module with zero DOM dependencies so it runs identically in browser UI,
// bridge action frames, and Node unit tests.

export const GPUS = [
  { id: "rtx-3060-12g", name: "NVIDIA RTX 3060 (12 GB)", vendor: "NVIDIA", gpus: 1, vramGb: 12, bandwidthGbS: 360, priceUsd: 280, tdpWatts: 170, tier: "Entry Desktop" },
  { id: "rtx-4060-ti-16g", name: "NVIDIA RTX 4060 Ti (16 GB)", vendor: "NVIDIA", gpus: 1, vramGb: 16, bandwidthGbS: 288, priceUsd: 450, tdpWatts: 165, tier: "Mainstream Desktop" },
  { id: "rtx-4080-16g", name: "NVIDIA RTX 4080 Super (16 GB)", vendor: "NVIDIA", gpus: 1, vramGb: 16, bandwidthGbS: 736, priceUsd: 999, tdpWatts: 320, tier: "Performance Desktop" },
  { id: "rtx-3090-24g", name: "NVIDIA RTX 3090 (24 GB)", vendor: "NVIDIA", gpus: 1, vramGb: 24, bandwidthGbS: 936, priceUsd: 750, tdpWatts: 350, tier: "Prosumer 24GB" },
  { id: "rtx-4090-24g", name: "NVIDIA RTX 4090 (24 GB)", vendor: "NVIDIA", gpus: 1, vramGb: 24, bandwidthGbS: 1008, priceUsd: 1650, tdpWatts: 450, tier: "Flagship 24GB" },
  { id: "rx-7900-xtx-24g", name: "AMD Radeon RX 7900 XTX (24 GB)", vendor: "AMD", gpus: 1, vramGb: 24, bandwidthGbS: 960, priceUsd: 920, tdpWatts: 355, tier: "Prosumer 24GB" },
  { id: "rtx-5090-32g", name: "NVIDIA RTX 5090 (32 GB)", vendor: "NVIDIA", gpus: 1, vramGb: 32, bandwidthGbS: 1792, priceUsd: 1999, tdpWatts: 575, tier: "Flagship 32GB" },
  { id: "2x-rtx-3090-48g", name: "Dual NVIDIA RTX 3090 (2x24 GB = 48 GB)", vendor: "NVIDIA", gpus: 2, vramGb: 48, bandwidthGbS: 1580, priceUsd: 1500, tdpWatts: 700, tier: "Workstation 48GB" },
  { id: "2x-rtx-4090-48g", name: "Dual NVIDIA RTX 4090 (2x24 GB = 48 GB)", vendor: "NVIDIA", gpus: 2, vramGb: 48, bandwidthGbS: 1720, priceUsd: 3300, tdpWatts: 900, tier: "Workstation 48GB" },
  { id: "rtx-a6000-48g", name: "NVIDIA RTX A6000 (48 GB)", vendor: "NVIDIA", gpus: 1, vramGb: 48, bandwidthGbS: 768, priceUsd: 4200, tdpWatts: 300, tier: "Workstation 48GB" },
  { id: "l40s-48g", name: "NVIDIA L40S (48 GB)", vendor: "NVIDIA", gpus: 1, vramGb: 48, bandwidthGbS: 864, priceUsd: 7800, tdpWatts: 350, tier: "Server 48GB" },
  { id: "a100-80g", name: "NVIDIA A100 SXM (80 GB)", vendor: "NVIDIA", gpus: 1, vramGb: 80, bandwidthGbS: 2039, priceUsd: 14000, tdpWatts: 400, tier: "Datacenter 80GB" },
  { id: "h100-80g", name: "NVIDIA H100 SXM (80 GB)", vendor: "NVIDIA", gpus: 1, vramGb: 80, bandwidthGbS: 3350, priceUsd: 28000, tdpWatts: 700, tier: "Datacenter 80GB" },
  { id: "m4-16g", name: "Apple M4 (16 GB Unified)", vendor: "Apple", gpus: 1, vramGb: 12, bandwidthGbS: 120, priceUsd: 1299, tdpWatts: 35, tier: "Edge Laptop" },
  { id: "m4-pro-48g", name: "Apple M4 Pro (48 GB Unified)", vendor: "Apple", gpus: 1, vramGb: 38, bandwidthGbS: 273, priceUsd: 2499, tdpWatts: 65, tier: "Unified Pro" },
  { id: "m4-max-128g", name: "Apple M4 Max (128 GB Unified)", vendor: "Apple", gpus: 1, vramGb: 108, bandwidthGbS: 546, priceUsd: 4899, tdpWatts: 110, tier: "Unified Max" },
  { id: "mac-ultra-192g", name: "Apple Mac Studio Ultra (192 GB Unified)", vendor: "Apple", gpus: 1, vramGb: 164, bandwidthGbS: 800, priceUsd: 5599, tdpWatts: 140, tier: "Unified Ultra" },
];

export const MODELS = [
  { id: "spark-x2.6-1.7b", name: "Spark-X2.6 1.7B", hfRepo: "XHToken/Spark-X2.6-1.7B-GGUF", ollamaTag: "spark-x2.6:1.7b", paramsB: 1.7, activeB: 1.7, layers: 28, kvHeads: 2, headDim: 128, maxCtx: 262144, arch: "GQA", role: "edge-agent", visionOverheadGb: 0 },
  { id: "qwen3-4b", name: "Qwen3 4B", hfRepo: "Qwen/Qwen3-4B-GGUF", ollamaTag: "qwen3:4b", paramsB: 4.0, activeB: 4.0, layers: 36, kvHeads: 8, headDim: 128, maxCtx: 131072, arch: "GQA", role: "edge-general", visionOverheadGb: 0 },
  { id: "qwen3-8b", name: "Qwen3 8B", hfRepo: "Qwen/Qwen3-8B-GGUF", ollamaTag: "qwen3:8b", paramsB: 8.2, activeB: 8.2, layers: 36, kvHeads: 8, headDim: 128, maxCtx: 131072, arch: "GQA", role: "general", visionOverheadGb: 0 },
  { id: "llama-3.1-8b", name: "Llama 3.1 8B Instruct", hfRepo: "meta-llama/Llama-3.1-8B-Instruct", ollamaTag: "llama3.1:8b", paramsB: 8.03, activeB: 8.03, layers: 32, kvHeads: 8, headDim: 128, maxCtx: 131072, arch: "GQA", role: "general", visionOverheadGb: 0 },
  { id: "qwen2.5-vl-7b", name: "Qwen2.5-VL 7B Instruct", hfRepo: "Qwen/Qwen2.5-VL-7B-Instruct", ollamaTag: "qwen2.5vl:7b", paramsB: 8.3, activeB: 8.3, layers: 28, kvHeads: 4, headDim: 128, maxCtx: 131072, arch: "GQA-VL", role: "vision", visionOverheadGb: 1.2 },
  { id: "gemma-3-12b", name: "Gemma 3 12B IT", hfRepo: "google/gemma-3-12b-it", ollamaTag: "gemma3:12b", paramsB: 12.2, activeB: 12.2, layers: 48, kvHeads: 8, headDim: 256, maxCtx: 131072, arch: "GQA", role: "general", visionOverheadGb: 0.6 },
  { id: "qwen3-14b", name: "Qwen3 14B", hfRepo: "Qwen/Qwen3-14B-GGUF", ollamaTag: "qwen3:14b", paramsB: 14.8, activeB: 14.8, layers: 40, kvHeads: 8, headDim: 128, maxCtx: 131072, arch: "GQA", role: "coding", visionOverheadGb: 0 },
  { id: "deepseek-r1-14b", name: "DeepSeek-R1-Distill 14B", hfRepo: "deepseek-ai/DeepSeek-R1-Distill-Qwen-14B", ollamaTag: "deepseek-r1:14b", paramsB: 14.8, activeB: 14.8, layers: 48, kvHeads: 8, headDim: 128, maxCtx: 131072, arch: "GQA", role: "reasoning", visionOverheadGb: 0 },
  { id: "deepseek-v2-lite-16b", name: "DeepSeek-V2-Lite 16B (MLA)", hfRepo: "deepseek-ai/DeepSeek-V2-Lite-Chat", ollamaTag: "deepseek-v2:16b", paramsB: 15.7, activeB: 2.4, layers: 27, kvHeads: 1, headDim: 576, maxCtx: 131072, arch: "MLA", role: "coding", visionOverheadGb: 0 },
  { id: "gpt-oss-20b", name: "GPT-OSS 20B (MoE)", hfRepo: "openai/gpt-oss-20b", ollamaTag: "gpt-oss:20b", paramsB: 21.0, activeB: 3.6, layers: 24, kvHeads: 8, headDim: 64, maxCtx: 131072, arch: "MoE-GQA", role: "reasoning", visionOverheadGb: 0 },
  { id: "mistral-small-24b", name: "Mistral Small 3.1 24B", hfRepo: "mistralai/Mistral-Small-3.1-24B-Instruct-2503", ollamaTag: "mistral-small3.1:24b", paramsB: 24.0, activeB: 24.0, layers: 40, kvHeads: 8, headDim: 128, maxCtx: 131072, arch: "GQA", role: "general", visionOverheadGb: 0.7 },
  { id: "gemma-3-27b", name: "Gemma 3 27B IT", hfRepo: "google/gemma-3-27b-it", ollamaTag: "gemma3:27b", paramsB: 27.4, activeB: 27.4, layers: 62, kvHeads: 16, headDim: 128, maxCtx: 131072, arch: "GQA", role: "general", visionOverheadGb: 0.8 },
  { id: "qwen3-30b-a3b", name: "Qwen3 30B-A3B (MoE)", hfRepo: "Qwen/Qwen3-30B-A3B-GGUF", ollamaTag: "qwen3:30b-a3b", paramsB: 30.5, activeB: 3.3, layers: 48, kvHeads: 4, headDim: 128, maxCtx: 131072, arch: "MoE-GQA", role: "coding", visionOverheadGb: 0 },
  { id: "qwen3-32b", name: "Qwen3 32B", hfRepo: "Qwen/Qwen3-32B-GGUF", ollamaTag: "qwen3:32b", paramsB: 32.8, activeB: 32.8, layers: 64, kvHeads: 8, headDim: 128, maxCtx: 131072, arch: "GQA", role: "reasoning", visionOverheadGb: 0 },
  { id: "qwen2.5-vl-32b", name: "Qwen2.5-VL 32B Instruct", hfRepo: "Qwen/Qwen2.5-VL-32B-Instruct", ollamaTag: "qwen2.5vl:32b", paramsB: 33.0, activeB: 33.0, layers: 64, kvHeads: 8, headDim: 128, maxCtx: 131072, arch: "GQA-VL", role: "vision", visionOverheadGb: 1.8 },
  { id: "deepseek-r1-32b", name: "DeepSeek-R1-Distill 32B", hfRepo: "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B", ollamaTag: "deepseek-r1:32b", paramsB: 32.8, activeB: 32.8, layers: 64, kvHeads: 8, headDim: 128, maxCtx: 131072, arch: "GQA", role: "reasoning", visionOverheadGb: 0 },
  { id: "llama-3.3-70b", name: "Llama 3.3 70B Instruct", hfRepo: "meta-llama/Llama-3.3-70B-Instruct", ollamaTag: "llama3.3:70b", paramsB: 70.6, activeB: 70.6, layers: 80, kvHeads: 8, headDim: 128, maxCtx: 131072, arch: "GQA", role: "general", visionOverheadGb: 0 },
  { id: "qwen3-235b-a22b", name: "Qwen3 235B-A22B (MoE)", hfRepo: "Qwen/Qwen3-235B-A22B-GGUF", ollamaTag: "qwen3:235b", paramsB: 235.0, activeB: 22.0, layers: 94, kvHeads: 4, headDim: 128, maxCtx: 131072, arch: "MoE-GQA", role: "reasoning", visionOverheadGb: 0 },
];

export const QUANTS = [
  { id: "FP16", label: "FP16 / BF16 (16-bit)", bytesPerParam: 2.0, qualityNote: "Full precision reference" },
  { id: "FP8", label: "FP8 (8-bit float)", bytesPerParam: 1.05, qualityNote: "Near-lossless on Ada/Hopper/Blackwell" },
  { id: "Q8_0", label: "Q8_0 (8-bit GGUF)", bytesPerParam: 1.08, qualityNote: "Near-lossless GGUF" },
  { id: "Q6_K", label: "Q6_K (6.5-bit GGUF)", bytesPerParam: 0.83, qualityNote: "High quality" },
  { id: "Q4_K_M", label: "Q4_K_M (4-bit GGUF)", bytesPerParam: 0.58, qualityNote: "Best speed/memory balance" },
  { id: "IQ4_XS", label: "IQ4_XS (4-bit iMatrix)", bytesPerParam: 0.54, qualityNote: "Compact 4-bit" },
  { id: "Q3_K_M", label: "Q3_K_M (3.4-bit GGUF)", bytesPerParam: 0.45, qualityNote: "Emergency fit only" },
];

export const KV_QUANTS = [
  { id: "fp16", label: "FP16 KV Cache", bytesPerElement: 2.0 },
  { id: "q8_0", label: "Q8_0 KV Cache", bytesPerElement: 1.0625 },
  { id: "q4_0", label: "Q4_0 KV Cache", bytesPerElement: 0.5625 },
];

export const ENGINES = ["llama.cpp", "vllm", "sglang", "ollama"];

export function findGpu(id) {
  return GPUS.find((g) => g.id === id) || null;
}

export function findModel(id) {
  return MODELS.find((m) => m.id === id) || null;
}

export function findQuant(id) {
  return QUANTS.find((q) => q.id === id) || null;
}

export function findKvQuant(id) {
  return KV_QUANTS.find((k) => k.id === id) || null;
}
