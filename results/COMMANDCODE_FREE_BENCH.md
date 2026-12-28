# Command Code 免费模型评测（2026-12-28）

使用 `command-code v1.100.3`（GOAT 套餐账户，`-p --no-session --skip-onboarding --yolo --tools-all --max-turns 25`）对 Command Code 提供的 **4 款免费模型**（每日各 1000 次请求）进行两轮横向实测。

> 注：本轮评测采用**零依赖 Canvas + 原生 JS + `node:test`**（对齐 `snake-game` 规格与 `snake-arena` 稳健性要求），独立于主记分板（`deepseek-v4.1-flash` × 不同 agent 工具链 × Rust/React）。

## 第一轮：基础编程 + 逻辑推理快测

| 模型 | 编程题 (`is_balanced`) | 逻辑题（球拍与球） | 质量评价 |
| --- | --- | --- | --- |
| `reflection/beam-contributor:free` | **3.80s** | **4.16s** | 最快，代码与逻辑答案均正确（`5 cents`） |
| `stealth/crux-alpha:free` | 7.13s | 4.89s | 代码简洁准确，逻辑答案正确（`$0.05`） |
| `stealth/glyph-cluster:free` | 7.61s | 5.88s | 唯一严格遵守“只输出代码、不加 Markdown 围栏”，逻辑正确（`$0.05`） |
| `recursive/flint-v1.1:free` | 12.80s | 5.58s | 最慢；逻辑答案给出 `$0.05`，但解释文字算错（`$1.00 + $0.05 = $1.05`） |

## 第二轮：零依赖贪吃蛇完整实现（180s 超时限制）

统一规格（各模型独立空目录）：
- 交付 5 个文件：`index.html`、`style.css`、`src/snake.js`、`src/main.js`、`test/snake.test.js`
- 核心需求：20×20 网格、方向键/WASD、防 180° 反向队列、随机空格刷食物、满盘胜利、速度等级上限、状态冻结、失焦自动暂停、`localStorage`（`snake.highscore`）异常降级内存、无 `innerHTML`/`eval`、通过 `node --test`

| 排名 | 模型 | 状态 | 耗时 | 文件完整度 | 代码行数 | `node --test` | 安全扫描 (`innerHTML`/`eval`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `reflection/beam-contributor:free` | **完成** | **146.64s** | **5/5** | **795** | **14/14 PASS** (50.15ms) | 0 |
| 2 | `stealth/glyph-cluster:free` | 超时 | 180.11s | 4/5（缺 `test/snake.test.js`） | 1201 | 未运行 | 0 |
| 3 | `stealth/crux-alpha:free` | 超时 | 180.11s | 0/5 | 0 | — | — |
| 3 | `recursive/flint-v1.1:free` | 超时 | 180.11s | 0/5 | 0 | — | — |

## 产物与原始数据

- 原始 JSON：`results/commandcode-free/results.json`
- 冠军源码：`results/commandcode-free/beam-contributor/`（14 条单元测试全绿）

## 结论

- **日常首选免费模型**：`reflection/beam-contributor:free`（两轮第一，多文件 Agent 工程唯一按时全绿交付）
- **备选**：`stealth/glyph-cluster:free`（代码稳、无风险，但输出偏长）
- **不推荐用于多文件 Agent 任务**：`stealth/crux-alpha:free`、`recursive/flint-v1.1:free`（180s 内无文件落盘）
