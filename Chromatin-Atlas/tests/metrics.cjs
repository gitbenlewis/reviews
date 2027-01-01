'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {runInThisContext} = require('node:vm');

const atlasMetrics = runInThisContext(fs.readFileSync(path.join(__dirname, '../src/metrics.js'), 'utf8') + '\natlasMetrics');
const data = JSON.parse(fs.readFileSync(0, 'utf8'));
const m = atlasMetrics(data);
const values = m.exercises();
assert.equal(m.compatible('ENCFF001TOL'), false);
assert.equal(m.compatible('ENCFF333TAT'), true);
assert.equal(m.overlaps(data.locus.end, data.locus.end + 10), false);
assert.equal(m.overlaps(data.locus.start - 10, data.locus.start), false);
assert.deepEqual(m.merge([[1,10], [4,7], [2,10], [12,15], [10,11]], 3, 13), [[3,11], [12,13]]);
assert.deepEqual(m.intersect([[1,3], [5,10]], [[3,5], [9,11]]), [[9,10]]);
const row = data.locus.tracks[0].peaks[0];
assert.equal(m.summit(row), row[0] + row[8]);
assert.equal(m.summit([...row.slice(0,8), -1]), null);

const cg = m.joinCpGs();
assert.equal(cg.common.length + cg.union, m.total(cg.counts));
assert.equal(cg.common.length, m.joinCpGs(1, '+').common.length + m.joinCpGs(1, '-').common.length);
assert.ok(cg.common.some(r => r.calls.some(c => c[4] === 0)));
assert.ok(cg.all.some(r => r.calls.includes(null) && !r.pass.every(Boolean)));
assert.ok(m.joinCpGs(1, 'both', true).common.length < cg.common.length);
const high = m.joinCpGs(10);
assert.ok(high.common.every(r => r.calls.every(c => c[3] >= 10)));
const noData = m.joinCpGs(Infinity);
assert.equal(noData.common.length, 0);
assert.ok(noData.averages.every(v => v.site === null && v.weighted === null));

const paper = data.histones.paperByFamily;
const family = row => data.sites.proteins[row[0]].family;
const flagged = m.overlapsByLabel.map(x => x.row);
assert.equal(flagged.length, new Set(flagged).size);
for (const {row,related} of m.overlapsByLabel) {
  assert.notEqual(row[6],'1b');
  assert.ok(related.length && related.every(x => x[6]!=='1b' && x[0]===row[0] && x[2]===row[2] && x[4]!==row[4]));
}
const alternate = m.overlapsByLabel.map(x => x.alternative);
assert.equal(new Set(alternate).size, alternate.length);
for (const {row,related,alternative} of m.overlapsByLabel) {
  if (alternative === row) continue;
  assert.ok(related.includes(alternative));
  assert.equal(alternative[6], '1a');
  assert.ok(related.every(r=>paper.classes.indexOf(row[6])<paper.classes.indexOf(r[6])));
}
for (const [key,row] of Object.entries(paper.rows)) {
  const cells = data.sites.rows.filter(x=>family(x)===key);
  assert.equal(cells.length - flagged.filter(x=>family(x)===key).length, m.total(row));
  const retained = cells.filter(x=>!alternate.includes(x));
  assert.deepEqual(paper.classes.map(k=>retained.filter(x=>x[6]===k).length),row);
}
const compared = paper.classes.map(k => data.sites.rows.filter(x=>x[6]===k).length - flagged.filter(x=>x[6]===k).length);
assert.notDeepEqual(compared, paper.classes.map((_,i)=>m.total(Object.values(paper.rows).map(row=>row[i]))));

const map = m.matrix(5000);
assert.equal(map.count, m.matrix(10000).count);
assert.equal(map.raw(15, 7), map.raw(7, 15));
assert.equal(map.balanced(15, 7), map.raw(15, 7)/(map.scale[15]*map.scale[7]));
assert.equal(map.raw(0, map.n-1), 0);
assert.equal(map.expected.at(-1), 0);
assert.equal(map.oe(0, map.n-1), null);
assert.equal(map.crossing(1, 2), null);
for (let d=0; d<map.n; d++) {
  const ratios = Array.from({length:map.n-d}, (_, i) => map.oe(i,i+d)).filter(x => x !== null);
  if (ratios.length) assert.ok(Math.abs(m.total(ratios)/ratios.length - 1) < 1e-12);
}
for (const invalid of [0, null]) {
  map.scale[0] = invalid;
  const masked = m.matrix(5000);
  assert.equal(masked.balanced(1,0), null);
  assert.equal(masked.oe(0,1), null);
  assert.equal(masked.expected.at(-1), null);
  assert.equal(masked.expected.at(-2), masked.balanced(1,map.n-1));
}
process.stdout.write(JSON.stringify(values));
