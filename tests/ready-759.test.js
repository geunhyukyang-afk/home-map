require('./_page');
// 상용화 점검(2026-12-29)에서 고친 것이 되돌아가지 않게 막는다.
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('보험 사진 읽기는 앱 안의 도구만 쓴다', () => {
  const s = R('app/insurance.js');
  A.ok(!/jsdelivr|unpkg|cdnjs/.test(s));
  for (const f of ['tesseract.min.js', 'worker.min.js', 'tesseract-core-simd-lstm.wasm.js']) { A.ok(s.includes(f), f); A.ok(fs.existsSync(path.join(__dirname, '../app/doc', f)), f); }
  A.ok(fs.existsSync(path.join(__dirname, '../app/doc/kor.traineddata.gz')));
});
test('탈퇴 안내는 실제로 지우는 것과 같다', () => {
  const s = R('app/core.js');
  A.ok(!s.includes('문의 삭제는 운영자에게 별도로'));
  A.ok(s.includes("fdb.collection('reports').where('uid','==',u)") && s.includes('보낸 문의</li><li>이 휴대전화에 남은 아직 보내지 않은 값'));
});
test('점수 기준과 자료 허락 안내가 화면 아래에 있다', () => {
  const s = R('app/index.html');
  A.ok(s.includes('<summary>점수와 후기 보는 기준</summary>') && s.includes('센 값은 저장하지 않습니다'));
  A.ok(s.includes('https://www.openstreetmap.org/copyright') && s.includes('https://www.youtube.com/t/terms'));
  A.ok(R('app/facts/README.md').includes('ODbL'));
});
test('화면 아래에 운영자와 문의 메일만 작게 보인다', () => {
  const s = R('app/index.html'), op = s.match(/<p class="ftOp">([\s\S]*?)<\/p>/);
  A.ok(op && op[1].replace(/<[^>]*>/g, '') === '운영자 근혁 · 문의 geunhyukyang@gmail.com');
});
