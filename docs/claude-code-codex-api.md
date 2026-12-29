---
title: "Claude Code 与 Codex API 价格及中转站选型（2026-12-28）"
description: "写一天代码要用多少 token、花多少钱？对比 Claude、GPT 编程主力型号的官方 API 价格、80% 缓存命中成本和中转站接入防坑检查。"
permalink: /claude-code-codex-api/
---

# Claude Code 与 Codex 编程 API 价格对比

AI 编程工具（Claude Code、Codex CLI、Cursor、Cline）70%～90% 的输入是重复代码库上下文，**是否支持缓存命中（cache_read）计费**直接决定实际账单高低。

| 模型 Model | 输入 Input | 输出 Output | 缓存 Cached | 上下文 Context | 中转站在售 | 中转最低标价（输入） |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Claude Fable 5.2](https://apiprice.club/model/claude-fable-5-2?utm_source=github&utm_medium=referral) | $8 | $40 | $0.2 | 1M | 2077 | ¥1.92 |
| [Claude Opus 5.6](https://apiprice.club/model/claude-opus-5-6?utm_source=github&utm_medium=referral) | $4 | $20 | $0.2 | 1M | 1648 | ¥0.876 |
| [Claude Sonnet 5.6](https://apiprice.club/model/claude-sonnet-5-6?utm_source=github&utm_medium=referral) | $2 | $10 | $0.1 | 1M | 1600 | ¥0.438 |
| [Claude Haiku 5.5](https://apiprice.club/model/claude-haiku-5-5?utm_source=github&utm_medium=referral) | $0.1 | $0.5 | $0.01 | 1M | 2032 | ¥0.021 |
| [GPT-6.3 Astra](https://apiprice.club/model/gpt-6.3-astra?utm_source=github&utm_medium=referral) | $8 | $40 | $0.4 | 922K | 2607 | ¥0.384 |
| [GPT-6.2 Sol](https://apiprice.club/model/gpt-6.2-sol?utm_source=github&utm_medium=referral) | $2 | $10 | $0.1 | 922K | 2684 | ¥0.11 |
| [GPT-6.1 Terra](https://apiprice.club/model/gpt-6.1-terra?utm_source=github&utm_medium=referral) | $1 | $5 | $0.05 | 922K | 2116 | ¥0.06 |
| [GPT-5.4 Mini](https://apiprice.club/model/gpt-5.4-mini?utm_source=github&utm_medium=referral) | $0.75 | $4.5 | $0.075 | 272K | 831 | ¥0.0743 |
| [DeepSeek V4 Pro](https://apiprice.club/model/deepseek-v4-pro?utm_source=github&utm_medium=referral) | $1.32 | $3.96 | $0.044 | 1M | 1796 | ¥0.405 |
| [DeepSeek Flash](https://apiprice.club/model/deepseek-flash?utm_source=github&utm_medium=referral) | $0.3 | $1.2 | $0.006 | 1M | 856 | ¥0.0962 |

- 专项排行：[Claude Code 中转站排行](https://apiprice.club/relay/claude-code?utm_source=github&utm_medium=referral) · [Codex 中转站排行](https://apiprice.club/relay/codex?utm_source=github&utm_medium=referral)
- 接入教程：[Claude Code、Codex 怎么接中转站](https://apiprice.club/guide/claude-code-relay-setup?utm_source=github&utm_medium=referral)
- 自定义用量测算：[大模型 API 成本计算器](https://apiprice.club/calculator?utm_source=github&utm_medium=referral)

[← 返回大模型 API 价格总表](https://apiprice-club.github.io/llm-api-prices/)
