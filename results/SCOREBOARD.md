# Snake Arena 记分板（deepseek-v4.1-flash，同一任务规格）

| 排名 | 实现 | 工具链 | 总分 | 用时 |
|---|---|---|---|---|
| 1 | o02 | opencode | **92** | 506s |
| 2 | omp01 | pi + oh-my-pi | **89** | 538s |
| 3 | o01 | opencode | **87** | 943s |
| 4 | p01 | pi | **87** | 339s |
| 5 | l01c | lyco | **86** | 570s |
| 6 | z01 | zerostack | **86** | 522s |
| 7 | c02 | Claude Code | **85** | 1446s |
| 8 | h01 | hermes | **83** | 606s |
| 9 | cp01 | copilot | **81** | 1218s |
| 10 | c01 | claude | **80** | 748s |
| 11 | x02 | codex | **79** | 1367s |
| 12 | a01 | agy（Antigravity CLI，经 /v1beta→OpenAI 协议翻译 relay 接入） | **74** | 2283s |
| 13 | d01 | dsh | **61** | 1801s |
| 14 | x01 | codex | **47** | 1806s |
| - | m01-m01d | minimax | 无结果 | 4 次尝试均未产出完整实现 |
| - | s01-s03 | opencode(旧人设) | 已停 | 用户改为“不同工具”后停止 |

维度权重见 docs/RUBRIC.md（时间 20 / 性能 15 / 稳健安全 25 / 精简易读 20 / 完整 10 / 测试 10）。
前端视觉由用户自评，不在本表。

## 附加评测
- Command Code 4 款免费模型贪吃蛇横向评测（独立规格，零依赖 Canvas + JS）：见 [COMMANDCODE_FREE_BENCH.md](COMMANDCODE_FREE_BENCH.md)
