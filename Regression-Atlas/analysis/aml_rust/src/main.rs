use aml_models::{cox, logistic, Estimate};
use std::{collections::HashSet, env, fs, path::PathBuf};

fn print_estimate(code: &str, f: Estimate) {
    for (name, b, se) in [
        ("age10", f.age_beta, f.age_se),
        ("experimental", f.arm_beta, f.arm_se),
    ] {
        let half = 1.95996398454 * se;
        println!(
            "{code},{name},{b:.9},{se:.9},{:.9},{:.9},{:.9}",
            b.exp(),
            (b - half).exp(),
            (b + half).exp()
        );
    }
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let path = env::args_os().nth(1).map(PathBuf::from).unwrap_or_else(|| {
        PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../data/inputs/aml/models.csv")
    });
    let text = fs::read_to_string(path)?;
    let mut lines = text.lines();
    if lines.next() != Some("id,age,experimental,RESP,CR,OS_days,OS_event,EFS_days,EFS_event") {
        return Err("Expected the compact LUMEN-301 column order".into());
    }
    // This controlled projection has plain IDs and numeric fields, with no quoting.
    let mut ids = HashSet::new();
    let (mut resp, mut cr, mut os, mut efs) = (Vec::new(), Vec::new(), Vec::new(), Vec::new());
    for line in lines {
        let mut fields = line.split(',');
        let id = fields.next().unwrap_or("");
        if id.is_empty() || !ids.insert(id) {
            return Err("Missing or repeated participant ID".into());
        }
        let nums = fields
            .map(str::parse::<f64>)
            .collect::<Result<Vec<_>, _>>()?;
        let &[age, arm, rem, complete, t, d, u, e] = nums.as_slice() else {
            return Err("Expected eight numeric fields".into());
        };
        resp.push([age, arm, rem]);
        cr.push([age, arm, complete]);
        os.push([age, arm, t, d]);
        efs.push([age, arm, u, e]);
    }
    let fits = [
        ("RESP", logistic(&resp)),
        ("CR", logistic(&cr)),
        ("OS", cox(&os)),
        ("EFS", cox(&efs)),
    ];
    if let Some((code, _)) = fits.iter().find(|(_, f)| f.is_none()) {
        return Err(format!("Check {code} values, variation and convergence").into());
    }
    println!("endpoint,term,beta,se,ratio,lower,upper");
    for (code, fit) in fits {
        print_estimate(code, fit.unwrap());
    }
    Ok(())
}
