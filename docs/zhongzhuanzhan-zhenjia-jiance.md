---
title: "API 中转站真假检测与降智自测指南（2026-12-31）：浏览器直连，Key 不上传"
description: "怎么测中转站的 Claude、GPT 是不是套壳假模型、有没有偷加提示词或降智？APIPrice 提供浏览器本地直连的协议真假检测与回答分布指纹检验。"
permalink: /zhongzhuanzhan-zhenjia-jiance/
---

# API 中转站真假检测与降智指纹自测

- **协议真假检测**（查套壳、改写回复、偷加系统提示词）：在浏览器本地直连目标中转站，核验流式事件、工具调用、思考签名篡改拒绝、特有报错、随机串原样回显及极短输入 token 数。Key 不经过服务器。
  在线工具：[https://apiprice.club/relay/check](https://apiprice.club/relay/check?utm_source=github&utm_medium=referral)
- **降智与指纹对比**（查推理削减、按比例掺水）：6 道唯一标准答案推理题 + SVG 绘图题双接口并排答题，外加 8 道一词题重复采样 + Jensen-Shannon 散度置换检验（2,000 次重排）。
  在线工具：[https://apiprice.club/jiangzhi](https://apiprice.club/jiangzhi?utm_source=github&utm_medium=referral)
- 原理科普：[降智、掺水、套壳分别是什么，怎么自己测出来](https://apiprice.club/guide/jiangzhi-chanshui?utm_source=github&utm_medium=referral)

[← 返回大模型 API 价格总表](https://apiprice-club.github.io/llm-api-prices/)
