# Models and accounting

## Live metadata

The extension discovers the catalog available to the configured account and enriches each entry with authenticated `/api/show` metadata. Live responses provide the context window, architecture, parameter size, quantization, and capabilities used by Copilot Chat. A bundled snapshot keeps model selection useful during transient metadata failures.

Authenticated `/api/tags` and `/api/show` metadata remains authoritative. Fields those endpoints omit are enriched from the canonical `ollama-cloud` provider in a six-hour models.dev snapshot stored in VS Code `globalState`. Stale metadata is returned immediately while refresh runs and remains available during models.dev outages.

The fallback snapshot was last updated on 2026-12-16:

| Model | Context | Images | Tools | Thinking |
| --- | ---: | :---: | :---: | :---: |
| Hy4 | 1.049M | Yes | Yes | Off / High |
| Inkling 2 Small | 1.049M | Yes | Yes | On / Off |
| MiniMax M3.1 Flash | 1.000M | Yes | Yes | Default / Low / Medium / High / Max |
| Muse Spark Open | 1.049M | Yes | Yes | Off / Low / Medium / High / Max |
| Beam | 1.049M | No | Yes | Low / Medium / High / Max |
| Ergo | 1.049M | No | Yes | Off / Low / Medium / High / Max |
| GLM 5.3 | 1.049M | No | Yes | Low / High / Max |
| GLM 5.3 Flash | 1.049M | Yes | Yes | Low / High / Max |
| GLM 5.4 | 1.049M | Yes | Yes | Low / High / Max |
| DeepSeek V4.1 Flash | 1.049M | Yes | Yes | Off / High / Max |
| DeepSeek V4.1 Flash 1017 | 1.049M | Yes | Yes | Off / High / Max |
| DeepSeek V4.1 Flash 1214 | 1.049M | Yes | Yes | Off / High / Max |
| Kimi K3 | 1.049M | Yes | Yes | Off / Low / High / Max |
| Kimi K3.1 Pro | 1.049M | Yes | Yes | On / Off |
| MiMo V2.6 Flash | 1.049M | Yes | Yes | Low / Medium / High / Max |
| MiMo V2.6 Pro | 1.049M | Yes | Yes | Low / Medium / High / Max |
| Kimi K2.7 Code | 262K | Yes | Yes | On / Off |
| Kimi K2.6 | 262K | Yes | Yes | On / Off |
| GLM 5.2 | 1.049M | No | Yes | Off / High / Max |
| MiniMax M3 | 512K | Yes | Yes | Default / Low / Medium / High / Max |
| Nemotron 3 Ultra | 262K | No | Yes | On / Off |
| DeepSeek V4 Pro 0813 | 1.049M | No | Yes | Off / High / Max |
| Gemma 4 31B | 262K | Yes | Yes | On / Off |
| Nemotron 3 Super | 262K | No | Yes | On / Off |
| Mistral Large 4 | 1.049M | Yes | Yes | On / Off |
| GPT-OSS 120B | 131K | No | Yes | Low / Medium / High |
| GPT-OSS 20B | 131K | No | Yes | Low / Medium / High |

Live catalog and `/api/show` results remain authoritative when they differ from this snapshot. Kimi K2.5 and MiniMax M2.5 were removed after their 2026-07-31 retirement. DeepSeek V4 Flash 0731, GLM 5.1, and Qwen 3.5 397B were removed ahead of their 2026-09-25 retirement; the recommended replacements are DeepSeek V4.1 Flash for DeepSeek, GLM 5.3 for GLM, and GLM 5.3 Flash or DeepSeek V4.1 Flash for Qwen. MiniMax M2.7, Mistral Large 3 675B, and Nemotron 3 Nano 30B were removed after their 2026-11-09 retirement; the recommended replacements are MiniMax M3 or M3.1 Flash for MiniMax and Mistral Large 4 for Mistral. The untagged `deepseek-v4-pro` and `deepseek-v4-flash` aliases also remain absent because they no longer appear in `/api/tags`. Muse Spark Open, Beam, the tagged 2026-10-17 DeepSeek V4.1 Flash retrain, and MiniMax M3.1 Flash joined the snapshot from live `/api/show` results. Hy4, Inkling 2 Small, Kimi K3.1 Pro, and the MiMo V2.6 pair joined from live `/api/show` results on 2026-11-25. Ergo (Amazon's open-weights agentic model), GLM 5.4 (Z.ai's Loop Transformer flagship), and the 2026-12-14 DeepSeek V4.1 Flash 1214 retrain joined on 2026-12-16. Every snapshot model now carries a live limit-probe output ceiling; the 2026-12-16 resync also corrected stale ceilings for Hy4, Inkling 2 Small, MiniMax M3.1 Flash, Kimi K3.1 Pro, both MiMo V2.6 variants, and DeepSeek V4 Pro 0813. The hosted `clef` route stays unlisted because it is a decision model whose chat requests return `400`: it only supports the `/v1/systemone` endpoint.

Kimi K3 currently requires an Ollama Pro or Max subscription and consumes extra usage credits. See [Kimi K3 on Ollama](https://ollama.com/library/kimi-k3).

## Thinking

The picker exposes a shared **Reasoning Effort** control for model IDs verified against Ollama Cloud. A tag that is not listed verbatim inherits the profile verified for its family (the id before the first `:`), so a newly published tag of a known family keeps its picker; families without a verified profile stay model-managed. GPT-OSS supports `low`, `medium`, and `high` and cannot disable thinking. Kimi K3 supports Off plus `low`, `high`, and `max`; its `medium` value behaves as a low-effort alias and is intentionally omitted. GLM 5.2 supports Off, High, and Max; its `low` and `medium` values alias High. GLM 5.3, GLM 5.3 Flash, and GLM 5.4 support Low, High, and Max and cannot disable thinking. DeepSeek V4 supports Off, High, and Max. Hy4 supports Off and High. Ergo supports Off, Low, Medium, High, and Max. MiMo V2.6 supports Low, Medium, High, and Max.

Kimi K2.6/K2.7 Code, Gemma 4, Kimi K3.1 Pro, Inkling 2 Small, and Nemotron 3 expose On/Off and default On. Live requests verified that `think: false` suppresses their trace, while their string effort values did not establish distinct ordered levels. Ordered controls default High. MiniMax M3 exposes Default, Low, Medium, High, and Max: High is selected initially, while an explicit Default omits `think` and restores the model's adaptive behavior. Its `think: false` request still returns a trace, so Off is intentionally unavailable. MiniMax M3.1 Flash reuses the same profile, including the intentionally unavailable Off, and live requests accepted every effort string. Mistral Large 3 exposes no thinking control because none of the native values produced a trace. A broad `/api/show` `thinking` capability does not grant controls to an unknown or newly discovered model. See [Ollama thinking](https://docs.ollama.com/capabilities/thinking), [DeepSeek V4 Pro](https://ollama.com/library/deepseek-v4-pro), [MiniMax M3](https://ollama.com/library/minimax-m3), and [Kimi K3](https://ollama.com/library/kimi-k3).

Thinking, visible output, and tool calls all consume the generated-token allowance. The provider reserves output space inside the model's single context budget, reports `done_reason: length` as an actionable error, and never treats an Ollama stream that ends without `done: true` as a successful response.

## Pricing and token accounting

Ollama publishes input, cached-input, and output rates per million tokens for every cloud model on its [pricing page](https://ollama.com/pricing). The extension bundles those rates as model picker metadata: the tooltip shows the published rates and picker fields carry integer-cent `inputCost`, `outputCost`, and `cacheCost` values. Models without a published rate keep a subscription-credit label. Rates are display metadata and never alter requests.

| Model | In $/1M | Cached $/1M | Out $/1M |
| --- | ---: | ---: | ---: |
| Beam | 0.125 | 0.015 | 0.40 |
| DeepSeek V4.1 Flash | 0.15 | 0.003 | 0.60 |
| DeepSeek V4 Pro | 0.66 | 0.022 | 1.98 |
| Ergo | 1.10 | 0.033 | 3.30 |
| Gemma 4 | 0.14 | 0.05 | 0.40 |
| GLM 5.2 | 1.40 | 0.26 | 4.40 |
| GLM 5.3 | 1.40 | 0.26 | 4.40 |
| GLM 5.3 Flash | 0.15 | 0.03 | 0.50 |
| GLM 5.4 | 1.40 | 0.26 | 4.40 |
| GPT-OSS 120B | 0.15 | 0.014 | 0.60 |
| GPT-OSS 20B | 0.07 | 0.035 | 0.30 |
| Kimi K2.6 | 0.95 | 0.16 | 4.00 |
| Kimi K2.7 Code | 0.95 | 0.19 | 4.00 |
| Kimi K3 | 3.00 | 0.30 | 15.00 |
| Kimi K3.1 Pro | 2.00 | 0.20 | 10.00 |
| MiMo V2.6 Flash | 0.14 | 0.0028 | 0.28 |
| MiMo V2.6 Pro | 0.435 | 0.0036 | 0.87 |
| MiniMax M3 | 0.60 | 0.12 | 2.40 |
| MiniMax M3.1 Flash | 0.15 | 0.015 | 0.60 |
| Mistral Large 4 | 0.70 | 0.07 | 2.10 |
| Muse Spark Open | 1.25 | 0.15 | 4.25 |
| Nemotron 3 Super | 0.015 | 0.015 | 0.60 |
| Nemotron 3 Ultra | 0.10 | 0.10 | 3.00 |
| Hy4 | 0.834 | 0.042 | 2.501 |
| Inkling 2 Small | 0.30 | 0.03 | 1.00 |

Family rows cover unlisted tags, while tag-specific GPT-OSS rows apply only to those tags, and the picker never invents rates for unknown models. DeepSeek V4 Pro and DeepSeek V4.1 Flash publish off-peak rates, applying outside 12:00–18:00 UTC on weekdays and all day on weekends; each model's primary published row is the peak rate, exactly double, and the picker always shows the off-peak rates. See [Ollama pricing](https://ollama.com/pricing).

Every successfully completed inference reports usage to Copilot Chat. The extension uses Ollama's exact `prompt_eval_count` and `eval_count` when available, preserves counts delivered on separate stream events, and estimates only a missing value from the request and generated output. This prevents VS Code from replacing unknown usage with zero. Locally estimated values are labeled in the usage picker and remain separate from the five-hour and weekly account-utilization percentages, which measure subscription capacity.

## Context window size

Each model entry exposes a Context Window control in the Copilot Chat model
picker (`src/models/options.ts`). The options are Auto (the default), fixed
64K, 128K, and 200K tiers that fit below the model's registered input limit
(context minus the configured maximum output), and Maximum. Auto and Maximum
keep the default behavior.

A specific tier acts as a local upper limit: the selection is stored per model
by VS Code, never exceeds the model's registered input limit, and when the
converted messages exceed the selected tier the oldest conversation turns are
trimmed before the request is planned (`src/provider/history-trim.ts`). The
first message, the current turn, and tool-call/result adjacency are always
preserved, and models without a fitting tier keep their picker unchanged.

### Context indicator compatibility

Auto uses the model's registered input budget. The context indicator shows that
input budget plus the response reserve; a numeric context tier replaces only
the input budget. Auto is stored as `"auto"`, because VS Code interprets numeric
zero as a zero-token input window. If an existing chat still shows only the
output limit after upgrading, select Auto again in its Context Window control
to replace a saved zero selection.

Context Window uses the dedicated tokens group so it remains visible beside
reasoning controls. VS Code renders only one enum property per group.

## Copilot SDK sessions

The **Copilot** session runtime uses a separate model-discovery path from
ordinary **Local** chat. Its BYOK bridge discovers effort options specifically
from `configurationSchema.properties.reasoningEffort`. Keep that property
separate from Context Window and other controls, with the model's supported
values and a default from that list.

In VS Code 1.141, the SDK picker further restricts efforts to `none`, `minimal`,
`low`, `medium`, `high`, `xhigh`, `max`, and `ultra`. Each model exposes only the
intersection with its own supported list. The extension continues translating
selected efforts to the provider's native request fields.

Ollama's native `off`, `on`, and `default` choices remain available in Local
chat, but the SDK picker filters them out. Toggle-only models therefore have
no SDK Thinking Level control. Use Local chat for those choices and the
extension's Context Window control; the SDK picker exposes neither control.

After installing an extension update, restart VS Code or reload every open
window so the shared BYOK bridge receives fresh model metadata.

References: [VS Code BYOK discovery](https://github.com/microsoft/vscode/blob/2a59476c9bfcb90b3ddc372c36762471b7dfad1c/src/vs/workbench/contrib/chat/browser/agentSessions/agentHost/agentHostByokLmHandler.ts),
[SDK Thinking Level filtering](https://github.com/microsoft/vscode/blob/2a59476c9bfcb90b3ddc372c36762471b7dfad1c/src/vs/platform/agentHost/node/copilot/copilotAgent.ts#L2757),
and [accepted agent-host effort tiers](https://github.com/microsoft/vscode/blob/2a59476c9bfcb90b3ddc372c36762471b7dfad1c/src/vs/platform/agentHost/common/reasoningEffort.ts).
