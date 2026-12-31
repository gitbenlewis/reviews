//! A separate typed error API for callers that need the original I/O error.
use manifest_tools::row_bytes;
use std::{error::Error, fmt, io};

#[derive(Debug)]
enum Failure {
    Read(io::Error),
    Record(&'static str),
}

impl From<io::Error> for Failure {
    fn from(error: io::Error) -> Self {
        Self::Read(error)
    }
}

impl fmt::Display for Failure {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Read(_) => write!(f, "could not read a record"),
            Self::Record(reason) => write!(f, "invalid record: {reason}"),
        }
    }
}

impl Error for Failure {
    fn source(&self) -> Option<&(dyn Error + 'static)> {
        match self {
            Self::Read(error) => Some(error),
            Self::Record(_) => None,
        }
    }
}

fn decode(item: io::Result<String>) -> Result<u64, Failure> {
    let line = item?;
    row_bytes(&line).map_err(Failure::Record)
}

fn main() {
    let err = decode(Err(io::ErrorKind::TimedOut.into())).unwrap_err();
    let io_error = err.source().unwrap().downcast_ref::<io::Error>().unwrap();
    assert_eq!(io_error.kind(), io::ErrorKind::TimedOut);
    let malformed = decode(Ok(String::from("S01\t2 xb"))).unwrap_err();
    assert!(matches!(malformed, Failure::Record("unknown unit")));
    println!("{err} / {malformed}");
}
