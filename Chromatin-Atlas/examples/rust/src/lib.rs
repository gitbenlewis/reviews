//! Chromatin exercise fields, in exercises.csv order. Intervals are zero-based, half open.
use std::collections::{BTreeMap, HashMap, HashSet};

pub type LabResult<T> = Result<T, &'static str>;
pub type Interval = (i64, i64);
pub type Span = (String, i64, i64);

fn width((start, end): Interval) -> LabResult<f64> {
    if end <= start {
        return Err("A region must have positive length");
    }
    Ok((end - start) as f64)
}

pub fn coordinates(region: Interval, first_build: &str, second_build: &str) -> LabResult<Vec<f64>> {
    let same = first_build == second_build;
    Ok(vec![
        width(region)?,
        (region.0 + 1) as f64,
        region.1 as f64,
        u8::from(same) as f64,
    ])
}

pub fn summits(atac: &[(i64, i64, i64)]) -> LabResult<Vec<f64>> {
    let &(first, last, _) = atac.first().ok_or("Missing ATAC peaks")?;
    let mut points: Vec<_> = atac
        .iter()
        .filter(|&&(start, end, offset)| (start, end) == (first, last) && offset >= 0)
        .map(|&(start, _, offset)| (start + offset) as f64)
        .collect();
    points.sort_by(f64::total_cmp);
    Ok(points)
}

// Clip first, then merge overlaps so each base contributes once.
fn union((start, end): Interval, peaks: &[Interval]) -> Vec<Interval> {
    let mut clipped: Vec<_> = peaks
        .iter()
        .map(|&(a, b)| (a.max(start), b.min(end)))
        .filter(|(a, b)| a < b)
        .collect();
    clipped.sort_unstable();
    let mut merged: Vec<Interval> = Vec::new();
    for (a, b) in clipped {
        if let Some(last) = merged.last_mut() {
            if a <= last.1 {
                last.1 = last.1.max(b);
                continue;
            }
        }
        merged.push((a, b));
    }
    merged
}

fn bases(intervals: &[Interval]) -> f64 {
    intervals.iter().map(|(a, b)| b - a).sum::<i64>() as f64
}

fn percent(count: f64, total: f64) -> LabResult<f64> {
    if total <= 0.0 {
        return Err("A percentage needs a positive denominator");
    }
    Ok(100.0 * count / total)
}

// Replicates carry mitochondrial reads, non-mitochondrial reads and TSS enrichment.
pub fn accessibility(
    region: Interval,
    peaks: &[Interval],
    frip: f64,
    replicates: &[(f64, f64, f64)],
) -> LabResult<Vec<f64>> {
    let distinct = peaks.iter().collect::<HashSet<_>>().len();
    let covered = bases(&union(region, peaks));
    let mut result = vec![
        peaks.len() as f64,
        distinct as f64,
        covered,
        percent(covered, width(region)?)?,
        100.0 * frip,
    ];
    let mut best = 0;
    if replicates.is_empty() {
        return Err("Missing ATAC quality records");
    }
    for (i, &(mito, other, tss)) in replicates.iter().enumerate() {
        result.push(percent(mito, mito + other)?);
        if tss > replicates[best].2 {
            best = i;
        }
    }
    result.extend([(best + 1) as f64, replicates[best].2]);
    Ok(result)
}

pub fn percentages(counts: &[(f64, f64)]) -> LabResult<Vec<f64>> {
    counts.iter().map(|&(n, d)| percent(n, d)).collect()
}

pub fn null_contrasts(values: [f64; 3], pseudobulk_bound: f64) -> Vec<f64> {
    let mut medians = values;
    medians.sort_by(f64::total_cmp);
    let [low, mid, high] = medians;
    vec![low, mid, high, high - low, pseudobulk_bound]
}

pub fn histone_families(site: u32, position: u32, proteins: &[String]) -> Vec<f64> {
    let mut counts = vec![site as f64, position as f64];
    for family in ["H1", "H2A", "H2B", "H3", "H4"] {
        counts.push(proteins.iter().filter(|p| *p == family).count() as f64);
    }
    counts.push(counts[2..].iter().sum());
    counts
}

// One row per workbook label. Exclude CL1b only from the ambiguity check.
pub fn evidence_levels(levels: [f64; 4], sites: &[(String, String, String, String)]) -> Vec<f64> {
    let [ltp, htp, isd, iss] = levels;
    let direct = ltp + htp;
    let retrieved = direct + isd;
    let article = retrieved + iss;
    let mut labels = HashMap::new();
    for (accession, position, label, level) in sites {
        if level != "1b" {
            labels
                .entry((accession, position))
                .or_insert_with(HashSet::new)
                .insert(label.as_str());
        }
    }
    let narrower: [(&str, &[&str]); 3] = [
        ("meX (K)", &["me (K)", "me2", "me3"]),
        ("meX (R)", &["Nω-me", "sym/asym me2", "sym me2", "asym me2"]),
        ("sym/asym me2", &["sym me2", "asym me2"]),
    ];
    let mut flagged = 0.0;
    for states in labels.values() {
        for (broad, specific) in narrower {
            if states.contains(broad) && specific.iter().any(|s| states.contains(s)) {
                flagged += 1.0;
            }
        }
    }
    let n = sites.len() as f64;
    vec![
        direct,
        retrieved,
        article,
        n,
        n - article,
        flagged,
        n - flagged,
    ]
}

pub fn cutoffs(optimal: f64, conservative: f64) -> Vec<f64> {
    vec![optimal, conservative, optimal - conservative]
}

pub fn track_coverage(region: Interval, tracks: &[Vec<Interval>]) -> LabResult<Vec<f64>> {
    let size = width(region)?;
    tracks
        .iter()
        .map(|track| percent(bases(&union(region, track)), size))
        .collect()
}

// Reference CG rows carry chromosome, start, strand, depth, percent and a called-CG flag.
pub type Cytosine = (String, i64, String, u64, u32, bool);
type Calls<'a> = BTreeMap<(&'a str, i64, &'a str), (u64, u32)>;

fn calls(rows: &[Cytosine], depth: u64, exact: bool) -> Calls<'_> {
    rows.iter()
        .filter(|r| r.3 >= depth && (!exact || r.5))
        .map(|r| ((r.0.as_str(), r.1, r.2.as_str()), (r.3, r.4)))
        .collect()
}

fn shared(a: &Calls, b: &Calls) -> usize {
    a.keys().filter(|k| b.contains_key(*k)).count()
}

pub fn strand_join(left: &[Cytosine], right: &[Cytosine]) -> Vec<f64> {
    let a = calls(left, 1, false);
    let b = calls(right, 1, false);
    let both = shared(&a, &b);
    let union = a.len() + b.len() - both;
    let exact = shared(&calls(left, 1, true), &calls(right, 1, true));
    vec![
        a.len() as f64,
        b.len() as f64,
        both as f64,
        union as f64,
        exact as f64,
    ]
}

pub fn depth_counts(left: &[Cytosine], right: &[Cytosine], depths: &[u64]) -> Vec<f64> {
    depths
        .iter()
        .map(|&d| shared(&calls(left, d, false), &calls(right, d, false)) as f64)
        .collect()
}

pub fn methylation(left: &[Cytosine], right: &[Cytosine]) -> LabResult<Vec<f64>> {
    let a = calls(left, 1, false);
    let b = calls(right, 1, false);
    let mut sites = [0.0; 2];
    let mut reads = [0.0; 2];
    let mut weighted = [0.0; 2];
    let mut n = 0.0;
    for (key, &first) in &a {
        if let Some(&second) = b.get(key) {
            for (i, (coverage, value)) in [first, second].into_iter().enumerate() {
                sites[i] += value as f64;
                reads[i] += coverage as f64;
                weighted[i] += coverage as f64 * value as f64;
            }
            n += 1.0;
        }
    }
    if n == 0.0 {
        return Err("No shared CpGs to average");
    }
    Ok(vec![
        sites[0] / n,
        sites[1] / n,
        weighted[0] / reads[0],
        weighted[1] / reads[1],
    ])
}

pub fn contact_yields(pairs: f64, unique: f64, contacts: f64) -> LabResult<Vec<f64>> {
    Ok(vec![
        pairs,
        unique,
        contacts,
        percent(contacts, pairs)?,
        percent(contacts, unique)?,
    ])
}

pub fn contact_classes(cis: f64, trans: f64, contacts: f64, long_cis: f64) -> LabResult<Vec<f64>> {
    Ok(vec![
        cis,
        trans,
        cis + trans,
        percent(cis, contacts)?,
        long_cis,
        percent(long_cis, cis)?,
    ])
}

pub fn loop_overlaps(region: Span, loops: &[(Span, Span)], domains: &[Span]) -> Vec<f64> {
    let overlaps = |r: &Span| r.0 == region.0 && r.1 < region.2 && r.2 > region.1;
    let either = loops
        .iter()
        .filter(|(a, b)| overlaps(a) || overlaps(b))
        .count();
    let both = loops
        .iter()
        .filter(|(a, b)| overlaps(a) && overlaps(b))
        .count();
    let count = domains.iter().filter(|d| overlaps(d)).count();
    vec![either as f64, both as f64, count as f64]
}

pub fn multiway(max_order: u32) -> LabResult<Vec<f64>> {
    if max_order < 2 {
        return Err("A pair needs at least two loci");
    }
    let mut counts: Vec<_> = (2..=max_order)
        .map(|k| k as f64 * (k - 1) as f64 / 2.0)
        .collect();
    counts.push((max_order - 1) as f64);
    Ok(counts)
}

pub fn ends_per_anchor(counts: &[(f64, f64)]) -> LabResult<Vec<f64>> {
    counts
        .iter()
        .map(|&(loops, anchors)| {
            if anchors <= 0.0 {
                return Err("No anchors");
            }
            Ok(2.0 * loops / anchors)
        })
        .collect()
}

fn intersection(a: &[Interval], b: &[Interval]) -> Vec<Interval> {
    let (mut i, mut j) = (0, 0);
    let mut result = Vec::new();
    while i < a.len() && j < b.len() {
        let start = a[i].0.max(b[j].0);
        let end = a[i].1.min(b[j].1);
        if start < end {
            result.push((start, end));
        }
        if a[i].1 < b[j].1 {
            i += 1;
        } else {
            j += 1;
        }
    }
    result
}

pub fn three_layers(
    region: Interval,
    atac: &[Interval],
    acetyl: &[Interval],
    trimethyl: &[Interval],
) -> LabResult<Vec<f64>> {
    let accessible = union(region, atac);
    let both = intersection(&accessible, &union(region, acetyl));
    let all = intersection(&both, &union(region, trimethyl));
    let a = bases(&accessible);
    let ab = bases(&both);
    Ok(vec![a, ab, percent(ab, a)?, bases(&all)])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clip_merge_and_exclude_touching_ends() {
        let tracks = [(-1, 2), (1, 4), (5, 11), (10, 12)];
        assert_eq!(union((0, 10), &tracks), [(0, 4), (5, 10)]);
        assert_eq!(
            three_layers((0, 10), &tracks, &[(4, 5)], &[(3, 7)]).unwrap(),
            [9., 0., 0., 0.]
        );
        assert!(three_layers((0, 10), &[], &[], &[]).is_err());
        let window = ("chr1".into(), 10, 20);
        let ends = [(("chr1".into(), 0, 10), ("chr1".into(), 20, 30))];
        assert_eq!(
            loop_overlaps(window, &ends, &[("chr2".into(), 12, 14)]),
            [0., 0., 0.]
        );
        assert_eq!(
            summits(&[(2, 6, -1), (2, 6, 3), (2, 6, 0)]).unwrap(),
            [2., 5.]
        );
    }

    #[test]
    fn same_coordinate_distinct_strands_and_weights() {
        let a = [
            ("chr1".into(), 7, "+".into(), 1, 0, true),
            ("chr1".into(), 7, "-".into(), 3, 100, false),
        ];
        let b = [
            ("chr1".into(), 7, "+".into(), 2, 50, true),
            ("chr1".into(), 7, "-".into(), 2, 50, true),
        ];
        assert_eq!(strand_join(&a, &b), [2., 2., 2., 2., 1.]);
        assert_eq!(depth_counts(&a, &b, &[1, 2, 3]), [2., 1., 0.]);
        assert_eq!(methylation(&a, &b).unwrap(), [50., 50., 75., 50.]);
        assert!(methylation(&a[..1], &b[1..]).is_err());
    }
}
