# Agent 工具接入矩阵（模型统一 deepseek-v4.1-flash / opencode-go）

| 工具 | 可接入 | 方法 | 备注 |
|---|---|---|---|
| opencode | ✓ | `opencode run -m opencode-go/deepseek-v4.1-flash` | 原生 |
| Claude Code | ✓ | `ANTHROPIC_BASE_URL=https://opencode.ai/zen/go` + oc_sk key + `--model deepseek-v4.1-flash[1m]` | 有 unrecognized_model 警告但可用 |
| Codex (lyco-codex) | ✓ | base_url `https://opencode.ai/zen/go/v1`, wire_api=responses, header `x-opencode-session` | |
| dsh / DeepSeek Harness | ✓ | 自定义 DSH_HOME profile：provider openai-completions → zen/go/v1，模型 id 不带前缀 | 需 x-opencode-session 时用 curl 验证过 |
| goose | ✗ | openai 兼容 route 缺 x-opencode-session，且无法配置自定义 header | |
| qodercli / kiro-cli / codearts / trae / zed / continue | ✗ | 要么没有无头模式，要么模型/供应商不可配到 opencode-go | |

结论：同一模型真正可比的是 4 条工具链（opencode / Claude Code / Codex / dsh）。

## 第三批（已安装）
npm 包名：gemini=@google/gemini-cli, copilot=@github/copilot, kimi=@moonshot-ai/kimi-code,
codebuddy=@tencent-ai/codebuddy-code, wb/workbuddy=@workbuddy/cli, hermes=hermes-agent,
openclaw=openclaw, oh-my-pi=oh-my-pi, pi=@earendil-works/pi-coding-agent, minimax=minimax-cli
安装位置：~/.local/npm-global（用户级，无需 sudo；PATH 需包含 ~/.local/npm-global/bin）
- zerostack：内置 opencode-go provider ✓（--provider opencode-go --model deepseek-v4.1-flash，OPENCODE_API_KEY）
- lyco：Codex 派生 CLI ✓（同 Codex 配置方式）
- 已派发：l01 (lyco), z01 (zerostack)

## 逐个接入验证（deepseek-v4.1-flash / opencode-go）
| CLI | 结果 | 做法 |
|---|---|---|
| pi | ✓ 可用（含工具调用） | `pi -p --provider opencode-go --model deepseek-v4.1-flash --api-key <oc_sk>` |
| kimi | ✗ fetch failed（真实供应商同样失败） | 已配 opencode-go provider，CLI 自身网络问题 |
| minimax | ✓ 经本地 relay | `-u http://127.0.0.1:8099/v1 -m deepseek-v4.1-flash`, MINIMAX_API_KEY=<entry token> |
| copilot | ✓ 经本地 relay | COPILOT_PROVIDER_BASE_URL=http://127.0.0.1:8099/v1, COPILOT_PROVIDER_API_KEY=<entry token> |
| gemini | ✗ 认证方式不兼容 | GOOGLE_GEMINI_BASE_URL 可改，但 auth 报 Invalid auth method |
| workbuddy | ✗ CLI 报错（flag 冲突） | |
| hermes | ~ 首次运行需下载 runtime，耗时 | |
| oh-my-pi | ✗ 包自身语法错误（TS 未编译） | |
| codebuddy | 需登录 | |

## 本地 opencode-go relay
- 代码：relay/server.ts（bun，转发 https://opencode.ai/zen/go，自动注入 x-opencode-session，客户端用 RELAY_TOKEN 鉴权）
- 本地已验证：127.0.0.1:8099 /v1/chat/completions 200，/v1/models 200，无鉴权 401
- 公开主机名：ocgo-relay.lilyco42.top 已加 CNAME → lilyco42-services 隧道（cloudflared 专用连接器已跑起来）
- 待解决：公网 HTTPS 暂时连不上（TLS unexpected eof，疑似边缘证书尚未签发/生效），本地 relay 与隧道连接均正常

## 本地 relay 后的接入结果
- copilot ✓（COPILOT_PROVIDER_BASE_URL=http://127.0.0.1:8099/v1, API_KEY=<entry token>, wire=completions；工具调用已验证）
- minimax ✓（-u http://127.0.0.1:8099/v1 -m deepseek-v4.1-flash, MINIMAX_API_KEY=<entry token>；工具调用已验证）
- gemini ✗ 认证方式选择无法通过环境变量指定（Invalid auth method selected）
- hermes ✗ 其 Python runtime 依赖解析失败（setuptools==84.1.0 被 exclude-newer 过滤）
- oh-my-pi ✗ 包自身 TS 语法错误
- workbuddy ✗ CLI 启动即 flag 冲突报错
- kimi ✗ fetch failed（真实供应商同样失败，CLI 自身网络问题）
- agy ✗ 只能用它自己的 Google/Claude 模型目录
- qoder ✗ 自定义模型需在登录界面配置
- lyco / zerostack / pi / dsh / codex / claude / opencode ✓
- gemini 补充：已通过 ~/.gemini/settings.json 设 selectedType=gemini-api-key，并用 GOOGLE_GEMINI_BASE_URL 指向 relay；但 gemini CLI 走 Google 原生 /v1beta 协议，zen/go 只有 OpenAI 兼容 /v1 接口（v1beta 404），协议不匹配 → 无法接入
- 公网 relay 已验证可用：https://ocgo-relay.lilyco42.top（无鉴权 401，带 entry token 的 /v1/models 与 /v1/chat/completions 均 200）
  注意：本机 DNS 被代理 fake-IP 接管时解析成 198.18.x.x 会 TLS 失败；用真实 Cloudflare 边缘 IP 或代理直连正常
