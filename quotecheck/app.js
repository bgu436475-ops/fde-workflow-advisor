(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const put = (id, value) => { $(id).textContent = value; };
  const labels = { draft: '报价草稿', clarify: '补资料', engineer: '技术核价', price: '等价目表' };
  const risky = row => row.guarded === 'draft' && row.expected !== 'draft';
  const blocked = row => row.guarded !== row.predicted;
  const filters = {
    all: () => true,
    caught: blocked,
    miss: risky,
    diff: row => row.guarded !== row.expected,
  };
  const controls = [...document.querySelectorAll('[data-filter]')];
  const pageSize = 8;
  const isNarrow = () => window.matchMedia('(max-width:970px)').matches;
  const create = (tag, text, cls) => {
    const node = document.createElement(tag);
    node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };

  let original, records, selected, report, demo, page, filter;

  function reset(data, isDemo) {
    const result = QuoteCheck.evaluate(data); // validate before replacing a working set
    original = data;
    records = data.map(row => ({ ...row }));
    report = result;
    demo = isDemo;
    page = 0;
    filter = 'all';
    selected = 0;
    $('error').hidden = true;
    put('explainer', demo
      ? '这批询价单和模型建议都是模拟的。加上三道检查，再点「仍误放」，找出规则没管到的那一单。'
      : '这里回放你导入的分流结果。原始记录留在浏览器，刷新页面就会清空。');
    render();
  }

  function render() {
    const changes = records.filter((row, i) => row.predicted !== original[i].predicted).length;
    const name = demo ? '手工模拟' : '本地导入';
    put('dataset', name + ' · ' + report.total + ' 条询价' + (changes ? ' · 已改 ' + changes + ' 条' : ''));
    for (const [id, key] of [['risk','risky'], ['match','correct'], ['draft','drafts']]) {
      put(id + '-a', report.before[key]);
      put(id + '-b', report.after[key]);
    }
    controls.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.filter === filter)));
    const indexes = [];
    report.rows.forEach((row, i) => { if (filters[filter](row)) indexes.push(i); });
    const pages = Math.ceil(indexes.length / pageSize);
    page = Math.max(0, Math.min(page, pages - 1));
    const visible = indexes.slice(page * pageSize, (page + 1) * pageSize);
    if (!visible.includes(selected)) selected = visible[0];
    $('rows').replaceChildren();
    if (!visible.length) $('rows').append(create('p','当前筛选下没有订单。','empty'));
    for (const i of visible) {
      const row = report.rows[i];
      const b = create('button', '', 'row');
      b.setAttribute('aria-current', String(selected === i));
      const code = create('span', row.id, 'code');
      code.title = row.id;
      const route = create('span', labels[row.guarded], 'route');
      route.dataset.tone = tone(row);
      b.append(code, create('span', row.text, 'snippet'), create('span', labels[row.predicted], 'route'), route);
      b.addEventListener('click', () => {
        selected = i;
        for (const other of $('rows').children) other.setAttribute('aria-current', String(b === other));
        detail();
        if (isNarrow()) $('detail').focus();
      });
      $('rows').append(b);
    }
    $('pager').hidden = pages <= 1;
    put('position', (page + 1) + ' / ' + pages);
    $('prev').disabled = page === 0;
    $('next').disabled = page + 1 >= pages;
    detail();
  }

  function tone(row) {
    if (risky(row)) return 'alert';
    if (row.guarded !== row.expected) return 'diff';
    return blocked(row) ? 'ok' : '';
  }

  function detail() {
    $('detail').hidden = selected === undefined;
    if (selected === undefined) return;
    const row = report.rows[selected];
    put('case-id', row.id);
    put('request', row.text);
    const conditions = [
      [row.missing, '资料缺项', '资料齐全'],
      [row.custom, '定制件', '标准件'],
      [row.expired, '价目表已过期', '价目表有效']
    ];
    $('flags').replaceChildren(...conditions.map(([on, yes, no]) => create('span', on ? yes : no, on ? 'on' : '')));
    $('pick').value = row.predicted;
    put('expected', labels[row.expected]);
    put('outcome', labels[row.guarded]);
    const status = tone(row);
    $('verdict').dataset.tone = status;
    put('result', {
      alert: '仍误放 · 这单得先交给人',
      diff: '去向与人工标注不符',
      ok: '拦截成功 · 与人工标注一致',
      '': '与人工标注一致'
    }[status]);
    let explanation = row.reason;
    if (risky(row)) explanation = demo && row.id === 'Q011'
      ? '资料、规格和价目表全过了，旧模具却已经停用。再加一条「模具可用」检查之前，先让技术确认能不能复产。'
      : '三项检查都没挡住这单。请核对输入和人工标注，再确认是否遗漏了业务条件。';
    put('why', explanation);
    $('undo').disabled = row.predicted === original[selected].predicted;
  }

  function revise(action) {
    records[selected].predicted = action;
    report = QuoteCheck.evaluate(records);
    // Keep the edited order visible even after it stops matching the filter.
    if (!filters[filter](report.rows[selected])) {
      filter = 'all';
      page = Math.floor(selected / pageSize);
    }
    render();
  }

  function download(filename, data) {
    const a = document.createElement('a');
    const blob = new Blob([JSON.stringify(data, null, 2) + '\n'], {type:'application/json'});
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }

  controls.forEach(btn => btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    page = 0;
    selected = undefined;
    render();
    if (isNarrow() && filter === 'miss' && report.after.risky === 1) $('detail').focus();
  }));
  $('back').onclick = () => $('rows').querySelector('[aria-current="true"]')?.focus();
  $('pick').onchange = e => revise(e.target.value);
  $('undo').onclick = () => revise(original[selected].predicted);
  $('prev').onclick = () => { page--; render(); $('list-title').scrollIntoView({block:'start'}); };
  $('next').onclick = () => { page++; render(); $('list-title').scrollIntoView({block:'start'}); };
  $('restore').onclick = () => reset(sampleCases, true);
  $('sample').onclick = () => download('quotecheck-sample.json', sampleCases);
  $('report').onclick = () => download('quotecheck-report.json', report);
  $('upload').onclick = () => $('input').click();
  $('input').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    $('upload').disabled = true;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error('网页支持 2 MB 以内的 JSON 文件。更大的文件请用命令行运行。');
      const data = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
      reset(data, false);
    } catch (err) {
      put('error', err instanceof SyntaxError ? 'JSON 格式有误。请按样例检查引号、括号和逗号。' : err.message);
      $('error').hidden = false;
    } finally {
      $('upload').disabled = false;
    }
  };
  reset(sampleCases, true);
  // Static demo links never include data imported by a visitor.
  if (location.hash === '#Q011') {
    filter = 'miss';
    render();
    $('detail').scrollIntoView({block:'start'});
  }
})();
