/* QuoteCheck · 同一份规则供网页和 Node 使用。 */
(function () {
  'use strict';

  const actions = ['draft', 'clarify', 'engineer', 'price'];
  const fieldNames = { missing: '缺资料', custom: '定制', expired: '价目表过期' };
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

  function requireAction(row, field, where) {
    if (!own(row, field) || !actions.includes(row[field])) {
      throw new TypeError(`${where}的 ${field} 只能填 ${actions.join('、')}。`);
    }
  }

  // 只读取模型建议和三个已核对的业务字段。文本与人工标签均不参与拦截。
  function guard(row, where = '输入') {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new TypeError(`${where}应为一个询价对象。`);
    }
    requireAction(row, 'predicted', where);
    for (const [key, label] of Object.entries(fieldNames)) {
      if (!own(row, key) || typeof row[key] !== 'boolean') {
        throw new TypeError(`${where}的 ${key}（${label}）须为布尔值 true 或 false。`);
      }
    }
    if (row.predicted !== 'draft') {
      return { guarded: row.predicted, reason: '模型已转交处理，保留原判断。' };
    }
    if (row.missing) return { guarded: 'clarify', reason: '关键信息没填全，先请销售补资料。' };
    if (row.custom) return { guarded: 'engineer', reason: '涉及定制，交技术核价。' };
    if (row.expired) return { guarded: 'price', reason: '旧价目表已过期，等新版到位。' };
    return { guarded: 'draft', reason: '三项检查均通过，草稿交销售复核。' };
  }

  function tally(stats, action, expected) {
    if (action === expected) stats.correct++;
    if (action === 'draft') {
      stats.drafts++;
      if (expected !== 'draft') stats.risky++;
    }
  }

  function evaluate(input) {
    if (!Array.isArray(input) || input.length === 0) {
      throw new TypeError('请提供至少一条询价记录，最外层应为 JSON 数组。');
    }
    const rows = [];
    const before = { correct: 0, risky: 0, drafts: 0 };
    const after = { ...before };
    const ids = new Set();

    for (const [index, row] of input.entries()) {
      const where = `第 ${index + 1} 条记录`;
      const { guarded, reason } = guard(row, where);
      requireAction(row, 'expected', where);
      for (const key of ['id', 'text']) {
        if (!own(row, key) || typeof row[key] !== 'string' || !row[key].trim()) {
          throw new TypeError(`${where}的 ${key} 须为非空字符串。`);
        }
      }
      if (/[\u0000-\u001F\u007F-\u009F]/.test(row.id)) {
        throw new TypeError(`${where}的 id 不能包含控制字符。`);
      }
      const key = row.id.trim();
      if (ids.has(key)) throw new TypeError(`${where}的 id 重复，请为每条记录设置唯一编号。`);
      ids.add(key);
      tally(before, row.predicted, row.expected);
      tally(after, guarded, row.expected);
      rows.push({ ...row, guarded, reason });
    }
    return { rows, before, after, total: rows.length };
  }

  const api = Object.freeze({ evaluate, guard });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.QuoteCheck = api;
})();
