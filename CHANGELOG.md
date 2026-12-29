# Changelog

## 2.1.11

### Patch Changes

- 5eddf00: Point repository, support, and documentation links at the new `copilot-chat-userland/ollama-cloud` home. The Marketplace extension ID is unchanged.

## 2.1.10

### Patch Changes

- 1e1a230: Resync the bundled Ollama Cloud snapshot with the 2026-12-16 hosted catalog: add Amazon Ergo, GLM 5.4, and the DeepSeek V4.1 Flash 1214 retrain with their live limit-probe ceilings, and correct stale output ceilings for Hy4, Inkling 2 Small, MiniMax M3.1 Flash, both MiMo V2.6 variants, and DeepSeek V4 Pro 0813. Published pricing for Beam, Ergo, and GLM 5.4 is now included.

## 2.1.9

### Patch Changes

- 695787c: Keep thinking in one bubble and retry transient failures
  
  - Thinking parts now carry a stable request-scoped segment id, so streamed reasoning stays in one bubble instead of splitting per delta.
  - Transient 429/502/503/504 and connection failures before streaming are retried with bounded backoff, and request bodies no longer carry lone UTF-16 surrogates.
  - The response reader always releases and cancels the stream on failure, and the picker shows cached-input prices.
  
  Shared provider plumbing now comes from the copilot-chat-kit submodule, so fixes land in every Copilot Chat provider extension at once.
- a791332: Resync the Ollama Cloud model catalog with the hosted lineup as of 2026-11-25. Hy4, Inkling 2 Small, Kimi K3.1 Pro, and the MiMo V2.6 Flash and Pro pair join the picker with live-verified context windows, capabilities, thinking controls, and published pricing. MiniMax M2.7, Mistral Large 3 675B, and Nemotron 3 Nano 30B are removed following their 2026-11-09 retirement, and the persisted catalog cache key is bumped so stale snapshots no longer list them.

## 2.1.8

### Patch Changes

- 70264ab: Update the published Mistral Large 4 rate to $0.70 input / $2.10 output per million tokens.
- 70264ab: Announce the 2026-11-09 retirement of MiniMax M2.7, Mistral Large 3 675B, and Nemotron 3 Nano 30B in each model's picker tooltip. The models still serve until then and remain selectable.

## 2.1.7

### Patch Changes

- 5a6447a: Keep tool-result images in native image fields instead of serializing base64 into prompt text, reject oversized requests before sending, and explain how to recover from context-window errors.
- eac2cfe: Repair whitespace and functions-namespace formatting only against advertised tool names, remind models to use the current tool list, and validate complete tool-call batches before forwarding them. Keep credential aliases scoped to the current request and report rejected-name structure without exposing tool names.

## 2.1.6

### Patch Changes

- b921292: Add MiniMax M3.1 Flash to the bundled cloud model snapshot with live-verified
  thinking, vision, and tool capabilities plus its published pricing rates, and
  list every Muse Spark Open rate in the picker docs.

## 2.1.5

### Patch Changes

- b4fff2a: Map aborted requests to a friendly "Request cancelled or timed out" message in
  shared error formatting instead of surfacing the raw AbortError text.

## 2.1.4

### Patch Changes

- af084ec: Add deepseek-v4.1-flash:1017 to the bundled Ollama Cloud model snapshot with probed ceilings and verified thinking profile.

## 2.1.3

### Patch Changes

- 8215d1f: Add muse-spark-open and beam to the bundled Ollama Cloud model snapshot; clef:27b stays out of the chat catalog as a decision-only model.

## 2.1.2

### Patch Changes

- a45d1a2: Add the published Ollama Cloud rate for the muse-spark-open model to the picker.

## 2.1.1

### Patch Changes

- 0e54a26: Document Copilot SDK reasoning controls and their supported effort tiers, and add regression coverage for discovery and native request translation. Existing provider request behavior is preserved.

## 2.1.0

### Minor Changes

- 91defde: Surface allowance balance, purchased credits, monthly quota windows, and allowance renewal dates from the documented Ollama Cloud /api/balance endpoint in the usage status bar, tooltip, and Show Subscription Usage view. Balance fetches enrich the existing usage data and degrade gracefully when the endpoint is unavailable.
- 91defde: Derive thinking pickers for newly hosted models from models.dev reasoning options instead of requiring a hand-verified profile. Toggle-only models get an on/off picker, effort grades map onto low/medium/high/max (xhigh and ultra fold into max), and models verified to leak a reasoning trace when thinking is disabled (gpt-oss family, minimax-m2.7) stay model-managed.
- 91defde: Throttle automatic post-request subscription usage refreshes to once every five minutes per credential, so agent sessions with many requests no longer hammer the usage endpoint. Manual refreshes from Show Subscription Usage remain immediate.
- 91defde: Add an Ollama Cloud Web Fetch language model tool. Models can now read public web pages through the same Ollama Cloud credential as web search, with 3000-character slices, offset/full pagination for long pages, first-call link listings, and failure diagnostics that suggest next steps.
- 91defde: Cache Ollama Cloud web tool results for the session: repeated searches and page reads within 24 hours cost 0 API calls (failed fetches are retried after 15 minutes; auth, rate-limit, server, and transport failures are never cached), search results gain [truncated]/[complete] markers with an expand input that reads a result in full from the cached search, and both tools report live vs cached provenance.

### Patch Changes

- 91defde: Resync bundled Ollama Cloud snapshot metadata with the live catalog.

## 2.0.0

### Major Changes

- 3ae56c6: Replace stable entry IDs with group-name native entries

  Provider entries now use only a VS Code-owned API key; the entry's group name is its label. Credentials, catalogs, usage, and web-search capabilities are scoped by a one-way fingerprint of the key, and model IDs are the raw hosted IDs because the host namespaces them per group.

  - Add an Ollama Cloud entry with just an API key (no Stable entry ID field).
  - Remove the Select/Forget/Restore entry commands and the `managementEntry` and `inlineSuggestionsEntry` settings; management, inline suggestions, and the web-search tool use the active (most recently provisioned) key.
  - Recreate existing entries with the new single-field flow after upgrading; old entry IDs are not migrated.

## 1.0.1

### Patch Changes

- e1902e6: Add a thinking picker for Mistral Large 4

  Live probes (2026-09-09 against ollama.com) confirmed `mistral-large-4` advertises thinking in `/api/show` and accepts native `think` values `low`/`true`/`false`, while the older `mistral-large-3:675b` has no thinking capability and correctly stays model-managed. `mistral-large-4` now gets the standard Off/On control.

  Also re-verified against the native `think` field (not the OpenAI-compat surface): it only accepts `low|medium|high|max|true|false` — the permissive `xhigh/none/minimal/ultra` values seen on `/v1/chat/completions` are rejected natively, so existing gpt-oss and MiniMax M3 profiles remain unchanged.

## 1.0.0

### Major Changes

- 9adb93d: Use native model-provider entries as the only API-key source. Require a stable entryId, preserve model selections across key rotation, isolate credential generations, and add explicit entry selection for management and inline suggestions. Keep minimal observation history and support forgetting in-memory entry bindings.

  Add entryId to existing entries and reselect models after upgrading. Command-managed keys and older usage fallback are removed. Keep the existing NDJSON streaming and request-bound web-search capabilities.

  Accept the current usage endpoint's request-activity payload and explicitly display unavailable quota limits instead of failing a valid usage refresh.

  Normalize GPT-OSS Harmony channel suffixes only against the tool names advertised for the originating request.

- 7708ba1: Keep forgotten native entries blocked across restarts until explicit Restore Native Entry. Bind model handles and web-search capabilities to entry generations so restoring or rotating back to the same key cannot revive stale access.

## 0.5.6

### Patch Changes

- 91171be: Update Mistral Large 4 published pricing to the halved current rates (In $0.68, Cached $0.07, Out $2.09 per 1M tokens)

## 0.5.5

### Patch Changes

- 5209d17: Add Mistral Large 4 to the bundled cloud model snapshot and picker pricing.

  The live `/api/tags` catalog added `mistral-large-4` on 2026-10-06; the
  snapshot now carries it with its live-verified 1M context window and
  vision/tools/thinking capabilities. Its published rates ($1.36 in / $0.14
  cached / $4.18 out per 1M tokens) replace the subscription-credit label in
  the model picker. The model ships without a thinking-effort control until
  its native values are live-verified, matching the Mistral Large 3
  precedent.

## 0.5.4

### Patch Changes

- 87c0905: Give a newly published tag of a verified model family that family's thinking profile, so the reasoning picker keeps working for new tags without a catalog resync.

## 0.5.3

### Patch Changes

- a232153: Add the published picker pricing for DeepSeek V4.1 Flash ($0.15 in / $0.003 cached / $0.60 out per 1M tokens), previously shown as a subscription-credit label, and refresh the DeepSeek peak-pricing framing: Ollama now publishes off-peak rates for both DeepSeek models (all time outside 12:00–18:00 UTC on weekdays plus all day on weekends), with DeepSeek V4 Pro's primary rate doubled.

## 0.5.2

### Patch Changes

- 7f93e2b: Remove DeepSeek V4 Flash 0731, GLM 5.1, and Qwen 3.5 397B ahead of their September 25, 2026 Ollama Cloud retirement, and point inline-completion guidance to GLM 5.2.

## 0.5.1

### Patch Changes

- 6a626a8: Add DeepSeek V4.1 Flash to the cloud model snapshot, thinking-effort profile, and documentation.

## 0.5.0

### Minor Changes

- af47484: Adds a Context Window picker control (Auto, 64K, 128K, 200K, Maximum) that caps how much conversation history each request sends, clamped to the model's registered input limit.

### Patch Changes

- af47484: Prefer the architecture-specific context field from live `/api/show` metadata and treat that live value as authoritative, including model-side context reductions and expansions.
- af47484: Fix Auto context size being interpreted as zero input tokens by VS Code, collapsing the context indicator to the output reserve and triggering premature compaction.

## 0.4.0

### Minor Changes

- 4b036c9: Add experimental, opt-in inline code suggestions (ghost text) powered by Ollama Cloud with the native `think: false` request field. Enable with `ollamaCloudCopilot.inlineSuggestions` and choose the model (`inlineSuggestionsModel`, default `gemma4:31b`; live-measured zero reasoning and 751ms total). A new **Ollama Cloud: Set Inline Suggestions Model** command (also in the Manage menu) lists compatible models ordered cheap-and-fast first with measured badges and narration warnings; a custom model id remains enterable. Debounce, timeout, token budget, and context windows are configurable. Surrounding code fences are stripped from suggestions, the Copilot Chat prompt box is excluded unless separately enabled, and document context is never logged.

## 0.3.4

### Patch Changes

- a5a6f60: Resync the pre-authentication cloud catalog with the hosted Ollama Cloud model list: remove retired Kimi K2.5 and MiniMax M2.5, drop the untagged DeepSeek V4 aliases that left `/api/tags`, and correct GLM 5.2, GLM 5.3 Flash, and Nemotron 3 Nano context metadata from live `/api/show`. Adds published per-model input, cached-input, and output pricing metadata to the model picker.

## 0.3.3

### Patch Changes

- 463a8a5: Refresh the pre-authentication cloud catalog: add Kimi K2.5 and MiniMax M2.5, correct Kimi K3, Qwen3.5, MiniMax M2.7, MiniMax M3, Gemma4, GLM-5.2, and Nemotron output/context limits, and add thinking-effort controls for the new models.

## 0.3.2

### Patch Changes

- c7891ec: Add current GLM 5.3 and GLM 5.3 Flash metadata, capabilities, and thinking-effort controls to the pre-authentication cloud catalog.

## 0.3.1

### Patch Changes

- 8fd6159: Replace the retiring DeepSeek V4 Flash and Pro preview models with their stable Ollama Cloud model IDs.

## 0.3.0

### Minor Changes

- 92a1c57: Support multiple native Ollama Cloud provider entries with separately secured API keys, catalogs, usage snapshots, token calibration, and web-search routing.

## 0.2.0

### Minor Changes

- 28a6efc: Align the composer on Reasoning Effort while preserving exact native Ollama thinking profiles, and split total and stream-idle request timeouts.

### Patch Changes

- 28a6efc: Default ordered Ollama Cloud thinking controls to High while retaining exact per-model native choices and payloads.

## 0.1.12

### Patch Changes

- f50cebb: Cache and use the Models.dev `ollama-cloud` metadata snapshot to enrich newly discovered Ollama Cloud models while preserving live Ollama capabilities and verified native limits.

## 0.1.11

### Patch Changes

- 84a6531: Simplify streamed tool-call state handling and deduplicate VS Code acceptance-test collection without changing provider behavior.

## 0.1.10

### Patch Changes

- a5cdad0: Fix MiniMax M3 parallel tool calls when distinct call IDs reuse an upstream index.

## 0.1.9

### Patch Changes

- 98548ab: Fix MiniMax M3 native tool-call streaming when fragments omit upstream identities.

## 0.1.8

### Patch Changes

- 33eb890: Expose MiniMax M3's verified Default, Low, Medium, High, and Max thinking-effort choices while preserving the model's adaptive default.

## 0.1.7

### Patch Changes

- 2ce815c: Add an Ollama Cloud Web Search language-model tool for VS Code agent mode.

## 0.1.6

### Patch Changes

- 8ae9983: Refresh the bundled Ollama Cloud model metadata for the current DeepSeek V4 Pro variants.

## 0.1.5

### Patch Changes

- fed1307: Accumulate fragmented native Ollama tool calls before returning them to Copilot Chat.

## 0.1.4

### Patch Changes

- 6d3fa06: Keep Copilot's context indicator accurate when Ollama omits terminal token counts by preserving split native usage and estimating only missing values.

## 0.1.3

### Patch Changes

- ac86f06: Fix incomplete thinking streams, expose output-limit failures, close VS Code thinking sections correctly on every exit, enforce required tool calls, preserve native Ollama parallel tool-call history, and avoid treating image base64 as text tokens. The picker now uses exact live-verified controls, adding On/Off for GLM, Kimi K2.6/K2.7 Code, Gemma 4, and Nemotron while keeping MiniMax model-managed because Ollama Cloud ignores its disable value. Refresh the fallback catalog with DeepSeek V4 Flash Preview and stop inferring tool support for unknown models.
- ac86f06: Expose live-verified effort controls for Kimi K3, GLM 5.2, and DeepSeek V4 while keeping boolean and model-managed models on their correct control types.

## 0.1.2

### Patch Changes

- 5f12424: Refresh the bundled Ollama Cloud metadata with DeepSeek V4 Flash 0731 and remove the retired Kimi K2.5 and MiniMax M2.5 models.

## 0.1.1

### Patch Changes

- 1bfb138: Add Kimi K3 to the bundled Ollama Cloud model metadata snapshot with its 1M context window, vision, tool, and thinking capabilities.

## 0.1.0

### Minor Changes

- 63c6668: Add the initial Ollama Cloud language model provider for GitHub Copilot Chat,
  including dynamic model metadata, vision, tools, exact subscription usage,
  request token accounting, and thinking controls.

This project uses Changesets. Release entries are generated by the version
workflow.
