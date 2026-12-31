use std::env;
use std::fs::File;
use std::io::{BufRead, BufReader};
use std::path::PathBuf;
use std::process::ExitCode;

fn run() -> Result<(), String> {
    let mut paths = env::args_os().skip(1);
    let path = match (paths.next(), paths.next()) {
        (Some(path), None) => PathBuf::from(path),
        _ => return Err("usage: file-reader PATH".into()),
    };
    let file = File::open(&path).map_err(|e| format!("open {}: {e}", path.display()))?;
    for (index, item) in BufReader::new(file).lines().enumerate() {
        let line = item.map_err(|e| format!("read line {}: {e}", index + 1))?;
        println!("{line}");
    }
    Ok(())
}

fn main() -> ExitCode {
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(reason) => {
            eprintln!("{reason}");
            ExitCode::FAILURE
        }
    }
}
