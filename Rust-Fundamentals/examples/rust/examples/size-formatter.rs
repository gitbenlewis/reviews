use manifest_tools::Sizes;
use std::{env, process::ExitCode};

fn main() -> ExitCode {
    let mut args = env::args_os().skip(1);
    let input = match (args.next(), args.next()) {
        (Some(value), None) => value,
        _ => {
            eprintln!("usage: size-formatter \"NUMBER UNIT\"");
            return ExitCode::FAILURE;
        }
    };
    match input.to_str().ok_or("invalid text").and_then(Sizes::parse) {
        Ok(view) => {
            println!("{view:?}");
            ExitCode::SUCCESS
        }
        Err(message) => {
            eprintln!("{message}");
            ExitCode::FAILURE
        }
    }
}
