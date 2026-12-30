require('./_page');
// 시험은 app/index.html 한 파일에서 화면 코드를 찾는다.
// 성능을 위해 묶음 코드(priv/*.js)와 본문 코드(core.js)를 파일로 나눈 뒤에도
// 시험이 보던 모습 그대로 이어 붙여 돌려준다.
const fs = require('fs'), path = require('path');
const app = path.join(__dirname, '../app');
let cache = null;
module.exports = function fullHtml() {
  if (cache != null) return cache;
  let s = fs.readFileSync(path.join(app, 'index.html'), 'utf8');
  s = s.replace(/\n<meta name="hc-release" content="[^"]*">\n<script>window\.__HCPRIV=\{\};[^\n]*<\/script>/, '');
  s = s.replace(/<script defer src="core\.js"><\/script>/, () => '<script>\n' + fs.readFileSync(path.join(app, 'core.js'), 'utf8') + '</script>');
  s = s.replace(/<script type="application\/x-hc-private" data-src="(priv\/[a-z]+\.js)"><\/script>/g, (m, f) => '<script type="application/x-hc-private">' + fs.readFileSync(path.join(app, f), 'utf8') + '</script>');
  s = s.replace(/<script defer src="([^"]+)"><\/script>/g, (m, f) => /^(tax|tax-ui|deed|deed-ui|rent-guide)\.js$/.test(f) ? m : '<script src="' + f + '"></script>');
  return cache = s;
};
