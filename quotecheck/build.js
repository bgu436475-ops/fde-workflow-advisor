'use strict';

// Self-contained demo. Keep exactly one copy of the business rules.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Script } = require('node:vm');
const read = filename => readFileSync(join(__dirname, filename), 'utf8');
const js = ['engine.js', 'cases.js', 'app.js'].map(read).join('\n;\n');
new Script(js);
const output = read('index.html')
  .replace('href="check.svg"', () => 'href="data:image/svg+xml;base64,' + Buffer.from(read('check.svg')).toString('base64') + '"')
  .replace('src="check.svg"', () => 'src="data:image/svg+xml;base64,' + Buffer.from(read('check.svg')).toString('base64') + '"')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + read('style.css') + '\n</style>')
  .replace(/<script src="(?:engine|cases|app)\.js" defer><\/script>/g, '')
  .replace('</body>', () => '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>\n</body>');
if (/src="(?!data:)|href="(?:check\.svg|style\.css)"/.test(output)) {
  throw new Error('页面仍有未嵌入的资源。');
}
process.stdout.write(output);
