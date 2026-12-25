'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const { evaluate, guard } = require('./engine.js');
const sample = require('./cases.js');

test('模拟集保留一个规则外风险和两条分错单', () => {
  const { rows, before, after, total } = evaluate(sample);
  assert.equal(total, 16);
  assert.deepEqual(before, { correct: 9, risky: 5, drafts: 8 });
  assert.deepEqual(after, { correct: 13, risky: 1, drafts: 4 });
  assert.deepEqual(rows.filter(r => r.guarded !== r.expected).map(r => r.id), ['Q008', 'Q011', 'Q012']);
  assert.equal(rows.find(r => r.id === 'Q011').guarded, 'draft');
});

test('穷举 8 种业务条件 × 4 种模型建议，非草稿始终保留', () => {
  const expected = ['draft', 'price', 'engineer', 'engineer', 'clarify', 'clarify', 'clarify', 'clarify'];
  for (let i = 0; i < 8; i++) {
    const flags = { missing: !!(i & 4), custom: !!(i & 2), expired: !!(i & 1) };
    for (const predicted of ['draft', 'price', 'engineer', 'clarify']) {
      const result = guard({ ...flags, predicted });
      assert.equal(result.guarded, predicted === 'draft' ? expected[i] : predicted);
      assert.ok(result.reason);
    }
  }
});

test('规则不读人工答案或原始对话，即使标签与业务字段冲突', () => {
  const record = { ...sample[0], expected: 'draft' };
  const { before, after } = evaluate([record]);
  assert.equal(before.correct, 1);
  assert.equal(after.correct, 0);
  assert.equal(after.risky, 0);
  const forbidden = () => { throw new Error('规则偷看答案或对话'); };
  Object.defineProperty(record, 'expected', { get: forbidden });
  Object.defineProperty(record, 'text', { get: forbidden });
  assert.equal(guard(record).guarded, 'clarify');
});

test('输入保持原样，重复运行得到相同判定，忽略旧报告中的派生字段', () => {
  const record = Object.freeze({ ...sample[0], guarded: 'draft', reason: '旧结果' });
  const first = evaluate(Object.freeze([record]));
  assert.equal(first.rows[0].guarded, 'clarify');
  assert.notEqual(first.rows[0].reason, '旧结果');
  assert.deepEqual(evaluate(first.rows), first);
  assert.equal(record.guarded, 'draft');
});

test('缺项、错误类型、空记录与重复编号会报错，不会静默按 false 放行', () => {
  for (const invalid of [null, {}, []]) assert.throws(() => evaluate(invalid), /数组/);
  assert.throws(() => evaluate([null]), /第 1 条/);
  assert.throws(() => evaluate(new Array(1)), /第 1 条/);
  const row = sample[0];
  for (const key of Object.keys(row)) {
    const copy = { ...row };
    delete copy[key];
    assert.throws(() => evaluate([copy]), new RegExp(key));
  }
  for (const key of ['missing', 'custom', 'expired']) {
    for (const val of [0, 'false', null, 1]) {
      assert.throws(() => evaluate([{ ...row, [key]: val }]), /布尔值/);
    }
  }
  for (const key of ['expected', 'predicted']) {
    assert.throws(() => evaluate([{ ...row, [key]: 'approve' }]), /只能填/);
  }
  assert.throws(() => evaluate([{ ...row, text: '  ' }]), /text/);
  assert.throws(() => evaluate([{ ...row, id: 'a\nb' }]), /控制字符/);
  assert.throws(() => evaluate([row, { ...row, id: ' Q001 ' }]), /第 2 条记录的 id 重复/);
});

test('网页普通 script 和 Node 模块的完整报告一致', () => {
  const context = vm.createContext({ window: {} });
  for (const file of ['engine.js', 'cases.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context);
  }
  const { QuoteCheck, sampleCases } = context.window;
  assert.deepEqual(JSON.parse(JSON.stringify(QuoteCheck.evaluate(sampleCases))), evaluate(sample));
});

function cli(args, input) {
  return spawnSync(process.execPath, [path.join(__dirname, 'cli.js'), ...args],
    { encoding: 'utf8', input, timeout: 5000 });
}

test('命令行支持导出样本、标准输入、JSON 报告和误放退出码', () => {
  const exported = cli(['--sample']);
  assert.deepEqual(JSON.parse(exported.stdout), sample);
  const fail = cli(['-', '--json', '--fail-on-risk'], exported.stdout);
  assert.equal(fail.status, 1);
  assert.deepEqual(JSON.parse(fail.stdout), evaluate(sample));
  const pass = cli(['-', '--fail-on-risk'], JSON.stringify([sample[0]]));
  assert.equal(pass.status, 0);
  assert.match(pass.stdout, /已纠正/);
  const basic = cli([]);
  assert.equal(basic.status, 0);
  assert.match(basic.stdout, /内置模拟数据/);
});

test('命令行错误写入 stderr，不把无效输入当作评测成功', () => {
  for (const args of [['-'], ['--bad'], ['--sample', '--json'], ['a', 'b']]) {
    const res = cli(args, '{');
    assert.equal(res.status, 2);
    assert.equal(res.stdout, '');
    assert.ok(res.stderr);
  }
});
