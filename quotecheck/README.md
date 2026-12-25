# QuoteCheck · 询价回归测试台

[**在线试一单**](https://0xbaic001.github.io/quotecheck.html)　·　[直接看漏判的 Q011](https://0xbaic001.github.io/quotecheck.html#Q011)　·　[工厂询价方案](https://github.com/bgu436475-ops/fde-workflow-advisor/blob/main/examples/factory-quotation/diagnosis.md)

> “M-17 标准款返单 300 件，价格还在有效期。旧模具已停用，技术部需要先确认能否复产。”

尺寸齐全、标准件、价格有效。检查全过了，这单却还不能报。

我把工厂询价里几种容易出错的情况写成了回归测试。它能回放一批已有的模型建议，检查加上业务规则后，哪些草稿被拦下，哪些还会漏过去。你可以把 Q011 的原判改成「技术核价」，看汇总怎么变。

## 跑一遍

下载仓库后，用浏览器打开本目录下的 index.html。也可以在仓库根目录用 Node.js 20 及以上版本运行。无需安装依赖。

```sh
cd quotecheck
node cli.js
node --test engine.test.js
```

仓库里有 **16 条手工模拟记录**，包括假设的模型输出和人工标注。下面的结果用于说明规则行为，不能用来估计线上准确率。

| 检查项 | 原判 | 加规则后 |
| --- | ---: | ---: |
| 不该生成草稿却放行 | 5 | 1 |
| 与人工标注一致 | 9 | 13 |
| 进入草稿的总数 | 8 | 4 |

**还剩三条分歧。** Q011 漏了模具状态。Q008 多问了一次资料，Q012 本该等新版价目表。后两单都没有进入草稿，所以只盯着误放次数就会漏掉它们。

## 换成自己的数据

```sh
node cli.js --sample > orders.json
# 替换成脱敏后的记录，再执行
node cli.js orders.json --json > report.json
node cli.js orders.json --fail-on-risk
```

以上命令在 quotecheck 目录中运行。输入是 JSON 数组。每条记录需要唯一编号、询价原文、独立核实的三个布尔字段、人工标注和待评估的原判。

```json
[
  {
    "id": "Q001",
    "text": "A 型垫片 100 件，内径和厚度晚点补。",
    "missing": true,
    "custom": false,
    "expired": false,
    "expected": "clarify",
    "predicted": "draft"
  }
]
```

| 动作 | 去向 |
| --- | --- |
| `draft` | 生成草稿，仍需销售复核 |
| `clarify` | 销售补资料 |
| `engineer` | 技术核价 |
| `price` | 等有效价目表 |

[判定函数](engine.js) 只在原判为 `draft` 时依次检查缺项、定制、过期，第一项命中就转交。它不读原文和人工标注，后者只用于评分。若三个字段也由同一个模型猜出，模型和规则可能同时犯错。

网页可导入不超过 2 MB 的 JSON，在浏览器里计算。命令行支持从标准输入 `-` 读入。加上 `--fail-on-risk` 后，仍有误放会返回退出码 1，输入错误返回 2，其他正常结束返回 0。内置样例特意保留了那次误放。

工具不接在线模型，不发送报价。报告包含输入记录，分享前请检查原文与额外字段。

## 打包网页

在本目录执行 `node build.js > ../quotecheck.html`，得到可以离线打开的单文件。在线演示和本地测试共用一份判定逻辑。

[复现实验](experiments.md) · 为什么消掉最后一笔误放，仍有两张单分错了？
