/* LUMEN-301 is fictional. The raw export and every tabulation are built locally. */
function makeTrial() {
  const study = 'LUMEN-301', ms = 86400000;
  const epoch = Date.UTC(2025, 0, 1);
  const horizon = (Date.UTC(2026, 8, 30) - epoch) / ms;
  const iso = n => new Date(epoch + n * ms).toISOString().slice(0, 10);
  const pad = (n, width = 2) => String(n).padStart(width, '0');
  const raw = Object.fromEntries([
    'RAWEDC', 'RAWDISP', 'RAWDOSE', 'RAWLAB', 'RAWVITAL', 'RAWAE',
    'RAWBIO', 'RAWRESP', 'RAWMED', 'RAWPROC', 'RAWSTATUS'
  ].map(name => [name, []]));

  // Independent subject streams keep one participant's teaching cases from perturbing others.
  function stream(seed) {
    let state = seed;
    return function draw(n) {
      state = (1664525 * state + 1013904223) >>> 0;
      return Math.floor(n * state / 4294967296);
    };
  }
  const randomize = stream(3012025);
  const blocks = ['EECC', 'ECEC', 'ECCE', 'CEEC', 'CECE', 'CCEE'];
  const assignment = Array.from({length: 30}, (_, i) =>
    i === 0 ? 'ECCE' : i === 1 ? 'CEEC' : blocks[randomize(6)]).join('');
  // Permute the streams to avoid patterns across neighboring enrollment numbers.
  const seeds = Array.from({length: 120}, (_, i) => 301000 + 7919 * (i + 1));
  for (let j = seeds.length - 1; j > 1; j--) {
    const k = 1 + randomize(j);
    [seeds[j], seeds[k]] = [seeds[k], seeds[j]];
  }
  const products = {C: 'Control', E: 'Experimental'};
  const responseLabels = {
    CR: 'Complete remission', CRh: 'Remission with partial recovery',
    CRi: 'Remission with incomplete recovery', NR: 'No response',
    NE: 'Not evaluable', RELAPSE: 'Hematologic relapse'
  };
  const symptoms = {
    QSY: ['Queasy sensation', 'Upper digestive symptoms', 'Digestive complaints'],
    TIRED: ['Unusually tired', 'Reduced energy', 'General complaints'],
    SKIN: ['Itchy red patches', 'Itchy skin eruption', 'Skin complaints'],
    CHILL: ['Shivering episode', 'Chill symptoms', 'General complaints'],
    PAIN: ['Aching head', 'Head discomfort', 'Neurologic complaints'],
    LOOSE: ['Frequent loose stools', 'Loose stool episodes', 'Digestive complaints']
  };
  const aeTerms = {
    ...symptoms,
    QSY4: ['Persistent vomiting with circulatory collapse', 'Upper digestive crisis', 'Digestive complaints'],
    TIRED4: ['Sudden collapse requiring resuscitation', 'Acute collapse', 'General complaints'],
    SKIN4: ['Extensive blistering with skin loss', 'Extensive skin injury', 'Skin complaints'],
    CHILL4: ['Fever with shock requiring intensive care', 'Febrile circulatory collapse', 'General complaints'],
    PAIN4: ['Loss of consciousness with seizures', 'Neurologic emergency', 'Neurologic complaints'],
    LOOSE4: ['Severe intestinal fluid loss with shock', 'Intestinal fluid loss crisis', 'Digestive complaints']
  };
  const visitNumber = d => d < 0 ? 1 : d === 0 ? 2 : d === 1 ? 3 :
    d <= 10 ? 4 : d <= 18 ? 5 : d <= 28 ? 6 : d <= 31 ? 6.1 :
    d <= 59 ? 7 : 8 + (d - 84) / 56;

  for (let i = 1; i <= 120; i++) {
    const subject = pad(i, 3), ID = study + '-' + subject;
    const draw = stream(seeds[i - 1]);
    const pick = values => values[draw(values.length)];
    const origin = i === 1 ? 0 : i === 120 ? 119 : 4 * Math.floor((i - 1) / 4) + draw(4);
    const date = d => iso(origin + d);
    const limit = horizon - origin;
    const counts = {};
    function emit(name, fields) {
      counts[name] = (counts[name] || 0) + 1;
      raw[name].push({ID, ROWID: name.slice(3) + '-' + subject + '-' + pad(counts[name]), ...fields});
    }

    const arm = assignment[i - 1];
    const actual = [2, 10, 79].includes(i) ? null : i === 3 ? (arm === 'C' ? 'E' : 'C') : arm;
    const positive = i === 1 || draw(100) < 32;
    const risk = pick(['INTERMEDIATE', 'FAVORABLE', 'INTERMEDIATE', 'ADVERSE']);
    emit('RAWEDC', {
      SITE: 'US' + pad(1 + draw(8)), AGE_YRS: String(22 + draw(55)),
      SEX_AT_ENTRY: pick(['Female', 'Male']), COUNTRY: 'USA', PLAN: arm, CONSENT: date(-10),
      DIAGNOSIS: pick(['De novo AML', 'De novo AML', 'Secondary AML']),
      MARROW_PCT: 32 + draw(53), CYTORISK: risk, RISKDATE: date(-3)
    });
    for (const gene of ['FLT3', 'NPM1']) {
      const failed = gene === 'FLT3' ? [5, 31, 78, 103].includes(i) : [21, 94].includes(i);
      const detected = gene === 'FLT3' ? positive : draw(100) < 34;
      emit('RAWBIO', {
        SPECIMEN: 'BM-' + subject, TISSUE: 'Bone marrow', COLLECTED: date(-7), REPORT: date(-2),
        GENE: gene, TARGET: gene === 'FLT3' ? 'Internal tandem duplication' : 'Exon 12 short variant',
        CALL: failed ? null : detected ? 'Detected' : 'Not detected',
        QC: failed ? 'Insufficient material' : 'Pass', METHOD: 'NGS', BUILD: 'GRCh38',
        ASSAY: 'Fictional myeloid panel v3', PIPELINE: '2.4.1'
      });
    }

    // Offsets are elapsed days from randomization. Day 60 is offset 59.
    const earlyDeath = ({2: 8, 19: 13, 45: 21, 89: 16})[i];
    const noAssessment = [2, 7, 10, 19, 45, 79, 89].includes(i);
    const inadequate = [5, 58, 116].includes(i);
    const selected = {
      1: [28, 'CRh', 252, 120, 260, 400],
      3: [56, 'CR', null, null, null, null],
      4: [28, 'CR', null, null, null, null],
      8: [56, 'CR', 308, null, 316, 400],
      9: [59, 'CR', null, null, null, null],
      11: [56, 'CRh', 252, null, 267, 420],
      12: [null, null, null, null, 66, 150],
      13: [28, 'CR', null, 112, null, 225],
      14: [28, 'CR', 196, null, 205, 302],
      15: [56, 'CRi', null, 98, null, null],
      16: [28, 'CR', 196, null, 106, 560],
      17: [28, 'CR', null, null, null, 196],
      18: [28, 'CR', 140, null, 160, 280]
    }[i];
    let response = noAssessment || inadequate || draw(100) >= 71 ? null : pick([28, 28, 56]);
    let initial = response == null ? null : pick(['CR', 'CR', 'CR', 'CRh', 'CRi']);
    let relapse = response && draw(100) < 43 ? 140 + 56 * draw(6) : null;
    let transplant = response && draw(100) < 41 ? 95 + draw(35) : null;
    let salvage = relapse ? relapse + 5 + draw(15) :
      !response && !noAssessment && draw(100) < 76 ? 64 + draw(30) : null;
    let death = earlyDeath ?? (noAssessment ? null :
      relapse ? (draw(100) < 72 ? salvage + 25 + draw(180) : null) :
      response ? (draw(100) < 27 ? 145 + draw(400) : null) :
      (draw(100) < 82 ? 96 + draw(300) : null));
    if (selected) [response, initial, relapse, transplant, salvage, death] = selected;
    const lost = ({5: 117, 7: 22, 10: 15, 15: 325, 37: 130, 62: 182, 79: 12, 91: 266, 102: 328})[i];
    const end = Math.min(death ?? Infinity, lost ?? Infinity, limit);
    if (death !== end) death = null;
    const lastAlive = death == null ? end : end - 1;
    if (relapse > lastAlive) relapse = null;
    if (transplant > lastAlive) transplant = null;
    if (salvage > lastAlive) salvage = null;
    function disposition(d, event, reason) {
      const [YEAR, MONTH, DAY] = date(d).split('-').map(Number);
      emit('RAWDISP', {EVENT: event, REASON: reason, YEAR, MONTH, DAY});
    }
    disposition(0, 'Randomized', 'Randomized');
    const stop = actual ? Math.min(lastAlive, !response && i % 5 === 0 ? 27 : 56) : null;
    function dose(first, last, count) {
      emit('RAWDOSE', {KIT: actual || arm, START: date(first), END: date(last), TABLETS: String(count)});
    }
    if (!actual) {
      dose(1, 1, 0);
      disposition(1, 'Stopped', 'Assigned but did not start');
    } else {
      if ((i === 1 || i % 11 === 0) && stop >= 14) {
        dose(1, 9, 2);
        dose(10, 12, 0);
        dose(13, Math.min(28, stop), 2);
      } else dose(1, Math.min(28, stop), 2);
      if (stop > 28) dose(29, stop, i % 6 === 0 ? 1 : 2);
      const reason = stop === 56 ? 'Completed both cycles' :
        earlyDeath ? 'Clinical deterioration' : stop === lastAlive ? 'Withdrew from follow-up' : 'Investigator decision';
      disposition(stop, stop === 56 ? 'Completed' : 'Stopped', reason);
    }
    disposition(end, death != null ? 'Died' : 'Last contact', death != null ? 'Death' :
      lost === end ? 'Lost to follow-up' : 'End of available follow-up');

    function med(first, last, type, term) {
      if (first > lastAlive) return;
      last = Math.min(last, lastAlive);
      emit('RAWMED', {PRODUCT: term, PURPOSE: type, START: date(first), END: date(last)});
    }
    if (actual && (i === 1 || draw(100) < 73)) med(-2, 6 + draw(20), 'Support', 'Supportive medicine A');
    if (actual && i % 4 === 0) med(9, 17, 'Support', 'Supportive medicine B');
    if (salvage) med(salvage, salvage + 27, 'New therapy', 'Subsequent regimen ' + pick(['S', 'T']));
    if (transplant) {
      emit('RAWPROC', {PROCEDURE: 'Allogeneic stem cell transplant', DATE: date(transplant)});
    }

    function ae(start, finish, code, grade, related, admission, group, partial = false) {
      if (start > lastAlive) return;
      const resolved = finish == null || finish > lastAlive ? null : finish;
      const severity = grade === 1 ? 'Mild' : grade === 2 ? 'Moderate' : 'Severe';
      emit('RAWAE', {
        TERM: aeTerms[code][0], LOCAL_CODE: code, EPISODE: group,
        ONSET: partial ? date(start).slice(0, 7) : date(start),
        RESOLVED: resolved == null ? null : date(resolved), GRADE: grade, INTENSITY: severity,
        SERIOUS: admission ? 'Yes' : 'No', ADMISSION: admission ? 'Yes' : 'No',
        RELATED: related ? 'Yes' : 'No'
      });
    }
    if (i === 1) {
      ae(-4, 0, 'TIRED', 1, false, false, 'A');
      ae(1, 9, 'TIRED', 2, true, false, 'A');
      ae(4, 7, 'QSY', 1, true, false, 'B');
      ae(18, 20, 'QSY', 2, true, false, 'C');
      ae(86, 88, 'CHILL', 2, false, true, 'D');
      ae(87, 89, 'PAIN', 3, false, false, 'E');
    } else if (actual) {
      if ([9, 18, 44, 74, 107].includes(i)) ae(3, 9, 'SKIN', 2, true, false, 'M', true);
      if (i % 8 === 0) {
        ae(-3, 0, 'TIRED', 1, false, false, 'W');
        ae(1, 3, 'TIRED', i % 16 === 0 ? 1 : 2, true, false, 'W');
      }
      const terms = Object.keys(symptoms);
      const n = draw(5);
      for (let j = 0; j < n; j++) {
        const grade = pick([1, 1, 2, 2, 3, 3, 4]);
        const onset = 4 + j * 24 + draw(19);
        const serious = grade === 4 || (grade === 3 && draw(100) < 62);
        const code = terms[(i + j) % terms.length] + (grade === 4 ? '4' : '');
        ae(onset, onset + 1 + draw(5), code, grade, draw(100) < 55, serious, 'F' + (j + 1));
      }
    } else if (i === 10) ae(2, 4, 'PAIN', 1, false, false, 'A');

    function lab(d, code, value, options = {}) {
      const unit = options.perMicro ? 'cells/uL' : '10^9/L';
      const result = value == null ? null : typeof value === 'string' ? value :
        String(options.perMicro ? Math.round(value * 1000) : value);
      emit('RAWLAB', {
        ACCESSION: 'S' + subject + '-' + pad(visitNumber(d)).replace('.', 'P'),
        REV: options.rev || 1, ANALYTE: code, RESULT: result, UNIT: value == null ? null : unit,
        DRAW: date(d), VISIT: visitNumber(d), TIMING: d === 1 ? 'PREDOSE' : null,
        REASON: value == null ? 'Specimen clotted' : null
      });
    }
    function panel(d, anc, platelets) {
      if (i === 7) return;
      if (i === 1 && d === 1) {
        lab(d, 'ANC', 1.18, {perMicro: true});
        lab(d, 'ANC', 1.32, {perMicro: true, rev: 2});
      } else if (i === 6 && d <= 1) lab(d, 'ANC', '<100', {perMicro: true});
      else lab(d, 'ANC', anc, {perMicro: (i + d) % 2 === 0});
      lab(d, 'PLT', platelets, {perMicro: (i + d) % 3 === 0});
    }
    const weight = 48 + draw(49);
    function vital(d) {
      if (i === 7) return;
      emit('RAWVITAL', {
        OBSERVED: date(d), VISIT: visitNumber(d), TIMING: d === 1 ? 'PREDOSE' : null,
        WEIGHT_KG: (weight - (d > 1 ? 1 : 0) + draw(15) / 10).toFixed(1),
        TEMP_C: (36.1 + draw(13) / 10).toFixed(1)
      });
    }
    panel(-5, i === 1 ? 0.84 : draw(205) / 100, 14 + draw(110));
    panel(0, i === 1 ? 1.06 : draw(180) / 100, 14 + draw(110));
    vital(-5);
    vital(0);
    if (actual) {
      panel(1, i === 4 ? 0 : draw(193) / 100, 20 + draw(90));
      vital(1);
      for (const d of [8, 15]) {
        if (d > lastAlive) continue;
        panel(d, i === 6 && d === 8 ? null : draw(62) / 100, 6 + draw(43));
        vital(d);
      }
    }
    const second = response === 59 ? 59 : 56;
    const visits = [28, second];
    if (response) {
      for (let d = 84; d <= (relapse ?? lastAlive); d += 56) visits.push(d);
    }
    for (const d of visits) {
      if (noAssessment || d > lastAlive) break;
      const missing = inadequate || (i === 14 && [84, 140].includes(d)) ||
        (i > 20 && d === 140 && i % 9 === 0 && d !== relapse);
      const status = missing ? 'NE' : d === relapse ? 'RELAPSE' :
        response == null || d < response ? 'NR' :
        d === response || (initial === 'CRi' && i % 3 === 0) ? initial : 'CR';
      const countsAtVisit = {
        CR: [1 + draw(240) / 100, 100 + draw(170)],
        CRh: [0.5 + draw(50) / 100, 50 + draw(50)],
        CRi: [0.15 + draw(35) / 100, 20 + draw(55)],
        NR: [0.13 + draw(80) / 100, 15 + draw(68)],
        RELAPSE: [0.1 + draw(135) / 100, 17 + draw(110)],
        NE: [null, null]
      };
      let [anc, platelets] = countsAtVisit[status];
      if (i === 1 && d === 28) [anc, platelets] = [0.8, 68];
      if (i === 1 && d === 56) [anc, platelets] = [1.51, 151];
      anc = anc == null ? null : Number(anc.toFixed(2));
      const marrow = missing ? null : status === 'NR' ? 30 + draw(46) :
        status === 'RELAPSE' ? 5 + draw(48) : 1 + draw(4);
      emit('RAWRESP', {
        ASSESSED: date(d), VISIT: visitNumber(d), READOUT: responseLabels[status],
        ADEQUATE: missing ? 'N' : 'Y', MARROW_PCT: marrow, ANC: anc, PLT: platelets,
        CIRC_BLAST: missing ? null : 'N', EXTRAMED: missing ? null : 'N',
        SUPPORT7: missing ? null : 'N', REASON: missing ? 'Inadequate specimen' : null
      });
      if (!missing) panel(d, anc, platelets);
      if (i === 1 && d === 28) panel(30, 0.94, 74);
      if (d <= 84) vital(d);
    }
    // Formal status assessments are distinct from other evidence of life, such as a marrow review.
    const contacts = new Set([0, 1, 28].filter(d => d <= lastAlive));
    for (let d = 56; d <= lastAlive; d += 56) contacts.add(d);
    if (death == null) contacts.add(end);
    for (const d of [...contacts].sort((a, b) => a - b)) {
      emit('RAWSTATUS', {CONTACT: date(d), STATE: 'Alive'});
    }
    if (death != null) emit('RAWSTATUS', {CONTACT: date(death), STATE: 'Dead'});
  }

  function map(source) {
    const domains = ['DM', 'DS', 'SC', 'SS', 'EC', 'EX', 'LB', 'VS', 'AE', 'CM', 'PR', 'GF', 'RS'];
    const sdtm = Object.fromEntries(domains.map(k => [k, []]));
    const links = Object.fromEntries(domains.map(k => [k, []]));
    const issues = [];
    const index = new Map();
    const compare = (a, b) => a > b ? 1 : a < b ? -1 : 0;
    const responseCodes = Object.fromEntries(Object.entries(responseLabels).map(([k, v]) => [v, k]));
    const dsCodes = {
      Randomized: 'RANDOMIZED', Stopped: 'DISCONTINUED', Completed: 'COMPLETED',
      Died: 'DEATH', 'Last contact': 'LAST CONTACT'
    };
    const yesNo = {Yes: 'Y', No: 'N'};
    const dispDate = r => [r.YEAR, pad(r.MONTH), pad(r.DAY)].join('-');
    const numeric = value => value == null || String(value).trim() === '' ||
      !Number.isFinite(Number(value)) ? null : Number(value);
    for (const [name, rows] of Object.entries(source)) {
      rows.forEach((row, n) => {
        if (!index.has(row.ID)) index.set(row.ID, {});
        const subject = index.get(row.ID);
        (subject[name] ??= []).push({r: row, ref: [name, n]});
      });
    }
    for (const ID of [...index.keys()].sort()) {
      const subject = index.get(ID);
      const seq = {};
      function records(name, sortBy) {
        return (subject[name] || []).sort((a, b) =>
          compare(sortBy(a.r), sortBy(b.r)) || compare(a.r.ROWID, b.r.ROWID));
      }
      function add(name, values, parents) {
        const record = {STUDYID: study, DOMAIN: name, USUBJID: ID};
        if (name !== 'DM') record[name + 'SEQ'] = seq[name] = (seq[name] || 0) + 1;
        sdtm[name].push(Object.assign(record, values));
        links[name].push([...new Set(parents.filter(Boolean))].map(item => item.ref));
      }
      const edc = subject.RAWEDC[0], person = edc.r;
      const disposition = records('RAWDISP', dispDate);
      const terminal = disposition.find(x => ['Died', 'Last contact'].includes(x.r.EVENT));
      const death = terminal?.r.EVENT === 'Died' ? dispDate(terminal.r) : null;
      const administrations = records('RAWDOSE', r => r.START);
      const active = administrations.filter(x => numeric(x.r.TABLETS) > 0);
      const first = active[0], last = active.at(-1);
      const start = first?.r.START ?? null, end = last?.r.END ?? null;
      const arm = first?.r.KIT ?? null;
      function day(d) {
        if (!start || d?.length !== 10) return null;
        const gap = (Date.parse(d) - Date.parse(start)) / ms;
        return Number.isFinite(gap) ? gap + (gap >= 0 ? 1 : 0) : null;
      }
      if (arm && arm !== person.PLAN) issues.push(ID + ' received the other study kit. Retain both treatment assignments.');
      add('DM', {
        SUBJID: ID.slice(-3), SITEID: person.SITE, RFICDTC: person.CONSENT,
        RFSTDTC: start, RFENDTC: end, RFXSTDTC: start, RFXENDTC: end,
        RFPENDTC: terminal ? dispDate(terminal.r) : null, DTHDTC: death, DTHFL: death ? 'Y' : null,
        AGE: numeric(person.AGE_YRS), AGEU: 'YEARS', SEX: {Female: 'F', Male: 'M'}[person.SEX_AT_ENTRY] ?? null,
        ARMCD: person.PLAN, ARM: products[person.PLAN], ACTARMCD: arm, ACTARM: products[arm] ?? null,
        ARMNRS: arm ? null : 'ASSIGNED, NOT TREATED', COUNTRY: person.COUNTRY
      }, [edc, first, last, terminal, ...(!first ? administrations : [])]);
      add('SC', {
        SCTESTCD: 'CYTORISK', SCTEST: 'Baseline cytogenetic stratum',
        SCORRES: person.CYTORISK, SCSTRESC: person.CYTORISK,
        SCDTC: person.RISKDATE, SCDY: day(person.RISKDATE)
      }, [edc, first]);
      for (const item of disposition) {
        const r = item.r, when = dispDate(r);
        add('DS', {
          DSTERM: r.REASON, DSDECOD: dsCodes[r.EVENT],
          DSCAT: r.EVENT === 'Randomized' ? 'PROTOCOL MILESTONE' : 'DISPOSITION EVENT',
          DSSCAT: r.EVENT === 'Randomized' ? null :
            ['Stopped', 'Completed'].includes(r.EVENT) ? 'STUDY TREATMENT' : 'STUDY PARTICIPATION',
          DSSTDTC: when, DSSTDY: day(when)
        }, [item, first]);
      }
      for (const item of records('RAWSTATUS', r => r.CONTACT)) {
        const r = item.r;
        add('SS', {
          SSTESTCD: 'SURVSTAT', SSTEST: 'Survival Status', SSORRES: r.STATE,
          SSSTRESC: r.STATE.toUpperCase(), SSDTC: r.CONTACT, SSDY: day(r.CONTACT)
        }, [item, first]);
      }
      for (const item of administrations) {
        const r = item.r, count = numeric(r.TABLETS), given = count > 0;
        add('EC', {
          ECLNKID: r.ROWID, ECTRT: 'KIT ' + r.KIT, ECMOOD: 'PERFORMED',
          ECPRESP: 'Y', ECOCCUR: count == null ? null : given ? 'Y' : 'N',
          ECDOSE: given ? count : null, ECDOSU: given ? 'TABLET' : null, ECDOSFRQ: given ? 'QD' : null,
          ECSTDTC: r.START, ECENDTC: r.END, ECSTDY: day(r.START), ECENDY: day(r.END)
        }, [item, first]);
        if (given) add('EX', {
          EXLNKID: r.ROWID, EXTRT: products[r.KIT], EXDOSE: count, EXDOSU: 'TABLET',
          EXDOSFRQ: 'QD', EXROUTE: 'ORAL', EXSTDTC: r.START, EXENDTC: r.END,
          EXSTDY: day(r.START), EXENDY: day(r.END)
        }, [item, first]);
      }
      // A correction supersedes one analyte within a draw, never all tests from that draw.
      const versions = new Map();
      for (const item of records('RAWLAB', r => r.DRAW)) {
        const key = item.r.ACCESSION + '|' + item.r.ANALYTE;
        if (!versions.has(key)) versions.set(key, []);
        versions.get(key).push(item);
      }
      for (const group of versions.values()) {
        group.sort((a, b) => b.r.REV - a.r.REV || compare(b.r.ROWID, a.r.ROWID));
        const r = group[0].r;
        if (group.length > 1) {
          const label = ID + ' ' + r.ACCESSION + ' ' + r.ANALYTE;
          if (group.some(item => item.r.REV === r.REV &&
              ['RESULT', 'UNIT', 'DRAW'].some(key => item.r[key] !== r[key]))) {
            issues.push(label + ' has conflicting final revisions. Quarantine pending reconciliation.');
            continue;
          }
          issues.push(label + ' retains revision ' + r.REV + '. Earlier values remain in the source history.');
        }
        const [code, test] = {ANC: ['NEUT', 'Neutrophils'], PLT: ['PLAT', 'Platelets']}[r.ANALYTE];
        const original = numeric(r.RESULT);
        const limitMatch = String(r.RESULT).match(/^([<>]=?)(\d+(?:\.\d+)?)$/);
        const normalizable = ['cells/uL', '10^9/L'].includes(r.UNIT);
        const convert = value => r.UNIT === 'cells/uL' ? value / 1000 : value;
        const value = original == null || !normalizable ? null : convert(original);
        let text = value == null ? null : String(value);
        if (limitMatch && normalizable) {
          text = limitMatch[1] + convert(Number(limitMatch[2]));
        } else if (r.RESULT != null && value == null) {
          issues.push(ID + ' ' + r.ROWID + ' requires review. Preserve the reported value and withhold its standard result.');
        }
        const notDone = r.RESULT == null && r.REASON != null;
        add('LB', {
          LBREFID: r.ACCESSION, LBTESTCD: code, LBTEST: test,
          LBORRES: r.RESULT == null ? null : String(r.RESULT), LBORRESU: r.UNIT,
          LBSTRESC: text, LBSTRESN: value, LBSTRESU: text == null ? null : '10^9/L',
          LBSTAT: notDone ? 'NOT DONE' : null, LBREASND: notDone ? r.REASON : null,
          VISITNUM: r.VISIT, LBDTC: r.DRAW, LBDY: day(r.DRAW), LBTPT: r.TIMING
        }, [...group, first]);
      }
      for (const item of records('RAWVITAL', r => r.OBSERVED)) {
        const r = item.r;
        for (const [key, code, test, unit] of [
          ['WEIGHT_KG', 'WEIGHT', 'Weight', 'kg'], ['TEMP_C', 'TEMP', 'Temperature', 'C']
        ]) {
          const value = numeric(r[key]);
          add('VS', {
            VSTESTCD: code, VSTEST: test, VSORRES: r[key], VSORRESU: unit,
            VSSTRESC: value == null ? null : String(value), VSSTRESN: value, VSSTRESU: unit,
            VISITNUM: r.VISIT, VSDTC: r.OBSERVED, VSDY: day(r.OBSERVED), VSTPT: r.TIMING
          }, [item, first]);
        }
      }
      for (const item of records('RAWAE', r => r.ONSET)) {
        const r = item.r, terms = aeTerms[r.LOCAL_CODE];
        add('AE', {
          AEGRPID: r.EPISODE, AETERM: r.TERM, AEDECOD: terms[1], AEBODSYS: terms[2],
          AESEV: r.INTENSITY.toUpperCase(), AETOXGR: r.GRADE == null ? null : String(r.GRADE),
          AESER: yesNo[r.SERIOUS], AESHOSP: yesNo[r.ADMISSION],
          AEREL: r.RELATED === 'Yes' ? 'RELATED' : 'NOT RELATED',
          AESTDTC: r.ONSET, AEENDTC: r.RESOLVED, AESTDY: day(r.ONSET), AEENDY: day(r.RESOLVED)
        }, [item, first]);
      }
      for (const item of records('RAWMED', r => r.START)) {
        const r = item.r;
        add('CM', {
          CMTRT: r.PRODUCT, CMCAT: r.PURPOSE === 'Support' ? 'SUPPORTIVE CARE' : 'SUBSEQUENT THERAPY',
          CMSTDTC: r.START, CMENDTC: r.END, CMSTDY: day(r.START), CMENDY: day(r.END)
        }, [item, first]);
      }
      for (const item of records('RAWPROC', r => r.DATE)) {
        const r = item.r;
        add('PR', {
          PRTRT: 'STEM CELL TRANSPLANT', PRDECOD: 'ALLOGENEIC STEM CELL TRANSPLANT',
          PRSTDTC: r.DATE, PRENDTC: r.DATE, PRSTDY: day(r.DATE), PRENDY: day(r.DATE)
        }, [item, first]);
      }
      for (const item of records('RAWBIO', r => r.COLLECTED)) {
        const r = item.r, measured = r.QC === 'Pass' && r.CALL != null;
        const [code, test] = r.GENE === 'FLT3' ? ['DUPLCN', 'Duplication'] : ['SHRTVAR', 'Short Variation'];
        add('GF', {
          GFREFID: r.SPECIMEN, GFTESTCD: code, GFTEST: test, GFTSTDTL: 'DETECTION',
          GFSYM: r.GENE, GFSPEC: 'DNA', GFMETHOD: 'NEXT GENERATION TARGETED SEQUENCING', GFGENREF: r.BUILD,
          GFORRES: measured ? r.CALL : null,
          GFSTRESC: measured ? ({Detected: 'POSITIVE', 'Not detected': 'NEGATIVE'}[r.CALL] ?? null) : null,
          GFSTAT: measured ? null : 'NOT DONE', GFREASND: measured ? null : r.QC,
          GFDTC: r.COLLECTED, GFDY: day(r.COLLECTED)
        }, [item, first]);
      }
      for (const item of records('RAWRESP', r => r.ASSESSED)) {
        const r = item.r;
        add('RS', {
          RSTESTCD: 'OVRLRESP', RSTEST: 'Overall Response', RSCAT: 'ELN 2022',
          RSEVAL: 'INDEPENDENT ASSESSOR', RSORRES: r.READOUT, RSSTRESC: responseCodes[r.READOUT],
          VISITNUM: r.VISIT, RSDTC: r.ASSESSED, RSDY: day(r.ASSESSED)
        }, [item, first]);
      }
    }
    return {sdtm, links, issues};
  }
  return {raw, map};
}
