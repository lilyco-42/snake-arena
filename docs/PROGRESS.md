# PROGRESS

## 目标
同一模型 deepseek-v4.1-flash 在不同 agent / 工具链下完成同一个贪吃蛇任务（lilyco + lilyco-ui），
按 rubric 多维度打分（前端视觉由用户自评）。

## 2026-12-19
- 环境审计：cc-switch providers 在 ~/.cc-switch/cc-switch.db；PATH 上 CLI agent: claude, codex(lyco-codex 0.179.0), opencode, continue, qoder, trae, goose, zed
- 用户指令：模型供应商统一 opencode-go（deepseek-v4.1-flash）
- 接入验证：
  - opencode: `opencode-go/deepseek-v4.1-flash` 原生可用（含工具调用）✓
  - claude: ANTHROPIC_BASE_URL=https://opencode.ai/zen/go + oc_sk key，`--model deepseek-v4.1-flash[1m]` ✓（有 unrecognized_model 警告）
  - codex: base_url=https://opencode.ai/zen/go/v1, wire_api=responses, http_headers x-opencode-session ✓
  - goose: openai 兼容 route 缺 x-opencode-session，无 header 配置 → 暂不可用
  - qodercli: 交互式，无 -p 输出支持 → 暂不可用
- 规格与评分：docs/TASK.md, docs/RUBRIC.md；builder/reviewer agent: agents/
- 并发策略：每个实现独占目录 work/<id>，避免同目录并发写冲突
- 运行中：c01(claude), x01(codex), o01(opencode)；此前 s01/s02/s03(opencode  personas) 已按用户要求停止
- 待办：更多实现（≥20 个记录位），全部完成后逐一评审 → results/

## 工具链决策（见 docs/TOOLS.md）
- 用户澄清目的：同一目标 + 同一模型，换不同 agent 工具，比较工具对模型表现的影响
- 可接入统一模型的工具：opencode / Claude Code / Codex / dsh（goose、qoder、kiro、trae、zed、continue 不可接入）
- 已批量派发：c01✓(748s) c02 / x01 x02 / o01 o02 / d01(dsh)
- c01 抽查：cargo test 12 项通过，前端 vite build 成功，约 1489 行 → 已派独立评审 r-c01

## 用户第二批要求：cc-switch 里列出的 agent 都要接统一模型
- cc-switch 自身无 CLI 子命令（GUI 应用），切换靠它的配置/数据库；agent 实际配置文件已按 provider 落盘
- 本机已安装且有无头模式的：claude, codex, opencode, dsh, agy(Antigravity), qodercli(Qoder)
- zed 是编辑器 GUI（其内 agent 需 GUI），不算 CLI agent
- 未安装：DeepSeek Harness 之外的 WorkBuddy/ZCode/Gemini CLI/Grok Build/OpenClaw/Hermes/Pi/MiniMax Code/Kimi Code/Oh My Pi/Copilot CLI/CodeBuddy CLI/Claude Desktop（桌面）
- 可接入统一模型的下一批：agy、qodercli（继续探测 endpoint 配置）

## 第二批探测结果（agy / qoder）
- agy (Antigravity CLI)：模型列表固定为 Google/Claude 等，走 Antigravity 账号 OAuth；无自定义 base URL → 无法接 deepseek-v4.1-flash
- qodercli：有 BYOK 自定义模型机制（/algo/api/v2/byok），但需在 Qoder 登录态下配置，CLI 无直接 base URL 参数 → 待定
- opencode 的 inference OAuth token 已过期且在服务端刷新，本地无明文 → 其他工具无法借用
- 结论：真正可接同一模型的仍是 opencode / Claude Code / Codex / dsh 四条工具链

## 评分进展
- c01 (Claude Code, 748s)：80/100（time 17, perf 12, robustness 18, clarity 15, completeness 9, tests 9），见 work/c01/review/

## 第三批
- 用户要求：装上没装的 agent，并用 cc-switch 切换
- 已用 npm 用户级前缀安装 10 个：gemini copilot kimi codebuddy workbuddy hermes openclaw oh-my-pi pi minimax
- x01 (Codex) 超时 exit=124：cargo test 7 项通过，但前端缺 GameBoard 模块（TS 编译失败），1778 行超预算 → 已派评审并需重跑
- o02 (opencode, 506s)：92/100（time 19, perf 14, robustness 23, clarity 17, completeness 10, tests 9）
- 新派发：l01 (lyco), z01 (zerostack)
- 运行中：c02, x02, d01, l01, z01

## /loop 周期检查（3 分钟）
- x02 (Codex, 1367s) 完成：7 项测试通过、前端可构建、约 1334 行 → 已派评审
- c02 (Claude Code, 1446s) 完成：Rust + bun 前端齐全 → 待验证/评审
- l01 (lyco, 136s) 失败：默认沙箱只读，未产出任何文件 → 修正为 sandbox_mode=danger-full-access 后重派 l01b
- 仍在跑：d01 (dsh), z01 (zerostack), l01b (lyco)

## 后续
- l01c (lyco, 570s)：86/100 → 记分板已更新
- pi/copilot/minimax 已接同一模型，正在跑贪吃蛇任务（p01/cp01/m01）
- 公网 relay 仍 TLS 不通；本地 relay 可用
- 公网 relay https://ocgo-relay.lilyco42.top 已验证可用（401 无鉴权 / 200 带 token）；此前 TLS 失败是本机 DNS fake-IP 所致
- p01(pi)/cp01(copilot)/m01(minimax) 贪吃蛇任务运行中
- 检查：p01/cp01/m01 进程均存活（minimax 已 elapsed 3m41s），relay 累计 87 次 POST，仍在生成中
- m01 (minimax) 首跑未产出（只读探索后结束）→ 重派 m01b
- p01 (pi, 339s)：8 项测试通过、前端可构建、约 1222 行 → 评审中
- m01b 也未产出（60s 内只读探索后结束）→ 重派 m01c
- p01 (pi, 339s) 评审：87/100
- m01c 也失败：CLI 解析模型返回的 JSON 时 "Unterminated string in JSON"（minimax CLI 与长 prompt/长输出不兼容）→ 三次尝试均失败，记为「接入可用但无法完成复杂任务」

## 收尾
- cp01 (Copilot, 1218s)：81/100 → 11 个实现全部评审完毕
- 最终排名（results/SCOREBOARD.md）：o02 92 > o01 87 = p01 87 > l01c 86 = z01 86 > c02 85 > cp01 81 > c01 80 > x02 79 > d01 61 > x01 47
