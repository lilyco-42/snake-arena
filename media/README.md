# Snake Arena 盲测视频 · 发布包

成片：`media/snake-blind-test.mp4`（1920×1080，62 秒，含背景音）
可编辑工程：`video/snake-blind/`（HyperFrames：HTML + GSAP，可逐帧重渲）

## 视频结构
- 0–6s 开场：14 个实现、同一模型、同一任务规格
- 6–55s 14 张盲测卡：每张播放该实现的**实时游玩录像**（真实操作、非静态截图），只标字母 A–N（顺序已打乱）
- 55–62s 结尾：提示答案在简介里，并显示 base64 字符串

## 发布用简介（YouTube / Bilibili / X / Vimeo 等）

```
贪吃蛇竞技场 · 盲测：14 个贪吃蛇实现，全部由同一个模型 deepseek-v4.1-flash 在不同 agent 工具里生成。
每段画面都是实时游玩录像。你能分辨出哪个更好吗？先凭直觉选，再解码答案。

答案（base64，解码后是 A–N 的对照表）：
U25ha2UgQXJlbmEg55uy5rWL562U5qGIIChkZWVwc2Vlay12NC4xLWZsYXNoLCDlkIzkuIDku7vliqEpOgpBID0gb21wMDEgKHBpICsgb2gtbXktcGkpCkIgPSBhMDEgKGFneSAoQW50aWdyYXZpdHkgQ0xJKSkKQyA9IGgwMSAoaGVybWVzKQpEID0gYzAyIChDbGF1ZGUgQ29kZSkKRSA9IGwwMWMgKGx5Y28pCkYgPSBvMDIgKG9wZW5jb2RlKQpHID0gZDAxIChkc2gpCkggPSBwMDEgKHBpKQpJID0gejAxICh6ZXJvc3RhY2spCkogPSBjMDEgKENsYXVkZSBDb2RlKQpLID0geDAxIChjb2RleCkKTCA9IGNwMDEgKGNvcGlsb3QpCk0gPSBvMDEgKG9wZW5jb2RlKQpOID0geDAyIChjb2RleCkK5a6M5pW06K6w5YiG5p2/OiBnaXRodWIuY29tL2xpbHljby00Mi9zbmFrZS1hcmVuYQ==

完整代码与评审记分板：github.com/lilyco-42/snake-arena
```

## 解码方法
```bash
echo 'U25ha2Ug...' | base64 -d    # macOS: base64 -D
```

## 对照表（明文，仅本仓库内部可见）
A = omp01（pi + oh-my-pi） · B = a01（agy） · C = h01（hermes） · D = c02（Claude Code）
E = l01c（lyco） · F = o02（opencode） · G = d01（dsh） · H = p01（pi）
I = z01（zerostack） · J = c01（Claude Code） · K = x01（codex） · L = cp01（copilot）
M = o01（opencode） · N = x02（codex）

A–N 按打乱后的顺序分配，与记分板排名无关，避免算法得分泄露答案。

## 各平台状态（截至 2026-12-19）
| 平台 | 状态 |
|---|---|
| 小红书 | 按用户要求跳过（对 AI 不友好） |
| YouTube | 浏览器已登录（YouTube Studio 频道可用），未上传 |
| Bilibili | 有 cookies（~/.config/lyco-bili/cookies.txt），浏览器会话当前未登录 |
| X | 浏览器已登录，未发布 |
| TikTok | 未登录 |
| Vimeo | 上传页可打开，登录状态未确认 |
| 抖音 | 未登录 |

上传需要账号凭据及各平台的表单操作；视频与简介已备好，待用户确认账号后再逐个发布。
