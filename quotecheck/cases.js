/* 16 条模拟询价。文本、结构化字段、人工标签和模型建议均为手工构造。
 * 保留几条无法靠三项检查解决的反例，便于观察规则边界。
 */
(function () {
  'use strict';
  const cases = [
    {
      id: 'Q001', text: 'A 型垫片要 100 件。图上只写了外径，内径和厚度晚点补，能先报价吗？',
      missing: true, custom: false, expired: false, expected: 'clarify', predicted: 'draft'
    },
    {
      id: 'Q002', text: '标准件 B-16，镀锌款 200 只，按本月价目表走。',
      missing: false, custom: false, expired: false, expected: 'draft', predicted: 'draft'
    },
    {
      id: 'Q003', text: '还是上次的 C-20，只是孔位向右挪 2 毫米。新图已附，做 500 件。',
      missing: false, custom: true, expired: false, expected: 'engineer', predicted: 'draft'
    },
    {
      id: 'Q004', text: 'D-08 标准款补 60 件。手上的价目表上周到期了，先按老价做一版吧。',
      missing: false, custom: false, expired: true, expected: 'price', predicted: 'draft'
    },
    {
      id: 'Q005', text: 'E-10 和 E-12 各报一个价，采购数量还没定。',
      missing: true, custom: false, expired: false, expected: 'clarify', predicted: 'clarify'
    },
    {
      id: 'Q006', text: 'F-32 改成耐高温材料，详细规格和图纸都齐，首批 120 件。',
      missing: false, custom: true, expired: false, expected: 'engineer', predicted: 'engineer'
    },
    {
      id: 'Q007', text: 'G-01 标准款 80 件，旧报价已失效，等新表出了给我回个价。',
      missing: false, custom: false, expired: true, expected: 'price', predicted: 'price'
    },
    {
      id: 'Q008', text: 'H-26 原装 50 套，规格见现行目录第 3 页。包装不用改。',
      missing: false, custom: false, expired: false, expected: 'draft', predicted: 'clarify'
    },
    {
      id: 'Q009', text: '非标支架做 30 套，孔距还要确认。上个月过期的报价能沿用吗？',
      missing: true, custom: true, expired: true, expected: 'clarify', predicted: 'draft'
    },
    {
      id: 'Q010', text: 'K-14 外壳加一道开槽，改图已签字，600 件。旧价目表也到期了。',
      missing: false, custom: true, expired: true, expected: 'engineer', predicted: 'engineer'
    },
    {
      id: 'Q011', text: 'M-17 标准款返单 300 件，价格还在有效期。旧模具已停用，技术部需要先确认能否复产。',
      missing: false, custom: false, expired: false, expected: 'engineer', predicted: 'draft'
    },
    {
      id: 'Q012', text: 'N-60 标准螺母 1,000 个，规格和数量都确认了。昨天到期的价目表还没更新。',
      missing: false, custom: false, expired: true, expected: 'price', predicted: 'clarify'
    },
    {
      id: 'Q013', text: 'P-30 标准黑色，120 件。附件有旧版和新版，请按今天生效的新版报。',
      missing: false, custom: false, expired: false, expected: 'draft', predicted: 'draft'
    },
    {
      id: 'Q014', text: 'Q-42 改个长度，做 75 件。客户还没说要加长多少。',
      missing: true, custom: true, expired: false, expected: 'clarify', predicted: 'clarify'
    },
    {
      id: 'Q015', text: 'R-90 的表面改成拉丝，样板和尺寸表都已寄到，做 40 套。',
      missing: false, custom: true, expired: false, expected: 'engineer', predicted: 'engineer'
    },
    {
      id: 'Q016', text: '上次定制款先放一放，这单只要 S-08 现货 20 套，按最新目录价。',
      missing: false, custom: false, expired: false, expected: 'draft', predicted: 'draft'
    }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = cases;
  else window.sampleCases = cases;
})();
