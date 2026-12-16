import assert from "node:assert/strict";
import test from "node:test";
import {
  CATALOG_CACHE_KEY,
  ModelCatalog,
  fallbackModels,
  findContextLength,
  humanizeModelId,
  modelFromShow,
  type CatalogCache,
} from "./catalog";
import { MODELS_DEV_API_URL } from "./metadata";

class MemoryCache implements CatalogCache {
  readonly values = new Map<string, unknown>();
  get<T>(key: string): T | undefined {
    return this.values.get(key) as T | undefined;
  }
  async update(key: string, value: unknown): Promise<void> {
    this.values.set(key, value);
  }
}

test("fallback catalog includes current cloud models and rich capabilities", () => {
  const models = fallbackModels();
  assert.equal(models.length, 27);
  const muse = models.find((model) => model.id === "muse-spark-open");
  assert.equal(muse?.contextLength, 1048576);
  assert.equal(muse?.maxOutputTokens, 524288);
  assert.deepEqual(muse?.capabilities, {
    imageInput: true,
    toolCalling: true,
    thinking: true,
  });
  const minimax31 = models.find((model) => model.id === "minimax-m3.1-flash");
  assert.equal(minimax31?.contextLength, 1000000);
  assert.equal(minimax31?.maxOutputTokens, 524288);
  assert.deepEqual(minimax31?.capabilities, {
    imageInput: true,
    toolCalling: true,
    thinking: true,
  });
  const beam = models.find((model) => model.id === "beam");
  assert.equal(beam?.contextLength, 1048576);
  assert.equal(beam?.maxOutputTokens, 131072);
  assert.deepEqual(beam?.capabilities, {
    imageInput: false,
    toolCalling: true,
    thinking: true,
  });
  const glm53 = models.find((model) => model.id === "glm-5.3");
  assert.equal(glm53?.contextLength, 1048576);
  assert.equal(glm53?.maxOutputTokens, 524288);
  assert.deepEqual(glm53?.capabilities, {
    imageInput: false,
    toolCalling: true,
    thinking: true,
  });
  const glm53Flash = models.find((model) => model.id === "glm-5.3-flash");
  assert.equal(glm53Flash?.contextLength, 1048576);
  assert.equal(glm53Flash?.maxOutputTokens, 524288);
  assert.deepEqual(glm53Flash?.capabilities, {
    imageInput: true,
    toolCalling: true,
    thinking: true,
  });
  const deepseek = models.find((model) => model.id === "deepseek-v4.1-flash");
  assert.equal(deepseek?.contextLength, 1048576);
  assert.equal(deepseek?.maxOutputTokens, 393216);
  assert.deepEqual(deepseek?.capabilities, {
    imageInput: true,
    toolCalling: true,
    thinking: true,
  });
  assert.equal(models.some((model) => model.id === "kimi-k2.5"), false);
  assert.equal(models.some((model) => model.id === "minimax-m2.5"), false);
  // clef:27b stays unlisted: it is a decision model that only serves the
  // /v1/systemone endpoint, so /api/chat requests receive HTTP 400.
  assert.equal(models.some((model) => model.id === "clef:27b"), false);
  // MiniMax M2.7, Nemotron 3 Nano 30B, and Mistral Large 3 675B retired on
  // 2026-11-09 and no longer appear in /api/tags or /api/show.
  assert.equal(models.some((model) => model.id === "minimax-m2.7"), false);
  assert.equal(models.some((model) => model.id === "nemotron-3-nano:30b"), false);
  assert.equal(models.some((model) => model.id === "mistral-large-3:675b"), false);
  assert.equal(models.some((model) => model.id === "deepseek-v4-flash:preview"), false);
  assert.equal(models.some((model) => model.id === "deepseek-v4-flash"), false);
  assert.equal(models.some((model) => model.id === "deepseek-v4-flash:0731"), false);
  assert.equal(models.some((model) => model.id === "deepseek-v4-pro:preview"), false);
  assert.equal(models.some((model) => model.id === "deepseek-v4-pro"), false);
  assert.equal(models.some((model) => model.id === "glm-5.1"), false);
  assert.equal(models.some((model) => model.id === "qwen3.5:397b"), false);
  const deepseekPro0813 = models.find((model) => model.id === "deepseek-v4-pro:0813");
  assert.equal(deepseekPro0813?.contextLength, 1048576);
  assert.equal(deepseekPro0813?.maxOutputTokens, 393216);
  assert.deepEqual(deepseekPro0813?.capabilities, {
    imageInput: false,
    toolCalling: true,
    thinking: true,
  });
  const deepseekTag = models.find((model) => model.id === "deepseek-v4.1-flash:1017");
  assert.equal(deepseekTag?.contextLength, 1048576);
  assert.equal(deepseekTag?.maxOutputTokens, 393216);
  assert.deepEqual(deepseekTag?.capabilities, {
    imageInput: true,
    toolCalling: true,
    thinking: true,
  });
  const kimi = models.find((model) => model.id === "kimi-k3");
  assert.equal(kimi?.contextLength, 1048576);
  assert.equal(kimi?.maxOutputTokens, 524288);
  assert.deepEqual(kimi?.capabilities, {
    imageInput: true,
    toolCalling: true,
    thinking: true,
  });
  const glm52 = models.find((model) => model.id === "glm-5.2");
  assert.equal(glm52?.contextLength, 1048576);
  const mistralLarge4 = models.find((model) => model.id === "mistral-large-4");
  assert.equal(mistralLarge4?.contextLength, 1048576);
  assert.deepEqual(mistralLarge4?.capabilities, {
    imageInput: true,
    toolCalling: true,
    thinking: true,
  });
  const nano = models.find((model) => model.id === "nemotron-3-super");
  assert.equal(nano?.contextLength, 262144);
  const gemma = models.find((model) => model.id === "gemma4:31b");
  assert.equal(gemma?.contextLength, 262144);
  assert.equal(gemma?.maxOutputTokens, 262144);
  assert.deepEqual(gemma?.capabilities, {
    imageInput: true,
    toolCalling: true,
    thinking: true,
  });
  const hy4 = models.find((model) => model.id === "hy4");
  assert.equal(hy4?.contextLength, 1048576);
  assert.equal(hy4?.maxOutputTokens, 131072);
  assert.deepEqual(hy4?.capabilities, {
    imageInput: true,
    toolCalling: true,
    thinking: true,
  });
  const inkling = models.find((model) => model.id === "inkling-2-small");
  assert.equal(inkling?.contextLength, 1048576);
  assert.equal(inkling?.maxOutputTokens, 131072);
  const kimiK31 = models.find((model) => model.id === "kimi-k3.1-pro");
  assert.equal(kimiK31?.contextLength, 1048576);
  assert.equal(kimiK31?.maxOutputTokens, 1048576);
  const mimoFlash = models.find((model) => model.id === "mimo-v2.6-flash");
  assert.equal(mimoFlash?.contextLength, 1048576);
  assert.equal(mimoFlash?.maxOutputTokens, 131072);
  const mimoPro = models.find((model) => model.id === "mimo-v2.6-pro");
  assert.equal(mimoPro?.contextLength, 1048576);
  assert.equal(mimoPro?.maxOutputTokens, 131072);
  const ergo = models.find((model) => model.id === "ergo");
  assert.equal(ergo?.contextLength, 1048576);
  assert.equal(ergo?.maxOutputTokens, 131072);
  assert.deepEqual(ergo?.capabilities, {
    imageInput: false,
    toolCalling: true,
    thinking: true,
  });
  const glm54 = models.find((model) => model.id === "glm-5.4");
  assert.equal(glm54?.contextLength, 1048576);
  assert.equal(glm54?.maxOutputTokens, 131072);
  assert.deepEqual(glm54?.capabilities, {
    imageInput: true,
    toolCalling: true,
    thinking: true,
  });
  const deepseek1214 = models.find((model) => model.id === "deepseek-v4.1-flash:1214");
  assert.equal(deepseek1214?.contextLength, 1048576);
  assert.equal(deepseek1214?.maxOutputTokens, 393216);
  assert.deepEqual(deepseek1214?.capabilities, {
    imageInput: true,
    toolCalling: true,
    thinking: true,
  });
  assert.equal(humanizeModelId("mimo-v2.6-flash"), "MiMo V2.6 Flash");
});

test("models retired on 2026-11-09 are absent from the fallback catalog", () => {
  for (const id of ["minimax-m2.7", "mistral-large-3:675b", "nemotron-3-nano:30b"]) {
    assert.equal(fallbackModels().find((entry) => entry.id === id), undefined, id);
  }
  // Live entries stay unmarked.
  assert.equal(fallbackModels().find((entry) => entry.id === "mistral-large-4")?.retirementDate, undefined);
});

test("ignores v1 cached retired models when a catalog refresh fails", async () => {
  const cache = new MemoryCache();
  cache.values.set("ollamaCloudCopilot.modelCatalog.v1.account", [{
    id: "deepseek-v4-flash:preview",
    name: "DeepSeek V4 Flash Preview",
    family: "deepseek",
    version: "preview",
    contextLength: 1048576,
    maxOutputTokens: 384000,
    capabilities: { imageInput: false, toolCalling: true, thinking: true },
  }]);

  const catalog = new ModelCatalog(
    cache,
    async () => new Response("unavailable", { status: 503 }),
    undefined,
    `${CATALOG_CACHE_KEY}.account`,
  );
  await assert.rejects(catalog.refresh("not-logged"));
  assert.equal(catalog.get("deepseek-v4-flash:preview"), undefined);
  assert.notEqual(catalog.get("deepseek-v4.1-flash"), undefined);
});

test("ignores v2 snapshots that predate the GLM 5.3 family", () => {
  const cache = new MemoryCache();
  cache.values.set("ollamaCloudCopilot.modelCatalog.v2", fallbackModels().filter((model) =>
    !model.id.startsWith("glm-5.3")
  ));

  const catalog = new ModelCatalog(cache);
  assert.notEqual(catalog.get("glm-5.3"), undefined);
  assert.notEqual(catalog.get("glm-5.3-flash"), undefined);
});

test("ignores v3 snapshots that predate the Kimi K2.5 retirement", () => {
  const cache = new MemoryCache();
  cache.values.set("ollamaCloudCopilot.modelCatalog.v3", [
    ...fallbackModels(),
    {
      id: "kimi-k2.5",
      name: "Kimi K2.5",
      family: "kimi",
      version: "2.5",
      contextLength: 262144,
      maxOutputTokens: 262144,
      capabilities: { imageInput: true, toolCalling: true, thinking: true },
    },
    {
      id: "minimax-m2.5",
      name: "MiniMax M2.5",
      family: "minimax",
      version: "2.5",
      contextLength: 204800,
      maxOutputTokens: 131072,
      capabilities: { imageInput: false, toolCalling: true, thinking: true },
    },
  ]);

  const catalog = new ModelCatalog(cache);
  assert.equal(catalog.get("kimi-k2.5"), undefined);
  assert.equal(catalog.get("minimax-m2.5"), undefined);
  assert.notEqual(catalog.get("glm-5.3"), undefined);
});

test("ignores v4 snapshots containing models retired on 2026-09-25", () => {
  const cache = new MemoryCache();
  const retired = ["deepseek-v4-flash:0731", "glm-5.1", "qwen3.5:397b"];
  cache.values.set("ollamaCloudCopilot.modelCatalog.v4", retired.map((id) => ({
    id,
    name: id,
    family: "retired",
    version: "1",
    contextLength: 262144,
    maxOutputTokens: 65536,
    capabilities: { imageInput: false, toolCalling: true, thinking: true },
  })));

  const catalog = new ModelCatalog(cache);
  for (const id of retired) assert.equal(catalog.get(id), undefined, id);
  assert.notEqual(catalog.get("deepseek-v4.1-flash"), undefined);
  assert.notEqual(catalog.get("glm-5.3"), undefined);
});

test("ignores v5 snapshots containing models retired on 2026-11-09", () => {
  const cache = new MemoryCache();
  const retired = ["minimax-m2.7", "mistral-large-3:675b", "nemotron-3-nano:30b"];
  cache.values.set("ollamaCloudCopilot.modelCatalog.v5", retired.map((id) => ({
    id,
    name: id,
    family: "retired",
    version: "1",
    contextLength: 262144,
    maxOutputTokens: 65536,
    capabilities: { imageInput: false, toolCalling: true, thinking: true },
  })));

  const catalog = new ModelCatalog(cache);
  for (const id of retired) assert.equal(catalog.get(id), undefined, id);
  assert.notEqual(catalog.get("mistral-large-4"), undefined);
  assert.notEqual(catalog.get("hy4"), undefined);
});

test("show metadata overrides context and capabilities", () => {
  const model = modelFromShow("future-model:9b", {
    capabilities: ["completion", "vision", "tools", "thinking"],
    details: {
      family: "future",
      parameter_size: "9B",
      quantization_level: "FP8",
    },
    model_info: {
      "future.context_length": 65536,
    },
  });
  assert.equal(model.contextLength, 65536);
  assert.equal(model.maxOutputTokens, 32768);
  assert.equal(model.parameterSize, "9B");
  assert.equal(model.quantization, "FP8");
  assert.equal(model.capabilities.imageInput, true);
  assert.equal(model.capabilities.thinking, true);
});

test("Models.dev enriches unknown models without overriding verified fallback limits", () => {
  const metadata = {
    id: "future-model:9b",
    contextLength: 131072,
    maxOutputTokens: 32768,
    imageInput: true,
    toolCalling: true,
    thinking: true,
  };
  const model = modelFromShow("future-model:9b", {}, undefined, metadata);
  assert.equal(model.contextLength, 131072);
  assert.equal(model.maxOutputTokens, 32768);
  assert.deepEqual(model.capabilities, {
    imageInput: true,
    toolCalling: true,
    thinking: true,
  });

  const verified = modelFromShow("gpt-oss:20b", {}, undefined, {
    id: "gpt-oss:20b",
    contextLength: 131072,
    maxOutputTokens: 32768,
    imageInput: false,
    toolCalling: true,
    thinking: true,
  });
  assert.equal(verified.maxOutputTokens, 131072);
});

test("normalizes low-level architecture names into stable model families", () => {
  assert.equal(modelFromShow("gpt-oss:20b", {
    details: { family: "gptoss" },
  }).family, "gpt-oss");
  assert.equal(modelFromShow("minimax-m3", {
    details: { family: "minimax-m3" },
  }).family, "minimax");
});

test("finds architecture-specific context length", () => {
  assert.equal(findContextLength({ "general.name": "x", "qwen.context_length": 262144 }), 262144);
  assert.equal(findContextLength({ "x.context_length": -1 }), undefined);
});

test("live context larger than the verified snapshot wins", () => {
  const model = modelFromShow("glm-5.3-flash", {
    model_info: { "glm5_next.context_length": 2097152 },
  });
  assert.equal(model.contextLength, 2097152);
});

test("live context smaller than the snapshot remains authoritative", () => {
  const model = modelFromShow("glm-5.3-flash", {
    model_info: { "glm5_next.context_length": 131072 },
  });
  assert.equal(model.contextLength, 131072);
});

test("non-snapshot models keep the live context", () => {
  const model = modelFromShow("future-model:9b", {
    model_info: { "future.context_length": 65536 },
  });
  assert.equal(model.contextLength, 65536);
});

test("refresh hydrates models and persists the cache", async () => {
  const cache = new MemoryCache();
  const requests: string[] = [];
  const catalog = new ModelCatalog(cache, async (input, init) => {
    const url = String(input);
    requests.push(url);
    if (url.endsWith("/tags")) {
      return Response.json({ models: [{ name: "gpt-oss:20b" }, { model: "new-model" }] });
    }
    const body = JSON.parse(String(init?.body)) as { model: string };
    return Response.json({
      capabilities: body.model === "new-model"
        ? ["completion", "vision"]
        : ["completion", "tools", "thinking"],
      details: { family: body.model.split("-")[0] },
      model_info: { "model.context_length": body.model === "new-model" ? 64000 : 131072 },
    });
  });

  const models = await catalog.refresh("not-logged");
  assert.equal(models.length, 2);
  assert.equal(requests.length, 4);
  assert.equal(models.find((model) => model.id === "new-model")?.capabilities.imageInput, true);
  assert.equal(Array.isArray(cache.values.get(CATALOG_CACHE_KEY)), true);
});

test("persists account catalogs under isolated cache keys", async () => {
  const cache = new MemoryCache();
  const catalog = new ModelCatalog(cache, async (input) => {
    if (String(input).endsWith("/tags")) return Response.json({ models: [{ name: "gpt-oss:20b" }] });
    return Response.json({ capabilities: ["completion", "tools", "thinking"] });
  }, undefined, `${CATALOG_CACHE_KEY}.account`);

  await catalog.refresh("not-logged");
  assert.equal(cache.values.has(CATALOG_CACHE_KEY), false);
  assert.equal(Array.isArray(cache.values.get(`${CATALOG_CACHE_KEY}.account`)), true);
});

test("refresh uses cached Models.dev metadata for a newly discovered model", async () => {
  const cache = new MemoryCache();
  const catalog = new ModelCatalog(cache, async (input) => {
    const url = String(input);
    if (url === MODELS_DEV_API_URL) {
      return Response.json({
        "ollama-cloud": {
          models: {
            "new-model": {
              limit: { context: 64000, output: 16000 },
              attachment: true,
              modalities: { input: ["text", "image"], output: ["text"] },
              reasoning: true,
              tool_call: true,
            },
          },
        },
      });
    }
    if (url.endsWith("/tags")) return Response.json({ models: [{ name: "new-model" }] });
    return new Response("unavailable", { status: 503 });
  });

  const models = await catalog.refresh("not-logged");
  assert.deepEqual(models[0], {
    id: "new-model",
    name: "New Model",
    family: "new",
    version: "cloud",
    contextLength: 64000,
    maxOutputTokens: 16000,
    capabilities: { imageInput: true, toolCalling: true, thinking: true },
    retirementDate: undefined,
  });
});

test("falls back per model when show hydration fails", async () => {
  const catalog = new ModelCatalog(new MemoryCache(), async (input) => {
    if (String(input).endsWith("/tags")) return Response.json({ models: [{ name: "gpt-oss:120b" }] });
    return new Response("unavailable", { status: 503 });
  });
  const models = await catalog.refresh("not-logged");
  assert.equal(models[0].contextLength, 131072);
  assert.equal(models[0].capabilities.thinking, true);
});

test("does not infer tools or thinking when metadata for an unknown model fails", async () => {
  const catalog = new ModelCatalog(new MemoryCache(), async (input) => {
    if (String(input).endsWith("/tags")) return Response.json({ models: [{ name: "unknown-model" }] });
    return new Response("unavailable", { status: 503 });
  });
  const models = await catalog.refresh("not-logged");
  assert.deepEqual(models[0].capabilities, {
    imageInput: false,
    toolCalling: false,
    thinking: false,
  });
});

test("formats model identifiers for the picker", () => {
  assert.equal(humanizeModelId("gpt-oss:120b"), "GPT OSS 120B");
  assert.equal(humanizeModelId("deepseek-v4-flash:preview"), "DeepSeek V4 Flash Preview");
  assert.equal(humanizeModelId("gemma4:31b"), "Gemma 4 31B");
  assert.equal(humanizeModelId("qwen3.5:397b"), "Qwen 3.5 397B");
  assert.equal(humanizeModelId("minimax-m3.1-flash"), "MiniMax M3.1 Flash");
});

test("uses the declared architecture instead of the first context field", () => {
  assert.equal(findContextLength({
    "base.context_length": 131_072,
    "general.architecture": "glm5_next",
    "glm5_next.context_length": 1_048_576,
  }), 1_048_576);
});
