# 同一批询价，怎么比较两种处理方式？

我先看了两个产品的做法，然后拿本仓库的模拟询价试了一遍。产品部分依据官方文档，下面的数字来自本地 QuoteCheck。

| 从哪里借鉴 | 在这里怎么用 |
| --- | --- |
| [Langfuse · Compare experiments](https://langfuse.com/docs/evaluation/experiments/compare-experiments) | 固定样本、固定标注，先看总数，再逐单找出变差的地方。 |
| [Promptfoo · Assertions and metrics](https://www.promptfoo.dev/docs/configuration/expected-outputs/) | 对已有输出跑断言。把“有一单错误放行就不能过关”写成命令行退出条件。 |

## 复现

在 quotecheck 目录里运行。第一条命令生成相同的输入，第二条保存逐单差异。

```sh
node cli.js --sample > inputs.json
node cli.js inputs.json --json --fail-on-risk > results.json
```

第二条命令会返回 **1**。打开报告，按编号找 Q011。模型把它放进了报价草稿，人工希望技术核价。三条检查都没拦住。这和程序出错的退出码 2 有区别。

想看看“漏单消失，分歧还在”是什么样？生成一份只改了 Q011 原判的文件，人工标注和所有其他字段不动。

```sh
node -e "const a=require('./inputs.json'); a.find(x=>x.id==='Q011').predicted='engineer'; console.log(JSON.stringify(a))" > corrected.json
node cli.js corrected.json --fail-on-risk
```

| 加规则后的结果 | 原始样例 | 手动修正 Q011 后 |
| --- | ---: | ---: |
| 错误放行 | 1 | 0 |
| 仍与人工标注不符 | 3 | 2 |
| 退出码 | 1 | 0 |

手改一条记录只能用来验证评测工具。要验证流程能否改好，我会再找一批“旧模具停用”“同款换供应商”“工装待修”的新订单，请技术人员独立标注。拿到模具状态后，用同一批新订单比较两版，并单独看正常返单有没有被多拦。
