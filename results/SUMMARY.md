# Snake Arena — 最终结果

同一模型 deepseek-v4.1-flash（opencode-go），同一任务规格（docs/TASK.md），不同 agent 工具实现贪吃蛇（lilyco + lilyco-ui）。

## 记分板（results/SCOREBOARD.md）

| 排名 | 实现 | 工具链 | 总分 | 用时 |
|---|---|---|---|---|
| 1 | o02 | opencode | 92 | 506s |
| 2 | o01 | opencode | 87 | 943s |
| 3 | p01 | pi | 87 | 339s |
| 4 | l01c | lyco | 86 | 570s |
| 5 | z01 | zerostack | 86 | 522s |
| 6 | c02 | Claude Code | 85 | 1446s |
| 7 | cp01 | Copilot | 81 | 1218s |
| 8 | c01 | Claude Code | 80 | 748s |
| 9 | x02 | Codex | 79 | 1367s |
| 10 | d01 | dsh | 61 | 1801s（超时） |
| 11 | x01 | Codex | 47 | 1806s（超时，前端不完整） |
| - | m01-m01c | MiniMax | 无结果 | 3 次尝试均未产出 |

## 工具接入（docs/TOOLS.md）

- 可接同一模型：opencode、Claude Code、Codex、dsh、zerostack、pi、lyco、Copilot、MiniMax（后两者经本地 relay）
- 无法接入：gemini（原生 /v1beta 协议不匹配）、agy（只能用自带模型）、qoder（需登录界面）、kimi（CLI 网络故障）、hermes（runtime 依赖失败）、oh-my-pi（包语法错误）、workbuddy（启动报错）
- 本地/公网 relay：127.0.0.1:8099 / https://ocgo-relay.lilyco42.top（已验证可用）

## 结论要点

- opencode 与 pi、lyco、zerostack 稳定在 86–92 分区间；pi 最快（339s）。
- Codex 两次差异很大（79 vs 47），且两次超时；dsh 也超时。
- MiniMax 的 CLI 无法完成长任务（只读探索或 JSON 解析错误）。
- 前端视觉评分待用户自评。
