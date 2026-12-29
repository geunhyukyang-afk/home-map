// 지금 규칙에 추천 맛집 규칙(picks.rules)을 넣은 글을 내놓는다. 시험할 때: node tools/rules-sim/with-picks.js > /tmp/picks.rules
'use strict';
const fs = require('fs'), path = require('path');
const base = fs.readFileSync(path.join(__dirname, '../../app/firestore.rules'), 'utf8'), add = fs.readFileSync(path.join(__dirname, 'picks.rules'), 'utf8'), at = '    match /couples/{cid} {';
if (base.split(at).length !== 2) throw Error('넣을 자리를 찾지 못함');
process.stdout.write(base.includes('match /picks/{id}') ? base : base.replace(at, () => add + at));
