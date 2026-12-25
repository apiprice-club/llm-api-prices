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
  front(`大模型 API 价格表（${day}）：${rows.length} 个模型官方价和中转站标价`, `GPT、Claude、Gemini 等 ${rows.length} 个模型的官方 API 价格和中转站公开标价，每天更新，数据可下载。`),
  '# 大模型 API 价格表', '', lead, '', '## 按厂商看', '',
  ...VENDORS.map(([key, vendor, family]) => `- [${family} API 价格（${vendor}）](${PAGES}${key}/)：${of(key).length} 个模型`), '',
  '## 口径', '', ...notes, '', `[APIPrice 网页版](${SITE}/${TAG}) · [数据仓库](https://github.com/${OWNER}/${REPO})`, '',
].join('\n');

const cols = ['id', 'name', 'vendor', 'input_usd', 'output_usd', 'cache_read_usd', 'context_tokens', 'relay_listed_sites', 'relay_min_input_cny', 'relay_min_output_cny', 'page'];
const cell = v => (v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));
await mkdir('docs', { recursive: true });
await mkdir('data', { recursive: true });
await writeFile('data/prices.json', `${JSON.stringify(data, null, 2)}\n`);
await writeFile('data/prices.csv', `${[cols.join(','), ...rows.map(r => cols.map(c => cell(r[c])).join(','))].join('\n')}\n`);
await writeFile('README.md', readme);
await writeFile('docs/index.md', index);
for (const v of VENDORS) await writeFile(`docs/${v[0]}.md`, vendorPage(v));
await writeFile('docs/_config.yml', [
  'title: 大模型 API 价格表', 'lang: zh-CN', `url: https://${OWNER.toLowerCase()}.github.io`, `baseurl: /${REPO}`,
  'theme: jekyll-theme-primer', 'plugins:', '  - jekyll-sitemap', '  - jekyll-seo-tag', '',
].join('\n'));
console.log(`ok ${day}: ${rows.length} models, ${VENDORS.length} vendors`);
