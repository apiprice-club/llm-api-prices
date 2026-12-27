/**
 * 从 https://apiprice.club/api/prices.json 拉当天的价格，生成 README.md、data/ 和 docs/（GitHub Pages）。
 * GitHub Actions 每天跑一次；本地：node scripts/build.mjs。只用 Node 自带功能，不装依赖。文件名固定，每次直接覆盖。
 */
import { mkdir, writeFile } from 'node:fs/promises';

const SITE = 'https://apiprice.club';
const [OWNER, REPO] = (process.env.GITHUB_REPOSITORY || 'apiprice-club/llm-api-prices').split('/');
const PAGES = `https://${OWNER.toLowerCase()}.github.io/${REPO}/`;
const TAG = '?utm_source=github&utm_medium=referral';
const res = await fetch(`${SITE}/api/prices.json`, { headers: { 'user-agent': `${REPO}-sync` }, signal: AbortSignal.timeout(60_000) });
if (!res.ok) throw new Error(`prices.json: HTTP ${res.status}`);
const data = await res.json();
const rows = Object.values(data).find(Array.isArray);
if (!rows || rows.length < 50) throw new Error('价格数据太少，不更新');

const VENDORS = [
  ['openai', 'OpenAI', 'GPT'], ['anthropic', 'Anthropic', 'Claude'], ['google', 'Google', 'Gemini'], ['xai', 'xAI', 'Grok'],
  ['deepseek', 'DeepSeek', 'DeepSeek'], ['moonshot', 'Moonshot AI', 'Kimi'], ['zhipu', 'Zhipu AI', 'GLM'], ['qwen', 'Alibaba Cloud', 'Qwen'],
].filter(([key]) => rows.some(r => r.vendor === key));
const day = new Date(data.updated_at).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
const usd = v => (v == null ? '—' : `$${+Number(v).toFixed(4)}`);
const cny = v => (v == null ? '—' : `¥${+Number(v).toPrecision(3)}`);
const ctx = v => (v == null ? '—' : v >= 1e6 ? `${+(v / 1e6).toFixed(1)}M` : `${Math.round(v / 1e3)}K`);
const page = r => `${r.page}${TAG}`;
const of = key => rows.filter(r => r.vendor === key);
const table = list => [
  '| 模型 Model | 输入 Input | 输出 Output | 缓存 Cached | 上下文 Context | 中转站在售 | 中转最低标价（输入） |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...list.map(r => `| [${r.name}](${page(r)}) | ${usd(r.input_usd)} | ${usd(r.output_usd)} | ${usd(r.cache_read_usd)} | ${ctx(r.context_tokens)} | ${r.relay_listed_sites || '—'} | ${cny(r.relay_min_input_cny)} |`),
].join('\n');
const notes = [
  '- 官方价：各厂商公布的标准按量价，美元 / 百万 token，不含批量折扣和长上下文加价。以厂商官网为准。',
  '- 中转站标价：各站自己公布的价格，人民币 / 百万 token，**没有逐家实测**。标价极低的常见于号池、限流分组或换模型，先小额测试。',
  `- 检测工具：[中转站真假检测](${SITE}/relay/check${TAG})、[降智自测](${SITE}/jiangzhi${TAG})，在浏览器里运行，Key 不上传。`,
  '- Official prices are standard pay-as-you-go rates in USD per 1M tokens. Relay prices are self-published list prices in CNY and are not verified.',
];
const lead = `数据日期 ${day}，来自 [APIPrice](${SITE}/${TAG})，每天自动同步。${rows.length} 个模型，${VENDORS.length} 家厂商。`;

const readme = [
  '# 大模型 API 价格表 · LLM API Prices（每日更新）', '',
  `> GPT、Claude、Gemini、Grok、DeepSeek、Kimi、GLM、Qwen 的官方 API 价格，加上国内中转站的公开标价。${lead}`, '',
  `网页版：[apiprice.club](${SITE}/${TAG}) · [English](${SITE}/en${TAG}) · [中转站排行](${SITE}/relay${TAG})`, '',
  ...VENDORS.flatMap(([key, vendor, family]) => [`## ${family}（${vendor}）`, '', table(of(key)), '']),
  '## 数据文件 Data', '',
  '- [`data/prices.json`](data/prices.json)、[`data/prices.csv`](data/prices.csv)',
  `- 在线接口：${SITE}/api/prices.json（免登录，可跨域）`, '',
  '## 口径 Notes', '', ...notes, '',
  '## 许可 License', '', 'CC BY 4.0，引用请注明 APIPrice（apiprice.club）和数据日期。', '',
].join('\n');

const front = (title, description, link) => ['---', `title: ${JSON.stringify(title)}`, `description: ${JSON.stringify(description)}`, ...(link ? [`permalink: ${link}`] : []), '---', ''].join('\n');
const vendorPage = ([key, vendor, family]) => {
  const list = of(key);
  const top = list[0];
  const cheap = [...list].sort((a, b) => a.input_usd - b.input_usd)[0];
  return [
    front(`${family} API 价格表（${day}）：${list.length} 个模型的官方价和中转站标价`,
      `${vendor} 官方 API 价格：${top.name} 输入 ${usd(top.input_usd)}、输出 ${usd(top.output_usd)} 每百万 token，共 ${list.length} 个模型，附中转站在售家数和最低标价。每天更新。`, `/${key}/`),
    `# ${family} API 价格表`, '',
    `截至 ${day}，${vendor} 共 ${list.length} 个模型。${top.name} 输入 ${usd(top.input_usd)}、输出 ${usd(top.output_usd)}；官方输入价最低的是 ${cheap.name}（${usd(cheap.input_usd)}），单位为每百万 token。`, '',
    table(list), '',
    `每个模型的费用估算和同类对比：[APIPrice · ${family} 价格](${SITE}/vendor/${key}${TAG})`, '',
    '## 口径', '', ...notes, '', `[← 全部厂商](${PAGES})`, '',
  ].join('\n');
};
const index = [
  front(`大模型 API 价格表与中转站比价（${day}）：${rows.length} 个模型官方价和中转站标价 - APIPrice（API价格网）`, `GPT、Claude、Gemini、DeepSeek 等 ${rows.length} 个模型的官方 API 价格和中转站公开标价，附中转站无赞助参考分排行、用户票选榜及真假/降智检测入口，每天更新。`),
  '# 大模型 API 价格表（APIPrice · API价格网）', '', lead, '',
  '## 热门专题与在线工具', '',
  `- [API 中转站排行榜（100 分参考分 · 0 付费排名）](${PAGES}api-zhongzhuanzhan-paihang/)`,
  `- [Claude Code / Codex 编程 API 价格与中转站选型](${PAGES}claude-code-codex-api/)`,
  `- [API 中转站真假检测与降智指纹自测指南](${PAGES}zhongzhuanzhan-zhenjia-jiance/)`,
  `- [APIPrice 票选榜（中转站用户人气排行）](https://apiprice.cn/${TAG})`, '',
  '## 按厂商看', '',
  ...VENDORS.map(([key, vendor, family]) => `- [${family} API 价格（${vendor}）](${PAGES}${key}/)：${of(key).length} 个模型`), '',
  '## 口径', '', ...notes, '', `[APIPrice（API价格网）](${SITE}/${TAG}) · [中转站票选榜](https://apiprice.cn/${TAG}) · [数据仓库](https://github.com/${OWNER}/${REPO})`, '',
].join('\n');

const topicRelay = [
  front(`API 中转站排行榜与比价（${day}）：按稳定与真实标价算分，0 付费排名`, `API 中转站怎么选？APIPrice（API价格网）采集 4,300+ 家中转站公开标价分布，按五维 100 分客观参考分排行，不卖名次，附 Claude、GPT、Gemini、DeepSeek 各系列专项入口。`, '/api-zhongzhuanzhan-paihang/'),
  '# API 中转站排行榜与公开标价对比', '',
  `截至 ${day}，[APIPrice（API价格网）](${SITE}/relay${TAG}) 持续追踪全网 4,300+ 家 API 中转站的公开定价与在线率，用五维客观参考分（稳定 35 + 价格正常 25 + 便宜 15 + 主力覆盖 10 + 关注 15 = 100 分）排序，不出售名次、不设付费置顶。`, '',
  '## 按模型系列与编程工具查榜', '',
  `- [Claude API 中转站排行榜](${SITE}/relay/claude${TAG}) · [Claude Code 中转站推荐](${SITE}/relay/claude-code${TAG})`,
  `- [GPT API 中转站排行榜](${SITE}/relay/gpt${TAG}) · [Codex 中转站推荐](${SITE}/relay/codex${TAG})`,
  `- [Gemini API 中转站排行榜](${SITE}/relay/gemini${TAG}) · [DeepSeek API 中转站排行榜](${SITE}/relay/deepseek${TAG})`,
  `- [Grok 中转站排行](${SITE}/relay/grok${TAG}) · [Qwen 中转站排行](${SITE}/relay/qwen${TAG}) · [Kimi 中转站排行](${SITE}/relay/kimi${TAG}) · [GLM 中转站排行](${SITE}/relay/glm${TAG})`,
  `- [API 中转站用户人气票选榜（apiprice.cn）](https://apiprice.cn/${TAG})`, '',
  '## 各厂商旗舰型号官方价与中转最低标价', '',
  table(VENDORS.map(([k]) => of(k)[0]).filter(Boolean)), '',
  `[← 返回大模型 API 价格总表](${PAGES})`, '',
].join('\n');

const topicCoding = [
  front(`Claude Code 与 Codex API 价格及中转站选型（${day}）`, `写一天代码要用多少 token、花多少钱？对比 Claude、GPT 编程主力型号的官方 API 价格、80% 缓存命中成本和中转站接入防坑检查。`, '/claude-code-codex-api/'),
  '# Claude Code 与 Codex 编程 API 价格对比', '',
  'AI 编程工具（Claude Code、Codex CLI、Cursor、Cline）70%～90% 的输入是重复代码库上下文，**是否支持缓存命中（cache_read）计费**直接决定实际账单高低。', '',
  table([...of('anthropic').slice(0, 4), ...of('openai').slice(0, 4), ...of('deepseek').slice(0, 2)]), '',
  `- 专项排行：[Claude Code 中转站排行](${SITE}/relay/claude-code${TAG}) · [Codex 中转站排行](${SITE}/relay/codex${TAG})`,
  `- 接入教程：[Claude Code、Codex 怎么接中转站](${SITE}/guide/claude-code-relay-setup${TAG})`,
  `- 自定义用量测算：[大模型 API 成本计算器](${SITE}/calculator${TAG})`, '',
  `[← 返回大模型 API 价格总表](${PAGES})`, '',
].join('\n');

const topicCheck = [
  front(`API 中转站真假检测与降智自测指南（${day}）：浏览器直连，Key 不上传`, `怎么测中转站的 Claude、GPT 是不是套壳假模型、有没有偷加提示词或降智？APIPrice 提供浏览器本地直连的协议真假检测与回答分布指纹检验。`, '/zhongzhuanzhan-zhenjia-jiance/'),
  '# API 中转站真假检测与降智指纹自测', '',
  '- **协议真假检测**（查套壳、改写回复、偷加系统提示词）：在浏览器本地直连目标中转站，核验流式事件、工具调用、思考签名篡改拒绝、特有报错、随机串原样回显及极短输入 token 数。Key 不经过服务器。',
  `  在线工具：[${SITE}/relay/check](${SITE}/relay/check${TAG})`,
  '- **降智与指纹对比**（查推理削减、按比例掺水）：6 道唯一标准答案推理题 + SVG 绘图题双接口并排答题，外加 8 道一词题重复采样 + Jensen-Shannon 散度置换检验（2,000 次重排）。',
  `  在线工具：[${SITE}/jiangzhi](${SITE}/jiangzhi${TAG})`,
  `- 原理科普：[降智、掺水、套壳分别是什么，怎么自己测出来](${SITE}/guide/jiangzhi-chanshui${TAG})`, '',
  `[← 返回大模型 API 价格总表](${PAGES})`, '',
].join('\n');

const cols = ['id', 'name', 'vendor', 'input_usd', 'output_usd', 'cache_read_usd', 'context_tokens', 'relay_listed_sites', 'relay_min_input_cny', 'relay_min_output_cny', 'page'];
const cell = v => (v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));
await mkdir('docs', { recursive: true });
await mkdir('data', { recursive: true });
await writeFile('data/prices.json', `${JSON.stringify(data, null, 2)}\n`);
await writeFile('data/prices.csv', `${[cols.join(','), ...rows.map(r => cols.map(c => cell(r[c])).join(','))].join('\n')}\n`);
await writeFile('README.md', readme);
await writeFile('docs/index.md', index);
await writeFile('docs/api-zhongzhuanzhan-paihang.md', topicRelay);
await writeFile('docs/claude-code-codex-api.md', topicCoding);
await writeFile('docs/zhongzhuanzhan-zhenjia-jiance.md', topicCheck);
for (const v of VENDORS) await writeFile(`docs/${v[0]}.md`, vendorPage(v));
await writeFile('docs/_config.yml', [
  'title: 大模型 API 价格表', 'lang: zh-CN', `url: https://${OWNER.toLowerCase()}.github.io`, `baseurl: /${REPO}`,
  'theme: jekyll-theme-primer', 'plugins:', '  - jekyll-sitemap', '  - jekyll-seo-tag',
  'include:', '  - BingSiteAuth.xml', '  - googlee21810ff74b6740e.html', '',
].join('\n'));
await writeFile('docs/BingSiteAuth.xml', '<?xml version="1.0"?>\n<users>\n\t<user>B679BAC4A44867A95A648FBF06E2D7BC</user>\n</users>\n');
await writeFile('docs/googlee21810ff74b6740e.html', 'google-site-verification: googlee21810ff74b6740e.html\n');
console.log(`ok ${day}: ${rows.length} models, ${VENDORS.length} vendors`);
