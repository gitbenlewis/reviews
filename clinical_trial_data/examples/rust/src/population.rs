use crate::{dates::*, table::*};
use std::collections::BTreeMap;

pub fn randomized(ds: &[Row]) -> Result<BTreeMap<&str, i32>> {
    let mut starts = BTreeMap::new();
    for r in ds.iter().filter(|r| r["DSDECOD"] == "RANDOMIZED") {
        let id = r["USUBJID"].as_str();
        if starts.insert(id, day(&r["DSSTDTC"])?).is_some() {
            return Err(format!("Duplicate randomization for {id}"));
        }
    }
    Ok(starts)
}
pub struct Dose<'a> {
    pub start: i32,
    pub end: i32,
    pub seq: i32,
    pub arm: &'a str,
}
pub fn treated(ex: &[Row]) -> Result<BTreeMap<&str, Dose<'_>>> {
    let mut doses = BTreeMap::new();
    for r in ex {
        if value(r, "EXDOSE")? <= 0.0 {
            continue;
        }
        let (start, end, seq) = (
            day(&r["EXSTDTC"])?,
            day(&r["EXENDTC"])?,
            integer(r, "EXSEQ")?,
        );
        let arm = nonblank(r, "EXTRT")?;
        if end < start {
            return Err("Reversed exposure interval".into());
        }
        let d = doses.entry(r["USUBJID"].as_str()).or_insert(Dose {
            start,
            end,
            seq,
            arm,
        });
        if (start, seq) < (d.start, d.seq) {
            d.start = start;
            d.seq = seq;
            d.arm = arm;
        }
        d.end = d.end.max(end);
    }
    Ok(doses)
}

/// Add only days later than the furthest end already covered, including both endpoints.
pub fn covered(intervals: &mut [(i32, i32)]) -> Result<(i32, i32)> {
    intervals.sort_unstable();
    let &(first, _) = intervals.first().ok_or("No intervals")?;
    let mut last = first - 1;
    let mut days = 0;
    for &(start, end) in intervals.iter() {
        if end < start {
            return Err("Reversed exposure interval".into());
        }
        days += (end - start.max(last + 1) + 1).max(0);
        last = last.max(end);
    }
    Ok((days, last - first + 1))
}

pub fn check_days(t: &Tables) -> Result<Vec<Option<i32>>> {
    let dm = subjects(&t["DM"])?;
    let mut result = Vec::new();
    for r in &t["AE"] {
        let id = &r["USUBJID"];
        let subject = dm
            .get(id.as_str())
            .ok_or_else(|| format!("No DM for {id}"))?;
        let study = study_day(complete(&r["AESTDTC"])?, complete(&subject["RFSTDTC"])?);
        if study == Some(0) || study != maybe_int(r, "AESTDY")? {
            return Err(format!(
                "AE study day disagrees for {id}, sequence {}",
                r["AESEQ"]
            ));
        }
        result.push(study);
    }
    Ok(result)
}

pub fn baseline_calls<'a>(
    gf: &'a [Row],
    starts: &BTreeMap<&str, i32>,
) -> Result<BTreeMap<(&'a str, &'a str), &'a str>> {
    let mut latest = BTreeMap::new();
    for r in gf {
        let id = r["USUBJID"].as_str();
        let Some(&start) = starts.get(id) else {
            continue;
        };
        let collected = day(&r["GFDTC"])?;
        if collected > start {
            continue;
        }
        let k = (id, r["GFSYM"].as_str());
        let order = (collected, integer(r, "GFSEQ")?);
        let call = unknown(&r["GFSTRESC"]);
        let current = latest.entry(k).or_insert((order, call));
        if current.0 < order {
            *current = (order, call);
        }
    }
    Ok(latest.into_iter().map(|(k, (_, s))| (k, s)).collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn overlapping_nested_and_gapped() {
        assert_eq!(
            covered(&mut [(9, 10), (2, 5), (1, 6), (3, 3), (5, 7)]),
            Ok((9, 10))
        );
        assert!(covered(&mut [(3, 2)]).is_err());
    }
}
