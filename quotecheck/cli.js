#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const { evaluate } = require('./engine.js');
const sample = require('./cases.js');

const help = `用法
  node cli.js [文件.json | -] [--json] [--fail-on-risk]
  node cli.js --sample > sample.json

省略输入文件时运行内置模拟数据。用 - 从标准输入读取 JSON 数组。
--json          输出完整评测报告，含逐条判定
--fail-on-risk  加规则后仍有错误放行就返回退出码 1
--sample        输出可编辑的模拟输入，请单独使用
--help          显示帮助

数据格式或参数错误返回退出码 2。`;

function parseFile(path) {
  let raw;
  try {
    raw = fs.readFileSync(path === '-' ? 0 : path, 'utf8');
  } catch (error) {
    throw new Error(`无法读取输入，请检查文件路径和权限（${error.code}）。`);
  }
  try {
    return JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('JSON 解析失败。请检查双引号、逗号和括号。');
  }
}

function render(report, isSample) {
  const names = { draft: '交销售复核草稿', clarify: '补资料', engineer: '转技术', price: '等价目表' };
  const { total, before, after, rows } = report;
  const stats = s => `命中 ${s.correct}/${total}，生成草稿 ${s.drafts} 条，其中误放 ${s.risky} 条`;
  console.log(`QuoteCheck · ${isSample ? '内置模拟数据' : '自定义数据'} · ${total} 条询价`);
  console.log('模型建议  ' + stats(before));
  console.log('加规则后  ' + stats(after));
  for (const row of rows) {
    const miss = row.guarded !== row.expected;
    if (!miss && row.guarded === row.predicted) continue;
    const mark = !miss ? '已纠正' : row.guarded === 'draft' ? '仍误放' : '分错单';
    console.log(`[${mark}] ${row.id}  ${names[row.predicted]} → ${names[row.guarded]}（人工判定应为${names[row.expected]}）`);
  }
}

function main(args) {
  if (args.includes('--help') || args.includes('-h')) return console.log(help);
  if (args.includes('--sample')) {
    if (args.length !== 1) throw new Error('--sample 请单独使用。');
    return console.log(JSON.stringify(sample, null, 2));
  }
  const paths = args.filter(arg => !['--json', '--fail-on-risk'].includes(arg));
  if (paths.length > 1 || paths.some(p => p.startsWith('-') && p !== '-')) {
    throw new Error('参数有误。运行 node cli.js --help 查看用法。');
  }
  const isSample = paths.length === 0;
  const report = evaluate(isSample ? sample : parseFile(paths[0]));
  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else render(report, isSample);
  if (args.includes('--fail-on-risk') && report.after.risky > 0) process.exitCode = 1;
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
