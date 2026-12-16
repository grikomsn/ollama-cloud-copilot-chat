import { httpError } from "../kit/errors";
import { OLLAMA_ENDPOINTS, ollamaHeaders } from "../transport/protocol";
import {
  ModelsDevMetadata,
  type ModelsDevModelMetadata,
} from "./metadata";

// v6 removes the models that retired on 2026-11-09 (MiniMax M2.7,
// Nemotron 3 Nano 30B, Mistral Large 3 675B) while continuing to exclude
// retired model IDs from older caches.
export const CATALOG_CACHE_KEY = "ollamaCloudCopilot.modelCatalog.v6";
// Fallback label for models without published Ollama pricing rates.
export const TOKEN_PRICING = "Metered against Ollama Cloud plan credits · no published rate";

export interface ModelCapabilities {
  readonly imageInput: boolean;
  readonly toolCalling: boolean;
  readonly thinking: boolean;
}

export interface CloudModel {
  readonly id: string;
  readonly name: string;
  readonly family: string;
  readonly version: string;
  readonly contextLength: number;
  readonly maxOutputTokens: number;
  readonly parameterSize?: string;
  readonly quantization?: string;
  readonly capabilities: ModelCapabilities;
  readonly reasoningOptions?: readonly string[];
  readonly retirementDate?: string;
}

interface SnapshotModel {
  readonly id: string;
  readonly contextLength: number;
  readonly maxOutputTokens: number;
  readonly capabilities: string;
  readonly retirementDate?: string;
}

interface TagsPayload {
  models?: Array<{ name?: unknown; model?: unknown }>;
}

interface ShowPayload {
  capabilities?: unknown;
  details?: {
    family?: unknown;
    parameter_size?: unknown;
    quantization_level?: unknown;
  };
  model_info?: Record<string, unknown>;
}

export interface CatalogCache {
  get<T>(key: string): T | undefined;
  update(key: string, value: unknown): PromiseLike<void>;
}

export type Fetch = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

// Context and capability values are hydrated from Ollama Cloud's /api/show.
// This snapshot keeps the picker useful before authentication and records
// output ceilings that /api/show does not currently publish.
const SNAPSHOT: readonly SnapshotModel[] = [
  // hy4 is Hunyuan's 4th-generation multimodal model (live verified
  // 2026-12-16): /api/show reports a 1M context, a live limit probe rejected
  // output above 131072, and chat probes verified vision, thinking
  // (trace suppressed by think:false), and tool capabilities.
  { id: "hy4", contextLength: 1048576, maxOutputTokens: 131072, capabilities: "vision thinking completion tools" },
  // inkling-2-small is the first hosted Inkling model (live verified
  // 2026-12-16): /api/show reports a 1M context, a live limit probe rejected
  // output above 131072, and chat probes verified vision, thinking
  // (trace suppressed by think:false), and tool capabilities.
  { id: "inkling-2-small", contextLength: 1048576, maxOutputTokens: 131072, capabilities: "vision thinking completion tools" },
  // minimax-m3.1-flash is the newly hosted M3.1-generation flash variant.
  // The context matches live /api/show and models.dev; the output ceiling
  // comes from a live limit-probe rejection, and /api/show plus a live chat
  // probe verified the thinking, vision, and tool capabilities.
  { id: "minimax-m3.1-flash", contextLength: 1000000, maxOutputTokens: 524288, capabilities: "vision thinking completion tools" },
  // muse-spark-open published pricing (2026-10-16) but no snapshot row; the
  // context comes from /api/show and models.dev. The output ceiling accepted
  // the top probe tier, matching the other 1M-context models.
  { id: "muse-spark-open", contextLength: 1048576, maxOutputTokens: 524288, capabilities: "vision thinking completion tools" },
  // beam is Reflection's open agentic/coding model. The context comes from
  // /api/show and the output ceiling from a live limit probe (it rejects
  // above 131072).
  { id: "beam", contextLength: 1048576, maxOutputTokens: 131072, capabilities: "thinking completion tools" },
  // ergo is Amazon's open-weights agentic model (live verified 2026-12-16):
  // /api/show reports a 1M context, a live limit probe rejected output above
  // 131072, and chat probes verified thinking (trace suppressed by
  // think:false) and tools.
  { id: "ergo", contextLength: 1048576, maxOutputTokens: 131072, capabilities: "thinking completion tools" },
  { id: "glm-5.3", contextLength: 1048576, maxOutputTokens: 524288, capabilities: "thinking completion tools" },
  { id: "glm-5.3-flash", contextLength: 1048576, maxOutputTokens: 524288, capabilities: "vision thinking completion tools" },
  // glm-5.4 is Z.ai's Loop Transformer flagship (live verified 2026-12-16):
  // /api/show reports a 1M context, models.dev and the model card publish the
  // 131072 output ceiling, and chat probes verified vision, thinking, and
  // tools.
  { id: "glm-5.4", contextLength: 1048576, maxOutputTokens: 131072, capabilities: "vision thinking completion tools" },
  { id: "deepseek-v4.1-flash", contextLength: 1048576, maxOutputTokens: 393216, capabilities: "vision thinking completion tools" },
  // deepseek-v4.1-flash:1017 is the 2026-10-17 tagged retrain; context comes
  // from /api/show and the output ceiling from a live limit-probe rejection.
  { id: "deepseek-v4.1-flash:1017", contextLength: 1048576, maxOutputTokens: 393216, capabilities: "vision thinking completion tools" },
  // deepseek-v4.1-flash:1214 is the 2026-12-14 retrain (live verified
  // 2026-12-16): /api/show reports a 1M context, a live limit probe rejected
  // output above 393216, and chat probes verified vision, thinking (trace
  // suppressed by think:false), and tools.
  { id: "deepseek-v4.1-flash:1214", contextLength: 1048576, maxOutputTokens: 393216, capabilities: "vision thinking completion tools" },
  { id: "kimi-k3", contextLength: 1048576, maxOutputTokens: 524288, capabilities: "vision thinking completion tools" },
  // kimi-k3.1-pro is the 2026-11 K3.1 Pro refresh. models.dev publishes the
  // 1048576 output ceiling; live chat probes (2026-11-25) verified vision,
  // thinking (trace suppressed by think:false), and tool capabilities.
  { id: "kimi-k3.1-pro", contextLength: 1048576, maxOutputTokens: 1048576, capabilities: "vision thinking completion tools" },
  // mimo-v2.6-flash and mimo-v2.6-pro are Xiaomi's hosted MiMo V2.6 models
  // (live verified 2026-12-16): /api/show reports a 1M context, a live limit
  // probe rejected output above 131072 on both, and chat probes verified
  // vision, thinking (trace suppressed by think:false), and tools.
  { id: "mimo-v2.6-flash", contextLength: 1048576, maxOutputTokens: 131072, capabilities: "vision thinking completion tools" },
  { id: "mimo-v2.6-pro", contextLength: 1048576, maxOutputTokens: 131072, capabilities: "vision thinking completion tools" },
  { id: "kimi-k2.7-code", contextLength: 262144, maxOutputTokens: 262144, capabilities: "vision thinking completion tools" },
  { id: "kimi-k2.6", contextLength: 262144, maxOutputTokens: 262144, capabilities: "vision thinking completion tools" },
  { id: "glm-5.2", contextLength: 1048576, maxOutputTokens: 131072, capabilities: "thinking completion tools" },
  { id: "minimax-m3", contextLength: 512000, maxOutputTokens: 131072, capabilities: "vision thinking completion tools" },
  { id: "nemotron-3-ultra", contextLength: 262144, maxOutputTokens: 65536, capabilities: "thinking completion tools" },
  { id: "deepseek-v4-pro:0813", contextLength: 1048576, maxOutputTokens: 393216, capabilities: "thinking completion tools" },
  { id: "gemma4:31b", contextLength: 262144, maxOutputTokens: 262144, capabilities: "vision thinking completion tools" },
  { id: "nemotron-3-super", contextLength: 262144, maxOutputTokens: 65536, capabilities: "thinking completion tools" },
  { id: "mistral-large-4", contextLength: 1048576, maxOutputTokens: 262144, capabilities: "vision thinking completion tools" },
  { id: "gpt-oss:120b", contextLength: 131072, maxOutputTokens: 131072, capabilities: "thinking completion tools" },
  { id: "gpt-oss:20b", contextLength: 131072, maxOutputTokens: 131072, capabilities: "thinking completion tools" },
];

const SNAPSHOT_BY_ID = new Map(SNAPSHOT.map((model) => [model.id, model]));

export function fallbackModels(): CloudModel[] {
  return SNAPSHOT.map((model) => modelFromSnapshot(model));
}

export class ModelCatalog {
  private models: CloudModel[];
  private refreshedAt = 0;

  constructor(
    private readonly cache: CatalogCache,
    private readonly fetchImpl: Fetch = fetch,
    metadata?: ModelsDevMetadata,
    private readonly cacheKey = CATALOG_CACHE_KEY,
  ) {
    this.metadata = metadata ?? new ModelsDevMetadata(cache, fetchImpl);
    this.models = parseCachedModels(cache.get<unknown>(cacheKey)) ?? fallbackModels();
  }

  private readonly metadata: ModelsDevMetadata;

  list(): readonly CloudModel[] {
    return this.models;
  }

  get(id: string): CloudModel | undefined {
    return this.models.find((model) => model.id === id);
  }

  isFresh(maxAgeMs: number): boolean {
    return this.refreshedAt > 0 && Date.now() - this.refreshedAt < maxAgeMs;
  }

  async refresh(apiKey: string, signal?: AbortSignal): Promise<CloudModel[]> {
    const headers = ollamaHeaders(apiKey);
    const response = await this.fetchImpl(OLLAMA_ENDPOINTS.models, { headers, signal });
    if (!response.ok) throw await httpError("Unable to list Ollama Cloud models", response);
    const payload = await response.json() as TagsPayload;
    const ids = unique((payload.models ?? []).flatMap((entry) => {
      const value = typeof entry.name === "string"
        ? entry.name
        : typeof entry.model === "string" ? entry.model : "";
      return value.trim() ? [value.trim()] : [];
    }));
    if (!ids.length) throw new Error("Ollama Cloud returned no hosted models");

    const metadataPromise = this.metadata.getOrRefresh();
    const hydrated = await mapConcurrent(ids, 4, async (id) => {
      const fallback = SNAPSHOT_BY_ID.get(id);
      try {
        const show = await this.fetchImpl(OLLAMA_ENDPOINTS.model, {
          method: "POST",
          headers,
          body: JSON.stringify({ model: id, verbose: true }),
          signal,
        });
        const metadata = (await metadataPromise).models[id];
        if (!show.ok) return modelFromSnapshot(fallback ?? unknownSnapshot(id), metadata);
        return modelFromShow(id, await show.json() as ShowPayload, fallback, metadata);
      } catch (error) {
        if (signal?.aborted) throw error;
        const metadata = (await metadataPromise).models[id];
        return modelFromSnapshot(fallback ?? unknownSnapshot(id), metadata);
      }
    });

    this.models = orderModels(hydrated);
    this.refreshedAt = Date.now();
    await this.cache.update(this.cacheKey, this.models);
    return [...this.models];
  }
}

export function modelFromShow(
  id: string,
  show: ShowPayload,
  fallback: SnapshotModel = SNAPSHOT_BY_ID.get(id) ?? unknownSnapshot(id),
  metadata?: ModelsDevModelMetadata,
): CloudModel {
  const hasVerifiedFallback = SNAPSHOT_BY_ID.has(id);
  const capabilityNames = Array.isArray(show.capabilities)
    ? show.capabilities.filter((value): value is string => typeof value === "string")
    : hasVerifiedFallback
      ? fallback.capabilities.split(" ")
      : capabilitiesToNames(metadata) ?? fallback.capabilities.split(" ");
  // Ollama's details.family is the low-level architecture identifier
  // (for example "gptoss" or "minimax-m3"), while VS Code and the
  // thinking-option resolver need a stable product family.
  const family = inferFamily(id);
  const liveContextLength = findContextLength(show.model_info);
  // The hosted limit can change independently of the bundled snapshot.
  const contextLength = liveContextLength ?? (hasVerifiedFallback
    ? fallback.contextLength
    : metadata?.contextLength ?? fallback.contextLength);
  const maxOutputTokens = hasVerifiedFallback
    ? fallback.maxOutputTokens
    : metadata?.maxOutputTokens ?? fallback.maxOutputTokens;
  return {
    id,
    name: humanizeModelId(id),
    family,
    version: inferVersion(id),
    contextLength,
    maxOutputTokens: Math.min(maxOutputTokens, contextLength),
    parameterSize: nonEmpty(show.details?.parameter_size),
    quantization: nonEmpty(show.details?.quantization_level),
    capabilities: capabilitiesFrom(capabilityNames),
    ...(metadata?.reasoningOptions?.length ? { reasoningOptions: metadata.reasoningOptions } : {}),
    retirementDate: fallback.retirementDate,
  };
}

export function findContextLength(info: Record<string, unknown> | undefined): number | undefined {
  if (!info) return undefined;
  const architecture = info["general.architecture"];
  const architectureContext = typeof architecture === "string" ? info[`${architecture}.context_length`] : undefined;
  if (validTokenCount(architectureContext)) return architectureContext;
  for (const [key, value] of Object.entries(info)) {
    if (key.endsWith(".context_length") && validTokenCount(value)) return value;
  }
  return undefined;
}

export function humanizeModelId(id: string): string {
  const words: Record<string, string> = {
    deepseek: "DeepSeek",
    flash: "Flash",
    gemma: "Gemma",
    gemma4: "Gemma 4",
    glm: "GLM",
    gpt: "GPT",
    kimi: "Kimi",
    minimax: "MiniMax",
    mistral: "Mistral",
    mimo: "MiMo",
    nemotron: "Nemotron",
    oss: "OSS",
    pro: "Pro",
    qwen: "Qwen",
    "qwen3.5": "Qwen 3.5",
    super: "Super",
    ultra: "Ultra",
  };
  return id
    .split(/[-:]/)
    .map((part) => words[part.toLowerCase()] ?? (/^\d/.test(part) ? part.toUpperCase() : capitalize(part)))
    .join(" ");
}

function modelFromSnapshot(model: SnapshotModel, metadata?: ModelsDevModelMetadata): CloudModel {
  const hasVerifiedFallback = SNAPSHOT_BY_ID.has(model.id);
  const contextLength = hasVerifiedFallback
    ? model.contextLength
    : metadata?.contextLength ?? model.contextLength;
  const maxOutputTokens = hasVerifiedFallback
    ? model.maxOutputTokens
    : metadata?.maxOutputTokens ?? model.maxOutputTokens;
  return {
    id: model.id,
    name: humanizeModelId(model.id),
    family: inferFamily(model.id),
    version: inferVersion(model.id),
    contextLength,
    maxOutputTokens: Math.min(maxOutputTokens, contextLength),
    capabilities: hasVerifiedFallback || !metadata
      ? capabilitiesFrom(model.capabilities.split(" "))
      : capabilitiesFromMetadata(metadata),
    ...(metadata?.reasoningOptions?.length ? { reasoningOptions: metadata.reasoningOptions } : {}),
    retirementDate: model.retirementDate,
  };
}

function capabilitiesFromMetadata(metadata: ModelsDevModelMetadata): ModelCapabilities {
  return {
    imageInput: metadata.imageInput === true,
    toolCalling: metadata.toolCalling === true,
    thinking: metadata.thinking === true,
  };
}

function capabilitiesToNames(metadata: ModelsDevModelMetadata | undefined): string[] | undefined {
  if (!metadata) return undefined;
  const names = [
    metadata.imageInput ? "vision" : undefined,
    metadata.toolCalling ? "tools" : undefined,
    metadata.thinking ? "thinking" : undefined,
  ].filter((value): value is string => value !== undefined);
  return names.length ? names : ["completion"];
}

function parseCachedModels(value: unknown): CloudModel[] | undefined {
  if (!Array.isArray(value) || !value.length) return undefined;
  const models = value.filter(isCloudModel);
  return models.length === value.length ? models : undefined;
}

function isCloudModel(value: unknown): value is CloudModel {
  if (!value || typeof value !== "object") return false;
  const model = value as Partial<CloudModel>;
  return typeof model.id === "string"
    && typeof model.name === "string"
    && typeof model.family === "string"
    && validTokenCount(model.contextLength)
    && validTokenCount(model.maxOutputTokens)
    && typeof model.capabilities?.imageInput === "boolean"
    && typeof model.capabilities.toolCalling === "boolean"
    && typeof model.capabilities.thinking === "boolean"
    && (model.reasoningOptions === undefined || isStringArray(model.reasoningOptions));
}

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}

function capabilitiesFrom(values: readonly string[]): ModelCapabilities {
  const names = new Set(values.map((value) => value.toLowerCase()));
  return {
    imageInput: names.has("vision"),
    toolCalling: names.has("tools"),
    thinking: names.has("thinking"),
  };
}

function inferFamily(id: string): string {
  if (id.startsWith("gpt-oss")) return "gpt-oss";
  if (id.startsWith("deepseek")) return "deepseek";
  if (id.startsWith("minimax")) return "minimax";
  if (id.startsWith("nemotron")) return "nemotron";
  if (id.startsWith("mistral")) return "mistral";
  if (id.startsWith("qwen")) return "qwen";
  if (id.startsWith("gemma")) return "gemma";
  if (id.startsWith("kimi")) return "kimi";
  if (id.startsWith("glm")) return "glm";
  if (id.startsWith("muse")) return "muse-spark";
  return id.split(/[-:]/)[0] || "ollama-cloud";
}

function inferVersion(id: string): string {
  return id.match(/\d+(?:\.\d+)*/)?.[0] ?? "cloud";
}

function unknownSnapshot(id: string): SnapshotModel {
  return {
    id,
    contextLength: 32768,
    maxOutputTokens: 32768,
    capabilities: "completion",
  };
}

function orderModels(models: readonly CloudModel[]): CloudModel[] {
  const rank = new Map(SNAPSHOT.map((model, index) => [model.id, index]));
  return [...models].sort((left, right) =>
    (rank.get(left.id) ?? Number.MAX_SAFE_INTEGER) - (rank.get(right.id) ?? Number.MAX_SAFE_INTEGER)
      || left.id.localeCompare(right.id),
  );
}

async function mapConcurrent<T, U>(
  values: readonly T[],
  limit: number,
  mapper: (value: T) => Promise<U>,
): Promise<U[]> {
  const output = new Array<U>(values.length);
  let next = 0;
  async function worker(): Promise<void> {
    while (next < values.length) {
      const index = next++;
      output[index] = await mapper(values[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, values.length) }, () => worker()));
  return output;
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}

function validTokenCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function nonEmpty(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function capitalize(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}
