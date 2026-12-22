'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, '..', 'src', name), 'utf8');
const makeTrial = new Function('"use strict";\n' + read('trial.js') + '\nreturn makeTrial;')();
const {raw, map} = makeTrial();
const {sdtm: s, links, issues} = map(raw);
const spec = JSON.parse(read('trial.json'));
const id = n => 'LUMEN-301-' + String(n).padStart(3, '0');
const date = v => Date.parse(v + 'T00:00:00Z') / 86400000;
const diff = (a, b) => date(a) - date(b);
const isRemission = r => ['CR', 'CRh', 'CRi'].includes(r.RSSTRESC);
const summary = {};
const subjects = new Map(s.DM.map(r => [r.USUBJID, {}]));

// Subject streams and revision resolution are independent of mapping invocation and input order.
assert.deepEqual(makeTrial().raw, raw);
const reverse = Object.fromEntries(Object.entries(raw).map(([name, rows]) => [name, rows.slice().reverse()]));
assert.deepEqual(map(reverse).sdtm, s);
assert.deepEqual(map(raw), {sdtm: s, links, issues});
for (const [table, rows] of Object.entries(raw)) {
  const seen = new Set();
  for (const r of rows) {
    assert.ok(r.ROWID && !seen.has(r.ROWID), table + ' row locator');
    seen.add(r.ROWID);
    assert.ok(subjects.has(r.ID), table + ' ' + r.ID);
    assert.ok(Object.values(r).every(x => x === null || typeof x === 'string' || Number.isFinite(x)));
  }
}
for (const note of spec.notes) for (const ref of note.refs) assert.ok(spec.sources[ref], ref);
for (const [name, rows] of Object.entries(s)) {
  const mapping = spec.mapping[name];
  assert.ok(raw[mapping.source], name + ' primary source');
  const keys = Object.keys(rows[0]);
  assert.deepEqual(Object.keys(mapping.fields).sort(), keys.slice().sort(), name + ' mapping coverage');
  const upstream = new Set(links[name].flat().map(([table]) => table));
  for (const key of Object.values(mapping.fields).flat()) {
    assert.ok([...upstream].some(table => key in raw[table][0]), name + ' source field ' + key);
  }
  rows.forEach((r, i) => {
    const patient = subjects.get(r.USUBJID);
    const group = (patient[name] ??= []);
    assert.equal(r.STUDYID, 'LUMEN-301');
    assert.equal(r.DOMAIN, name);
    assert.deepEqual(Object.keys(r), keys);
    if (name !== 'DM') assert.equal(r[name + 'SEQ'], group.length + 1, name + ' sequence');
    assert.equal(links[name][i][0][0], mapping.source);
    for (const [table, row] of links[name][i]) {
      assert.equal(raw[table][row].ID, r.USUBJID, name + ' subject-specific provenance');
    }
    assert.ok(Object.values(r).every(x => x === null || typeof x === 'string' || Number.isFinite(x)));
    group.push(r);
  });
}
const randomized = [];
const deaths = new Map();
const delayedCR = [];
const rawByDate = new Map(raw.RAWRESP.map(r => [r.ID + r.ASSESSED, r]));
const counts = {treated: 0, wrongArm: 0, remission: 0, strictBy60: 0, strictEver: 0};
for (const [key, p] of subjects) {
  assert.equal(p.DM.length, 1, key + ' has exactly one demographics row');
  const dm = p.DM[0];
  const event = term => p.DS.find(r => r.DSDECOD === term);
  assert.ok(dm.AGE >= 18 && dm.AGEU === 'YEARS');
  assert.equal(p.DS.filter(r => r.DSDECOD === 'RANDOMIZED').length, 1);
  randomized.push(dm.ARMCD);
  const rand = event('RANDOMIZED').DSSTDTC;
  assert.ok(rand >= '2025-01-01' && rand <= '2025-04-30');
  assert.ok(dm.RFPENDTC <= '2026-09-30');
  assert.equal(p.SS[0].SSDTC, rand);
  assert.equal(p.SS.at(-1).SSDTC, dm.RFPENDTC);
  assert.equal(p.SS.at(-1).SSSTRESC, dm.DTHDTC ? 'DEAD' : 'ALIVE');
  assert.equal(event('DEATH')?.DSSTDTC ?? null, dm.DTHDTC);
  if (dm.DTHDTC) {
    assert.equal(dm.DTHDTC, dm.RFPENDTC);
    assert.equal(dm.DTHFL, 'Y');
    const duration = diff(dm.DTHDTC, rand) + 1;
    if (!deaths.has(duration)) deaths.set(duration, []);
    deaths.get(duration).push(key);
  } else {
    assert.equal(event('LAST CONTACT').DSSTDTC, dm.RFPENDTC);
    assert.equal(dm.DTHFL, null);
  }
  for (const [name, rows] of Object.entries(p)) {
    for (const r of rows) {
      for (const [field, value] of Object.entries(r)) {
        if (field.endsWith('DTC') && value != null) {
          if (value.length === 7) {
            assert.equal(field, 'AESTDTC');
            assert.equal(r.AESTDY, null);
            continue;
          }
          assert.equal(new Date(date(value) * 86400000).toISOString().slice(0, 10), value);
          assert.ok(value >= dm.RFICDTC && value <= dm.RFPENDTC, key + ' ' + field);
          if (dm.DTHDTC && !['SS', 'DM', 'DS'].includes(name)) assert.ok(value < dm.DTHDTC);
        }
        if (field.endsWith('DY')) {
          const source = r[field.slice(0, -2) + 'DTC'];
          const distance = source?.length === 10 && dm.RFSTDTC ? diff(source, dm.RFSTDTC) : null;
          const expected = distance == null ? null : distance < 0 ? distance : distance + 1;
          assert.equal(value, expected, key + ' ' + field);
          assert.notEqual(value, 0);
        }
      }
      if (r[name + 'STDTC'] && r[name + 'ENDTC']) assert.ok(r[name + 'STDTC'] <= r[name + 'ENDTC']);
    }
  }
  const ex = p.EX || [];
  assert.equal(ex.length, p.EC.filter(r => r.ECOCCUR === 'Y').length);
  for (const row of p.EC.filter(r => r.ECOCCUR === 'N')) assert.equal(row.ECDOSE, null);
  if (ex.length) {
    counts.treated++;
    assert.equal(dm.RFSTDTC, ex[0].EXSTDTC);
    assert.equal(dm.RFXSTDTC, dm.RFSTDTC);
    assert.equal(dm.RFXENDTC, ex.at(-1).EXENDTC);
    assert.equal(diff(dm.RFXSTDTC, rand), 1);
    assert.equal(dm.ACTARM, ex[0].EXTRT);
    if (dm.ACTARMCD !== dm.ARMCD) counts.wrongArm++;
    ex.forEach((r, j) => {
      assert.ok(r.EXDOSE > 0);
      assert.equal(r.EXTRT, dm.ACTARM);
      assert.equal(r.EXDOSE, p.EC.find(v => v.ECLNKID === r.EXLNKID).ECDOSE);
      if (j) assert.ok(ex[j - 1].EXENDTC < r.EXSTDTC);
    });
  } else {
    assert.equal(dm.ACTARM, null);
    assert.equal(dm.RFSTDTC, null);
    assert.equal(dm.ARMNRS, 'ASSIGNED, NOT TREATED');
  }
  assert.deepEqual(p.GF.map(r => r.GFSYM).sort(), ['FLT3', 'NPM1']);
  for (const r of p.GF) {
    assert.ok(r.GFDTC < rand);
    if (r.GFSTAT === 'NOT DONE') {
      assert.equal(r.GFSTRESC, null);
      assert.ok(r.GFREASND);
    } else assert.ok(['POSITIVE', 'NEGATIVE'].includes(r.GFSTRESC));
  }
  for (const r of p.LB || []) {
    if (r.LBORRES == null) {
      assert.equal(r.LBSTAT, 'NOT DONE');
      assert.equal(r.LBSTRESN, null);
    } else if (r.LBORRES.startsWith('<')) {
      assert.equal(r.LBSTRESN, null);
      assert.equal(r.LBSTRESC, '<0.1');
    } else {
      const factor = r.LBORRESU === 'cells/uL' ? 1000 : 1;
      assert.equal(r.LBSTRESN, Number(r.LBORRES) / factor);
      assert.equal(r.LBSTRESU, '10^9/L');
    }
    if (r.LBDTC === dm.RFSTDTC) assert.equal(r.LBTPT, 'PREDOSE');
  }
  const rs = p.RS || [];
  assert.equal(new Set(rs.map(r => r.VISITNUM)).size, rs.length);
  const response = rs.find(isRemission), cr = rs.find(r => r.RSSTRESC === 'CR');
  if (response) {
    counts.remission++;
    assert.ok(diff(response.RSDTC, rand) < 60, key + ' initial remission by inclusive day 60');
    if (dm.DTHDTC) assert.ok(response.RSDTC < dm.DTHDTC);
  }
  if (cr) {
    counts.strictEver++;
    if (diff(cr.RSDTC, rand) < 60) counts.strictBy60++;
    else delayedCR.push(key);
  }
  for (const r of rs) {
    const form = rawByDate.get(key + r.RSDTC);
    if (r.RSSTRESC === 'NE') {
      assert.equal(form.ADEQUATE, 'N');
      assert.equal(form.MARROW_PCT, null);
      continue;
    }
    assert.equal(form.ADEQUATE, 'Y');
    const lab = code => p.LB.find(x => x.LBDTC === r.RSDTC && x.LBTESTCD === code).LBSTRESN;
    assert.equal(form.ANC, lab('NEUT'));
    assert.equal(form.PLT, lab('PLAT'));
    if (isRemission(r)) {
      assert.ok(form.MARROW_PCT < 5 && form.CIRC_BLAST === 'N' && form.EXTRAMED === 'N' && form.SUPPORT7 === 'N');
      const expected = form.ANC >= 1 && form.PLT >= 100 ? 'CR' :
        form.ANC >= 0.5 && form.PLT >= 50 ? 'CRh' : 'CRi';
      assert.equal(r.RSSTRESC, expected);
    } else if (r.RSSTRESC === 'RELAPSE') {
      assert.ok(response && response.RSDTC < r.RSDTC && form.MARROW_PCT >= 5);
      assert.equal(r, rs.at(-1));
    } else assert.ok(r.RSSTRESC === 'NR' && form.MARROW_PCT > 25);
  }
  for (const r of p.PR || []) {
    assert.ok(response && response.RSDTC < r.PRSTDTC);
    assert.ok(r.PRSTDTC > dm.RFXENDTC);
  }
  for (const r of (p.CM || []).filter(row => row.CMCAT === 'SUBSEQUENT THERAPY')) {
    assert.ok(r.CMSTDTC > dm.RFXENDTC);
  }
}
assert.deepEqual([...subjects.keys()], Array.from({length: 120}, (_, n) => id(n + 1)), 'designed randomized cohort');
for (let i = 0; i < randomized.length; i += 4) assert.equal(randomized.slice(i, i + 4).sort().join(''), 'CCEE');
assert.deepEqual(delayedCR, [11, 20, 31, 46].map(id), 'explicit strict CR teaching exceptions');
assert.equal(counts.wrongArm, 1, 'designed single wrong-arm exposure');
assert.ok(deaths.get(401).includes(id(1)) && deaths.get(401).includes(id(8)), 'tied deaths across arms');
const first = subjects.get(id(1));
assert.equal(first.GF.find(r => r.GFSYM === 'FLT3').GFSTRESC, 'POSITIVE');
assert.equal(first.DM[0].ARM, 'Experimental');
assert.ok(first.PR[0].PRSTDTC < first.RS.at(-1).RSDTC && first.RS.at(-1).RSDTC < first.CM.at(-1).CMSTDTC);
const blood = first.LB.filter(r => r.LBTESTCD === 'NEUT');
assert.deepEqual(blood.filter(r => r.LBDY <= 1).map(r => r.LBSTRESN), [0.84, 1.06, 1.32]);
assert.deepEqual(blood.filter(r => Math.abs(r.LBDY - 29) <= 3).map(r => r.LBDY), [28, 30]);
const from = r => links.LB[s.LB.indexOf(r)].filter(([name]) => name === 'RAWLAB').map(([, i]) => raw.RAWLAB[i]);
const retained = from(blood.find(r => r.LBDY === 1));
assert.deepEqual(retained.map(r => r.REV), [2, 1], 'accepted correction followed by superseded record');
const [before, after, repeat1, repeat2, edge, outside] = first.AE;
assert.ok(before.AEGRPID === after.AEGRPID && before.AETOXGR < after.AETOXGR);
assert.ok(repeat1.AEGRPID !== repeat2.AEGRPID && repeat1.AEDECOD === repeat2.AEDECOD);
assert.equal(diff(edge.AESTDTC, first.DM[0].RFXENDTC), 30);
assert.equal(diff(outside.AESTDTC, first.DM[0].RFXENDTC), 31);
assert.ok(subjects.get(id(4)).LB.some(r => r.LBSTRESN === 0 && r.LBTPT === 'PREDOSE'));
assert.equal(subjects.get(id(5)).GF[0].GFSTRESC, null);
assert.equal(subjects.get(id(7)).LB, undefined);
assert.equal(subjects.get(id(7)).VS, undefined);
assert.ok(subjects.get(id(9)).AE.some(r => r.AESTDTC.length === 7 && r.AESTDY == null));
const ninth = subjects.get(id(9));
assert.equal(diff(ninth.RS.find(isRemission).RSDTC, ninth.DS[0].DSSTDTC) + 1, 60);
assert.deepEqual(subjects.get(id(14)).RS.map(r => r.RSSTRESC), ['CR', 'CR', 'NE', 'NE', 'RELAPSE']);
assert.ok(subjects.get(id(16)).DM[0].DTHDTC > '2026-06-30');
const edited = {...retained[0], ROWID: 'LAB-DISPUTED', RESULT: '999'};
const conflict = map({...raw, RAWLAB: [...raw.RAWLAB, edited]});
assert.ok(conflict.issues.some(note => note.includes('conflicting final revisions')));
const remaining = conflict.sdtm.LB.filter(r => r.USUBJID === id(1) && r.LBREFID === edited.ACCESSION);
assert.deepEqual(remaining.map(r => r.LBTESTCD), ['PLAT'], 'quarantine only the disputed analyte');
for (const [name, rows] of Object.entries(s)) summary[name] = rows.length;
console.log('Trial generator, record provenance, chronology, laboratory units and clinical cases passed.');
console.log({counts, domains: summary, delayedCR, issues});
