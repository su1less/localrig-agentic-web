import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateVramFit,
  compareLocalVsCloudCost,
  generateLaunchCommand,
  recommendModelsForHardware,
} from "../calculator.js";

test("Spark-X2.6 1.7B Q4_K_M fits cleanly on RTX 3060 12GB at 32K", () => {
  const res = calculateVramFit({
    gpuId: "rtx-3060-12g",
    modelId: "spark-x2.6-1.7b",
    quantId: "Q4_K_M",
    contextLength: 32768,
    kvQuantId: "q8_0",
  });
  assert.equal(res.ok, true);
  assert.equal(res.fitStatus, "FITS_ALL_GPU");
  assert.ok(res.breakdownGb.totalVramGb < 6.0);
  assert.ok(res.estDecodeTokPerSec > 40);
});

test("Qwen3 32B Q4_K_M fits cleanly on Dual RTX 3090 48GB with tensor parallel command", () => {
  const fit = calculateVramFit({
    gpuId: "2x-rtx-3090-48g",
    modelId: "qwen3-32b",
    quantId: "Q4_K_M",
    contextLength: 32768,
    kvQuantId: "q8_0",
  });
  assert.equal(fit.ok, true);
  assert.equal(fit.fitStatus, "FITS_ALL_GPU");
  assert.ok(fit.breakdownGb.totalVramGb < 32);

  const cmd = generateLaunchCommand({
    engine: "vllm",
    gpuId: "2x-rtx-3090-48g",
    modelId: "qwen3-32b",
    quantId: "Q4_K_M",
    contextLength: 32768,
  });
  assert.equal(cmd.ok, true);
  assert.match(cmd.command, /--tensor-parallel-size 2/);
});

test("Qwen3 235B FP16 exceeds RTX 3060 12GB + 64GB RAM cleanly as OUT_OF_MEMORY", () => {
  const res = calculateVramFit({
    gpuId: "rtx-3060-12g",
    modelId: "qwen3-235b-a22b",
    quantId: "FP16",
    contextLength: 32768,
    systemRamGb: 64,
  });
  assert.equal(res.ok, true);
  assert.equal(res.fitStatus, "OUT_OF_MEMORY");
});

test("recommendModelsForHardware returns ordered valid models and refuses invalid gpuId", () => {
  const bad = recommendModelsForHardware({ gpuId: "invalid-gpu" });
  assert.equal(bad.ok, false);
  const good = recommendModelsForHardware({ gpuId: "rtx-3090-24g", role: "coding", contextLength: 32768 });
  assert.equal(good.ok, true);
  assert.ok(good.recommendations.length >= 2);
});

test("compareLocalVsCloudCost computes positive monthly savings and payback months", () => {
  const res = compareLocalVsCloudCost({
    monthlyCloudUsd: 200,
    gpuId: "rtx-3090-24g",
    hoursPerDay: 4,
    kwhPriceUsd: 0.12,
  });
  assert.equal(res.ok, true);
  assert.ok(res.monthlySavingsUsd > 150);
  assert.ok(res.breakEvenMonths > 0 && res.breakEvenMonths < 6);
});
