'use strict';

// Pure calculations shared by the teaching views and the exercise readouts.
function atlasMetrics(data) {
  const {locus, wgbs, sites, contacts} = data;
  const {tracks, start, end} = locus;
  const windowSize = end - start;
  const {files} = data.files;
  const qc = id => files[id].qc;
  const reports = Object.fromEntries(data.reported.map(r => [r.key, r.value]));
  const total = xs => xs.reduce((a, b) => a + b, 0);
  const unique = xs => new Set(xs).size;
  const overlaps = (s, e) => s < end && e > start;
  const compatible = id => files[id].assembly === locus.assembly;
  const summit = row => row[8] >= 0 ? row[0] + row[8] : null;
  const bp = spans => total(spans.map(([s,e]) => e-s));

  function merge(rows, left = start, right = end) {
    const spans = rows.map(([s,e]) => [Math.max(s,left),Math.min(e,right)])
      .filter(([s,e]) => s < e).sort(([a],[b]) => a-b);
    const out = [];
    for (const [s,e] of spans) {
      const last = out.at(-1);
      if (last && s <= last[1]) last[1] = Math.max(last[1], e);
      else out.push([s,e]);
    }
    return out;
  }
  function intersect(a, b) {
    const shared = [];
    let i = 0, j = 0;
    while (i < a.length && j < b.length) {
      const l = Math.max(a[i][0], b[j][0]);
      const r = Math.min(a[i][1], b[j][1]);
      if (r > l) shared.push([l,r]);
      if (a[i][1] < b[j][1]) i++;
      else j++;
    }
    return shared;
  }
  const unions = tracks.map(t => merge(t.peaks));
  const shared = intersect(unions[0], unions[1]);
  const triple = intersect(shared, unions[2]);
  const bam = ['ENCFF534DCE','ENCFF128WZG','ENCFF077FBI'].map(id => {
    const q = qc(id);
    return {id, rep: files[id].biological[0], ...q,
      fraction: 100*q.mito_reads/(q.mito_reads + q.non_mito_reads)};
  });

  function joinCpGs(minDepth = 1, strand = 'both', exact = false) {
    const rows = new Map();
    Object.values(wgbs).forEach((table,i) => {
      for (const row of table) {
        if (row[5] !== 'CG' || (strand !== 'both' && strand !== row[2])) continue;
        const key = row[0] + ':' + row[2]; // Both inputs are restricted to one chromosome.
        if (!rows.has(key)) rows.set(key, {x:row[0], strand:row[2], calls:[null,null], pass:[false,false]});
        const entry = rows.get(key);
        entry.calls[i] = row;
        entry.pass[i] = row[3] >= minDepth && (!exact || row[6] === 'CG');
      }
    });
    const all = [...rows.values()].sort((a,b) => a.x-b.x || a.strand.localeCompare(b.strand));
    const common = all.filter(r => r.pass.every(Boolean));
    const counts = [0,1].map(i => all.filter(r => r.pass[i]).length);
    const averages = [0,1].map(i => {
      const values = common.map(r => r.calls[i]);
      const coverage = total(values.map(r => r[3]));
      return {coverage, site: values.length ? total(values.map(r => r[4]))/values.length : null,
        weighted: coverage ? total(values.map(r => r[3]*r[4]))/coverage : null};
    });
    return {all, common, counts, union: counts[0]+counts[1]-common.length, averages};
  }

  function matrix(bin) {
    const m = contacts.find(m => m.binsize === bin);
    const n = m.triangle.length;
    const raw = (i,j) => m.triangle[Math.min(i,j)][Math.abs(j-i)];
    const balanced = (i,j) => m.scale[i] > 0 && m.scale[j] > 0 ? raw(i,j)/(m.scale[i]*m.scale[j]) : null;
    const expected = Array.from({length:n}, (_,d) => {
      const line = Array.from({length:n-d}, (_,i) => balanced(i,i+d)).filter(v => v !== null);
      return line.length ? total(line)/line.length : null;
    });
    const oe = (i,j) => {
      const v = balanced(i,j), exp = expected[Math.abs(i-j)];
      return v !== null && exp > 0 ? v/exp : null;
    };
    const locate = x => Math.floor((x - m.start)/bin);
    const centers = locus.loops.map(([s,e,t,u]) => [locate((s+e)/2), locate((t+u)/2)]);
    const mean = values => {
      const valid = values.filter(v => v !== null);
      return valid.length ? total(valid)/valid.length : null;
    };
    const within = i => i >= 0 && i < n;
    // An illustrative square of cross-boundary contacts on either side of a cut.
    function crossing(cut, radius) {
      if (cut < radius || cut + radius > n) return null;
      const block = [];
      for (let i=cut-radius; i<cut; i++) for (let j=cut; j<cut+radius; j++) block.push(balanced(i,j));
      return mean(block);
    }
    const aggregate = (dx,dy) => mean(centers.map(([i,j]) =>
      within(i+dy) && within(j+dx) ? oe(i+dy,j+dx) : null));
    return {...m, n, raw, balanced, oe, expected, locate, centers, aggregate, crossing,
      count: total(m.triangle.map(total))};
  }

  // Compare specificity only among retrieved records. Keep CL1b and all source rows intact.
  const narrower = new Map([
    ['meX (K)', ['me (K)','me2','me3']],
    ['meX (R)', ['Nω-me','sym/asym me2','sym me2','asym me2']],
    ['sym/asym me2', ['sym me2','asym me2']]
  ]);
  const byPosition = new Map();
  for (const row of sites.rows) {
    if (row[6] === '1b') continue;
    const id = row[0] + ':' + row[2];
    if (!byPosition.has(id)) byPosition.set(id, []);
    byPosition.get(id).push(row);
  }
  const rank = level => data.histones.paperByFamily.classes.indexOf(level);
  const overlapsByLabel = [];
  for (const rows of byPosition.values()) {
    for (const row of rows) {
      if (!narrower.has(row[4])) continue;
      const related = rows.filter(r => narrower.get(row[4]).includes(r[4]));
      if (!related.length) continue;
      // Compare which whole cell to omit, keeping the support for each label intact.
      const inferred = related.filter(r => r[6]==='1a');
      const stronger = related.every(r => rank(row[6]) < rank(r[6]));
      const alternative = stronger && inferred.length===1 ? inferred[0] : row;
      overlapsByLabel.push({row, related, alternative});
    }
  }

  function exercises() {
    const peaks = tracks[0].peaks;
    const first = peaks.filter(p => p[0]===peaks[0][0] && p[1]===peaks[0][1]);
    const best = bam.reduce((a,b) => a.tss_enrichment > b.tss_enrichment ? a : b);
    const r = reports;
    const nulls = [r.wilcox,r.lrClusters,r.lrPeaks].sort((a,b) => a-b);
    const k4 = sites.rows.find(s => s[0]==='P68431' && s[3]===4 && s[4]==='me3');
    const variants = Object.values(sites.proteins);
    const recovered = r.ltp+r.htp+r.isd, published = recovered+r.iss;
    const ctcf = qc('ENCFF843VHC');
    const cg = joinCpGs(), n = cg.common.length;
    const h = qc('ENCFF080DPJ');
    const anchors = locus.loops.map(([a,b,c,d]) => [overlaps(a,b),overlaps(c,d)]);
    return {
      X01:[windowSize,start+1,end,+compatible('ENCFF001TOL')],
      X02:first.map(summit).filter(x => x !== null).sort((a,b) => a-b),
      X03:[peaks.length,unique(peaks.map(row => row.slice(0,2).join(':'))),bp(unions[0]),
        100*bp(unions[0])/windowSize,100*qc(tracks[0].id).frip,...bam.map(a => a.fraction),best.rep,best.tss_enrichment],
      X04:[100*r.v2In/r.v2All,100*r.multiIn/r.multiAll],
      X05:[...nulls,nulls[2]-nulls[0],r.pseudo],
      X06:[k4[3],k4[2],...['H1','H2A','H2B','H3','H4'].map(f => variants.filter(p => p.family===f).length),variants.length],
      X07:[r.ltp+r.htp,recovered,published,sites.rows.length,sites.rows.length-published,
        overlapsByLabel.length, sites.rows.length-overlapsByLabel.length],
      X08:tracks.slice(1,3).map(t => 100*qc(t.id).nreads_in_peaks/qc(t.id).nreads),
      X09:[ctcf.N_optimal,ctcf.N_conservative,ctcf.N_optimal-ctcf.N_conservative],
      X10:unions.slice(1,4).map(u => 100*bp(u)/windowSize),
      X11:[...cg.counts,n,cg.union,joinCpGs(1,'both',true).common.length],
      X12:[n,joinCpGs(5).common.length,joinCpGs(10).common.length],
      X13:[...cg.averages.map(a => a.site),...cg.averages.map(a => a.weighted)],
      X14:[100*r.discordant/r.tested,100*r.selected/r.subset],
      X15:[h.sequenced_read_pairs,h.total_unique,h.hic_contacts,
        100*h.hic_contacts/h.sequenced_read_pairs,100*h.hic_contacts/h.total_unique],
      X16:[h.intra_chromosomal,h.inter_chromosomal,h.intra_chromosomal+h.inter_chromosomal,
        100*h.intra_chromosomal/h.hic_contacts,h.long_range_greater_than_20kb,
        100*h.long_range_greater_than_20kb/h.intra_chromosomal],
      X17:[anchors.filter(a => a.some(Boolean)).length,anchors.filter(a => a.every(Boolean)).length,
        locus.domains.filter(([s,e]) => overlaps(s,e)).length],
      X18:[...[2,3,4,5].map(k => k*(k-1)/2),5-1],
      X19:[2*r.h1Loops/r.h1Anchors,2*r.hffLoops/r.hffAnchors],
      X20:[bp(unions[0]),bp(shared),100*bp(shared)/bp(unions[0]),bp(triple)]
    };
  }
  return {total, unique, overlaps, compatible, summit, bp, merge, intersect, unions, shared, triple,
    bam, joinCpGs, matrix, overlapsByLabel, exercises};
}
