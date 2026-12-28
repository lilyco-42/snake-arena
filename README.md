# Snake Arena

同一模型 deepseek-v4.1-flash 在不同 agent 工具下的贪吃蛇实现对比（lilyco + lilyco-ui）。

- 任务规格：docs/TASK.md
- 评分标准：docs/RUBRIC.md
- 工具接入矩阵：docs/TOOLS.md
- 过程记录：docs/PROGRESS.md
- 记分板与总结：results/SCOREBOARD.md、results/SUMMARY.md
- 各实现源码：work/<id>/（已 gitignore，体积大）

## 工具链

opencode / Claude Code / Codex / dsh / zerostack / pi / lyco / Copilot / MiniMax，以及本地 opencode-go relay（relay/server.ts）。

## 附加评测

- Command Code 4 款免费模型横向评测（2026-12-28）：[results/COMMANDCODE_FREE_BENCH.md](results/COMMANDCODE_FREE_BENCH.md)
