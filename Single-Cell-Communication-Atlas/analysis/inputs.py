"""Fetch public inputs into a separate workspace and verify their hashes."""
import argparse
import csv
import hashlib
from pathlib import Path
import subprocess


def verify(path, expected):
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for block in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(block)
    if digest.hexdigest() != expected:
        raise ValueError(f"Unexpected SHA-256 for {path.name}. Check upstream versions before using.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--check", action="store_true", help="Verify already-downloaded inputs without a network request")
    options = parser.parse_args()
    if not options.check:
        options.destination.mkdir(parents=True, exist_ok=True)
    with Path(__file__).with_suffix(".csv").open() as f:
        for row in csv.DictReader(f):
            dest = options.destination / row["file"]
            if not dest.exists() and not options.check:
                part = dest.with_name(dest.name + ".part")
                subprocess.run(["curl", "--fail", "--location", "--proto", "=https", "--retry", "2",
                                "--output", str(part), row["url"]], check=True)
                verify(part, row["sha256"])
                part.rename(dest)
            else:
                verify(dest, row["sha256"])
            print(f"Verified {row['file']}")


if __name__ == "__main__":
    main()
