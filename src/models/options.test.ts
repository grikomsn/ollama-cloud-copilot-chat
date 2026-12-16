import assert from "node:assert/strict";
import test from "node:test";
import { fallbackModels, type CloudModel } from "./catalog";
import { buildModelConfigurationSchema, buildThinkingSchema, resolveThinkValue } from "./options";
import { contextSizeOptions, resolveContextCap, resolveContextSize } from "../kit/context-size";

function model(id: string, family: string, thinking = true): CloudModel {
  return {
    id,
    name: id,
    family,
    version: "1",
    contextLength: 1000,
    maxOutputTokens: 1000,
    capabilities: { imageInput: false, toolCalling: true, thinking },
  };
}

const EXPECTED_PROFILES = new Map<string, readonly string[]>([
  ["beam", ["low", "medium", "high", "max"]],
  ["deepseek-v4.1-flash", ["off", "high", "max"]],
  ["deepseek-v4.1-flash:1017", ["off", "high", "max"]],
  ["deepseek-v4.1-flash:1214", ["off", "high", "max"]],
  ["deepseek-v4-pro:0813", ["off", "high", "max"]],
  ["ergo", ["off", "low", "medium", "high", "max"]],
  ["gemma4:31b", ["off", "on"]],
  ["glm-5.2", ["off", "high", "max"]],
  ["glm-5.3", ["low", "high", "max"]],
  ["glm-5.3-flash", ["low", "high", "max"]],
  ["glm-5.4", ["low", "high", "max"]],
  ["gpt-oss:20b", ["low", "medium", "high"]],
  ["gpt-oss:120b", ["low", "medium", "high"]],
  ["hy4", ["off", "high"]],
  ["inkling-2-small", ["off", "on"]],
  ["kimi-k2.6", ["off", "on"]],
  ["kimi-k2.7-code", ["off", "on"]],
  ["kimi-k3", ["off", "low", "high", "max"]],
  ["kimi-k3.1-pro", ["off", "on"]],
  ["minimax-m3", ["default", "low", "medium", "high", "max"]],
  ["minimax-m3.1-flash", ["default", "low", "medium", "high", "max"]],
  ["mimo-v2.6-flash", ["low", "medium", "high", "max"]],
  ["mimo-v2.6-pro", ["low", "medium", "high", "max"]],
  ["muse-spark-open", ["off", "low", "medium", "high", "max"]],
  ["mistral-large-4", ["off", "on"]],
  ["nemotron-3-super", ["off", "on"]],
  ["nemotron-3-ultra", ["off", "on"]],
]);

test("derives a boolean profile from toggle-only reasoning options", () => {
  const candidate = { ...model("future-toggle", "future"), reasoningOptions: ["toggle"] };
  assert.deepEqual(buildThinkingSchema(candidate)?.properties.reasoningEffort.enum, ["off", "on"]);
  assert.equal(resolveThinkValue(candidate, undefined), true);
});

test("derives graded profiles from effort reasoning options", () => {
  const togglePlusEfforts = { ...model("future-effort", "future"), reasoningOptions: ["toggle", "high", "max"] };
  assert.deepEqual(buildThinkingSchema(togglePlusEfforts)?.properties.reasoningEffort.enum, ["off", "high", "max"]);
  assert.equal(resolveThinkValue(togglePlusEfforts, undefined), "high");

  const effortOnly = { ...model("future-graded", "future"), reasoningOptions: ["low", "medium", "high"] };
  assert.deepEqual(buildThinkingSchema(effortOnly)?.properties.reasoningEffort.enum, ["off", "low", "medium", "high"]);
  assert.equal(resolveThinkValue(effortOnly, undefined), "high");
});

test("folds xhigh and ultra efforts into the max choice", () => {
  const candidate = { ...model("future-ultra", "future"), reasoningOptions: ["toggle", "ultra", "xhigh", "low"] };
  assert.deepEqual(buildThinkingSchema(candidate)?.properties.reasoningEffort.enum, ["off", "low", "max"]);
});

test("hides off for gpt-oss models in derived profiles", () => {
  const candidate = { ...model("gpt-oss:30b", "gpt-oss"), reasoningOptions: ["low", "medium", "high"] };
  assert.deepEqual(buildThinkingSchema(candidate)?.properties.reasoningEffort.enum, ["low", "medium", "high"]);
  // An unsupported off choice falls back to the profile default.
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "off" }), "high");
});

test("yields no picker for degenerate derived options", () => {
  // A toggle-only derivation with off hidden would offer only "on" — no
  // control at all. The id carries the off-null prefix (hidesOff matches the
  // id) while dodging every family fallback so only that path applies.
  const offNullToggle = { ...model("gpt-oss-legacy:1b", "legacy"), reasoningOptions: ["toggle"] };
  assert.equal(buildThinkingSchema(offNullToggle), undefined);

  assert.equal(buildThinkingSchema({ ...model("future-empty", "future"), reasoningOptions: [] }), undefined);
  assert.equal(buildThinkingSchema({ ...model("future-junk", "future"), reasoningOptions: ["none", "default"] }), undefined);
  assert.equal(buildThinkingSchema(model("future-model", "future")), undefined);
});

test("hand-verified profiles win over models.dev derivations", () => {
  // glm-5.3's hand profile defaults to max; the derivation would default to high.
  const candidate = { ...model("glm-5.3", "glm"), reasoningOptions: ["toggle", "low", "high", "max"] };
  const schema = buildThinkingSchema(candidate);
  assert.deepEqual(schema?.properties.reasoningEffort.enum, ["low", "high", "max"]);
  assert.equal(schema?.properties.reasoningEffort.default, "max");
});

test("unlisted tags inherit their family's verified profile", () => {
  for (const [id, values] of [
    ["gpt-oss:70b", ["low", "medium", "high"]],
    ["deepseek-v4-pro:future", ["off", "high", "max"]],
    ["deepseek-v4.1-flash:future", ["off", "high", "max"]],
    ["glm-5.3:future", ["low", "high", "max"]],
    ["glm-5.3-flash:future", ["low", "high", "max"]],
    ["glm-5.4:future", ["low", "high", "max"]],
    ["ergo:future", ["off", "low", "medium", "high", "max"]],
    ["glm-5.2:future", ["off", "high", "max"]],
    ["kimi-k3:future", ["off", "low", "high", "max"]],
    ["kimi-k3.1-pro:future", ["off", "on"]],
    ["mimo-v2.6:future", ["low", "medium", "high", "max"]],
    ["hy4:future", ["off", "high"]],
    ["inkling-2-small:future", ["off", "on"]],
    ["minimax-m3:future", ["default", "low", "medium", "high", "max"]],
    ["minimax-m3.1-flash:future", ["default", "low", "medium", "high", "max"]],
    ["gemma4:9b", ["off", "on"]],
    ["nemotron-3-super:future", ["off", "on"]],
    ["muse-spark-open:future", ["off", "low", "medium", "high", "max"]],
    ["beam:future", ["low", "medium", "high", "max"]],
  ] as const) {
    assert.deepEqual(buildThinkingSchema(model(id, id))?.properties.reasoningEffort.enum, [...values], id);
  }
  // Families that are model-managed or unverified stay without a picker.
  assert.equal(buildThinkingSchema(model("future-model", "future")), undefined);
});

test("every fallback model has its exact verified thinking profile", () => {
  for (const candidate of fallbackModels()) {
    const schema = buildThinkingSchema(candidate);
    const values = schema?.properties.reasoningEffort.enum;
    assert.deepEqual(values, EXPECTED_PROFILES.get(candidate.id), candidate.id);
    if (schema) assert.equal(Array.isArray(schema.properties.reasoningEffort.enumDescriptions), true, candidate.id);
  }
});

test("GPT-OSS supports only low, medium, and high", () => {
  const candidate = model("gpt-oss:20b", "gpt-oss");
  assert.equal(buildThinkingSchema(candidate)?.type, "object");
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "low" }), "low");
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "high" }), "high");
  assert.equal(resolveThinkValue(candidate, undefined), "high");
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "max" }), "high");
});

test("DeepSeek V4 Pro supports off, high, and max", () => {
  for (const id of ["deepseek-v4-pro:0813"]) {
    const candidate = model(id, "deepseek");
    assert.equal(resolveThinkValue(candidate, { reasoningEffort: "off" }), false, id);
    assert.equal(resolveThinkValue(candidate, { reasoningEffort: "high" }), "high", id);
    assert.equal(resolveThinkValue(candidate, { reasoningEffort: "max" }), "max", id);
    assert.equal(resolveThinkValue(candidate, { reasoningEffort: "low" }), "high", id);
  }
});

test("GLM 5.2 defaults to high and supports disabling thinking", () => {
  const glm52 = model("glm-5.2", "glm");
  assert.equal(resolveThinkValue(glm52, undefined), "high");
  assert.equal(resolveThinkValue(glm52, { reasoningEffort: "off" }), false);
});

test("GLM 5.3 models default to max and support their documented efforts", () => {
  for (const id of ["glm-5.3", "glm-5.3-flash"]) {
    const candidate = model(id, "glm");
    assert.equal(resolveThinkValue(candidate, undefined), "max", id);
    assert.equal(resolveThinkValue(candidate, { reasoningEffort: "low" }), "low", id);
    assert.equal(resolveThinkValue(candidate, { reasoningEffort: "high" }), "high", id);
    assert.equal(resolveThinkValue(candidate, { reasoningEffort: "off" }), "max", id);
  }
});

test("Kimi K3 supports off plus low, high, and max", () => {
  const candidate = model("kimi-k3", "kimi");
  assert.equal(resolveThinkValue(candidate, undefined), "high");
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "off" }), false);
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "low" }), "low");
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "high" }), "high");
});

test("boolean models map Off and On to native booleans", () => {
  const candidate = model("gemma4:31b", "gemma");
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "off" }), false);
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "on" }), true);
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "max" }), true);
  assert.equal(resolveThinkValue(candidate, { thinkingEffort: "disabled" }), false);
  assert.equal(resolveThinkValue(candidate, { thinkingEffort: "enabled" }), true);
});

test("MiniMax M3 defaults to high and preserves an explicit native Default choice", () => {
  const candidate = model("minimax-m3", "minimax");
  assert.equal(resolveThinkValue(candidate, undefined), "high");
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "default" }), undefined);
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "low" }), "low");
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "medium" }), "medium");
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "high" }), "high");
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "max" }), "max");
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "off" }), "high");
});

test("model-managed, unknown, and non-thinking models expose no control", () => {
  assert.equal(resolveThinkValue(model("future-managed", "future"), {}), undefined);
  assert.equal(buildThinkingSchema(model("future-thinking", "future")), undefined);
  assert.equal(buildThinkingSchema(model("mistral-large-3:675b", "mistral", false)), undefined);
});

test("Hy4 exposes off and high and defaults to high", () => {
  // Live-verified 2026-11-25: hy4 accepts think none/high and think:false
  // suppresses the trace; models.dev publishes the same effort pair.
  const candidate = model("hy4", "hy");
  assert.deepEqual(buildThinkingSchema(candidate)?.properties.reasoningEffort.enum, ["off", "high"]);
  assert.equal(resolveThinkValue(candidate, undefined), "high");
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "off" }), false);
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "low" }), "high");
});

test("MiMo V2.6 models expose low, medium, high, and max", () => {
  // Live-verified 2026-11-25: both MiMo V2.6 variants accept every effort
  // string and suppress their trace with think:false; models.dev publishes
  // toggle-only options, so the graded profile is hand-verified.
  for (const id of ["mimo-v2.6-flash", "mimo-v2.6-pro"]) {
    const candidate = model(id, "mimo");
    assert.deepEqual(buildThinkingSchema(candidate)?.properties.reasoningEffort.enum, ["low", "medium", "high", "max"], id);
    assert.equal(resolveThinkValue(candidate, undefined), "high", id);
    assert.equal(resolveThinkValue(candidate, { reasoningEffort: "low" }), "low", id);
  }
});

test("Kimi K3.1 Pro and Inkling 2 Small expose On and Off", () => {
  // Live-verified 2026-11-25: both accept every effort string, but like the
  // other boolean models the string values did not establish ordered levels.
  for (const id of ["kimi-k3.1-pro", "inkling-2-small"]) {
    const candidate = model(id, "kimi");
    assert.deepEqual(buildThinkingSchema(candidate)?.properties.reasoningEffort.enum, ["off", "on"], id);
    assert.equal(resolveThinkValue(candidate, { reasoningEffort: "off" }), false, id);
    assert.equal(resolveThinkValue(candidate, { reasoningEffort: "on" }), true, id);
  }
});

test("Mistral Large 4 maps Off and On to native booleans", () => {
  // Live-verified 2026-10-09: mistral-large-4 advertises thinking in
  // /api/show and accepts think low/true/false natively; the older
  // mistral-large-3:675b has no thinking capability and stays unpicked.
  const candidate = model("mistral-large-4", "mistral");
  assert.deepEqual(buildThinkingSchema(candidate)?.properties.reasoningEffort.enum, ["off", "on"]);
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "off" }), false);
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "on" }), true);
  assert.equal(resolveThinkValue(candidate, { reasoningEffort: "low" }), true);
});

test("offers context tiers below the registered input limit", () => {
  assert.deepEqual(contextSizeOptions(180_224)?.map((option) => option.value), ["auto", 65_536, 131_072, 180_224]);
  assert.deepEqual(contextSizeOptions(180_224)?.map((option) => option.label), ["Auto", "64K", "128K", "Maximum"]);
  assert.equal(contextSizeOptions(65_536), undefined);
  assert.equal(contextSizeOptions(32_000), undefined);
});

test("combines thinking controls with the Context Window control", () => {
  const schema = buildModelConfigurationSchema(model("kimi-k3", "kimi"), contextSizeOptions(180_224));
  assert.deepEqual(schema?.properties.reasoningEffort.enum, ["off", "low", "high", "max"]);
  assert.deepEqual(schema?.properties.contextSize.enum, ["auto", 65_536, 131_072, 180_224]);
  assert.equal(schema?.properties.contextSize.default, "auto");
  assert.equal(schema?.properties.contextSize.group, "tokens");
  assert.equal(Object.entries(schema!.properties!).find(([, property]) => property.group === "tokens")?.[0], "contextSize");

  const contextOnly = buildModelConfigurationSchema(model("mistral-large-3:675b", "mistral", false), contextSizeOptions(180_224));
  assert.equal("reasoningEffort" in (contextOnly?.properties ?? {}), false);
  assert.deepEqual(contextOnly?.properties.contextSize.enum, ["auto", 65_536, 131_072, 180_224]);
  assert.equal(buildModelConfigurationSchema(model("mistral-large-3:675b", "mistral", false), undefined), undefined);
});

test("resolves the effective context cap from the selected tier", () => {
  assert.equal(resolveContextCap(131_072, 180_224), 131_072);
  assert.equal(resolveContextCap(300_000, 180_224), undefined);
  assert.equal(resolveContextCap(0, 180_224), undefined);
  assert.equal(resolveContextCap(-5, 180_224), undefined);
  assert.equal(resolveContextCap(65_536, 65_536), undefined);
});

test("reads the context size from picker configuration", () => {
  assert.equal(resolveContextSize({ contextSize: 131_072 }), 131_072);
  assert.equal(resolveContextSize({ contextSize: 0 }), 0);
  assert.equal(resolveContextSize({ contextSize: "131072" }), 0);
  assert.equal(resolveContextSize(undefined), 0);
});

// Mirrors VS Code's context indicator contract: numeric selections replace input,
// while a nonnumeric Auto selection falls back to the registered input limit.
test("Auto preserves the full context window in the VS Code indicator", () => {
  for (const input of [78_000, 244_800, 983_040]) {
    const options = contextSizeOptions(input)!;
    const auto = options.find((option) => option.label === "Auto")!;
    const output = 16_384;
    const displayedInput = typeof auto.value === "number" ? auto.value : input;
    assert.equal(displayedInput + output, input + output);
    assert.ok(options.every((option) => typeof option.value !== "number" || option.value > 0));
  }
});
