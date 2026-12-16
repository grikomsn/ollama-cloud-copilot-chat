import assert from "node:assert/strict";
import test from "node:test";
import { ollamaModelCost } from "./pricing";
import { costCategory, modelPricingFields } from "../kit/pricing";

test("maps published Ollama Cloud rates for hosted model ids", () => {
  assert.deepEqual(ollamaModelCost("glm-5.3"), { input: 1.4, cacheRead: 0.26, output: 4.4 });
  assert.deepEqual(ollamaModelCost("glm-5.3-flash"), { input: 0.15, cacheRead: 0.03, output: 0.5 });
  assert.deepEqual(ollamaModelCost("glm-5.4"), { input: 1.4, cacheRead: 0.26, output: 4.4 });
  assert.deepEqual(ollamaModelCost("ergo"), { input: 1.1, cacheRead: 0.033, output: 3.3 });
  assert.deepEqual(ollamaModelCost("beam"), { input: 0.125, cacheRead: 0.015, output: 0.4 });
  assert.deepEqual(ollamaModelCost("deepseek-v4.1-flash:1214"), { input: 0.15, cacheRead: 0.003, output: 0.6 });
  assert.deepEqual(ollamaModelCost("glm-5.2"), { input: 1.4, cacheRead: 0.26, output: 4.4 });
  assert.deepEqual(ollamaModelCost("deepseek-v4.1-flash"), { input: 0.15, cacheRead: 0.003, output: 0.6 });
  assert.deepEqual(ollamaModelCost("deepseek-v4-pro:0813"), { input: 0.66, cacheRead: 0.022, output: 1.98 });
  assert.deepEqual(ollamaModelCost("gemma4:31b"), { input: 0.14, cacheRead: 0.05, output: 0.4 });
  assert.deepEqual(ollamaModelCost("kimi-k3"), { input: 3, cacheRead: 0.3, output: 15 });
  assert.deepEqual(ollamaModelCost("kimi-k2.7-code"), { input: 0.95, cacheRead: 0.19, output: 4 });
  assert.deepEqual(ollamaModelCost("kimi-k2.6"), { input: 0.95, cacheRead: 0.16, output: 4 });
  assert.deepEqual(ollamaModelCost("minimax-m3"), { input: 0.6, cacheRead: 0.12, output: 2.4 });
  assert.deepEqual(ollamaModelCost("minimax-m3.1-flash"), { input: 0.15, cacheRead: 0.015, output: 0.6 });
  assert.deepEqual(ollamaModelCost("nemotron-3-super"), { input: 0.015, cacheRead: 0.015, output: 0.6 });
  assert.deepEqual(ollamaModelCost("nemotron-3-ultra"), { input: 0.1, cacheRead: 0.1, output: 3 });
  assert.deepEqual(ollamaModelCost("gpt-oss:120b"), { input: 0.15, cacheRead: 0.014, output: 0.6 });
  assert.deepEqual(ollamaModelCost("gpt-oss:20b"), { input: 0.07, cacheRead: 0.035, output: 0.3 });
  assert.deepEqual(ollamaModelCost("mistral-large-4"), { input: 0.7, cacheRead: 0.07, output: 2.1 });
  assert.deepEqual(ollamaModelCost("muse-spark-open"), { input: 1.25, cacheRead: 0.15, output: 4.25 });
  assert.deepEqual(ollamaModelCost("hy4"), { input: 0.834, cacheRead: 0.042, output: 2.501 });
  assert.deepEqual(ollamaModelCost("inkling-2-small"), { input: 0.3, cacheRead: 0.03, output: 1 });
  assert.deepEqual(ollamaModelCost("kimi-k3.1-pro"), { input: 2, cacheRead: 0.2, output: 10 });
  assert.deepEqual(ollamaModelCost("mimo-v2.6-flash"), { input: 0.14, cacheRead: 0.0028, output: 0.28 });
  assert.deepEqual(ollamaModelCost("mimo-v2.6-pro"), { input: 0.435, cacheRead: 0.0036, output: 0.87 });
});

test("resolves family rates for unlisted tags and never guesses tag rates", () => {
  assert.deepEqual(ollamaModelCost("gemma4:12b"), { input: 0.14, cacheRead: 0.05, output: 0.4 });
  assert.deepEqual(ollamaModelCost("mistral-large-4:future"), { input: 0.7, cacheRead: 0.07, output: 2.1 });
  assert.equal(ollamaModelCost("deepseek-v4-flash:future"), undefined);
  assert.equal(ollamaModelCost("gpt-oss:70b"), undefined);
  assert.equal(ollamaModelCost("qwen3.5:122b"), undefined);
  assert.equal(ollamaModelCost("kimi-k4"), undefined);
  // clef publishes only an input rate on the pricing page, so no complete
  // rate exists to record without guessing an output price.
  assert.equal(ollamaModelCost("clef"), undefined);
  assert.equal(ollamaModelCost("clef:27b"), undefined);
  assert.equal(ollamaModelCost("future-model"), undefined);
});

test("does not retain pricing for retired model ids", () => {
  for (const id of ["deepseek-v4-flash:0731", "glm-5.1", "qwen3.5:397b", "minimax-m2.7", "mistral-large-3:675b", "nemotron-3-nano:30b"]) {
    assert.equal(ollamaModelCost(id), undefined, id);
  }
});

test("formats picker pricing fields in integer cents", () => {
  assert.deepEqual(modelPricingFields({ input: 0.22, cacheRead: 0.007, output: 0.66 }), {
    pricing: "In: $0.22 · Cached: $0.007 · Out: $0.66 /1M tokens",
    inputCost: 22,
    outputCost: 66,
    cacheCost: 1,
    priceCategory: "low",
  });
  assert.deepEqual(modelPricingFields({ input: 3, cacheRead: 0.3, output: 15 }), {
    pricing: "In: $3 · Cached: $0.3 · Out: $15 /1M tokens",
    inputCost: 300,
    outputCost: 1500,
    cacheCost: 30,
    priceCategory: "medium",
  });
  assert.deepEqual(modelPricingFields({ input: 0.5, output: 1.5 }), {
    pricing: "In: $0.5 · Out: $1.5 /1M tokens",
    inputCost: 50,
    outputCost: 150,
    priceCategory: "medium",
  });
  assert.deepEqual(modelPricingFields({ input: 0, output: 0 }), {
    pricing: "Free",
    inputCost: 0,
    outputCost: 0,
    priceCategory: "low",
  });
  assert.equal(modelPricingFields(undefined), undefined);
});

test("classifies price categories from weighted input and output", () => {
  assert.equal(costCategory({ input: 0.06, output: 0.24 }), "low");
  assert.equal(costCategory({ input: 1.4, output: 4.4 }), "medium");
  assert.equal(costCategory({ input: 3, output: 15 }), "medium");
  assert.equal(costCategory({ input: 10, output: 20 }), "high");
  assert.equal(costCategory({ input: 15, output: 60 }), "very_high");
});
