use manifest_tools::summarize;
use std::{io, process::ExitCode};

fn main() -> ExitCode {
    match summarize(io::stdin().lock()) {
        Ok(total) => {
            println!("rows={} bytes={}", total.rows(), total.bytes());
            ExitCode::SUCCESS
        }
        Err(reason) => {
            eprintln!("{reason}");
            ExitCode::FAILURE
        }
    }
}
