"""Exercise the shipped binaries against independent expectations."""

import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from src.bundle import FILES
from src.verify import capture, diagnose, verify_baselines


def check_cli(target: Path, work: Path) -> None:
    reader = target / "examples/file-reader"
    formatter = target / "examples/size-formatter"
    report = target / "manifest-tools"

    def expect(program, *args, data=b"", out=b"", error=b""):
        proc = subprocess.run([program, *args], input=data, capture_output=True, timeout=10)
        assert (proc.returncode != 0) == bool(error), (program, args, proc.stderr)
        assert proc.stdout == out, (program, args, proc.stdout)
        if error:
            assert proc.stderr.startswith(error), (program, proc.stderr)
        else:
            assert not proc.stderr, (program, proc.stderr)

    path = work / "input with spaces.tsv"
    expect(reader, error=b"usage:")
    expect(reader, path, path, error=b"usage:")
    expect(reader, path, error=f"open {path}:".encode())
    assert not path.exists()
    for text, emitted, failure in (
        (b"", b"", b""),
        (b"S01\t1 kb\r\n \r\nS01\t2 b", b"S01\t1 kb\n \nS01\t2 b\n", b""),
        (b"S01\t24 mb\n\xff\n", b"S01\t24 mb\n", b"read line 2:"),
    ):
        path.write_bytes(text)
        expect(reader, path, out=emitted, error=failure)
        assert path.read_bytes() == text
    if os.name == "posix":
        unusual = work / os.fsdecode(b"path-\xff")
        try:
            unusual.write_bytes(b"ok")
        except OSError:
            pass  # Some file systems require valid UTF-8 for names.
        else:
            expect(reader, unusual, out=b"ok\n")
    expect(formatter, error=b"usage:")
    expect(formatter, "24", "mb", error=b"usage:")
    expect(formatter, "2.5 mb", error=b"invalid number")
    expect(formatter, "24 mb", out=(
        b'Sizes { bytes: "24000000 bytes", kilobytes: "24000 kilobytes", '
        b'megabytes: "24 megabytes", gigabytes: "0 gigabytes" }\n'
    ))
    expect(report, data=b"S01\t24 mb\n\xff\n", error=b"line 2: read error:")
    expect(report, data=b"S01\t24 mb\n\nS02\t7 xb\nS03", error=b"line 3: unknown unit")
    expect(report, data=b"S01\t18446744073709551615 b\nS02\t1 b", error=b"line 2: total overflow")
    expect(report, data=b"S01\t1 kb\r\n \r\nS01\t2 b", out=b"rows=2 bytes=1002\n")
    expect(report, out=b"rows=0 bytes=0\n")
    for unit, factor in (("b", 1), ("kb", 1000), ("MB", 10**6), ("gB", 10**9)):
        limit = (2**64 - 1) // factor
        for amount in [0, 1, limit - 1, limit, limit + 1]:
            text = f"S\t+{amount} {unit}".encode()
            if amount <= limit:
                expect(report, data=text, out=f"rows=1 bytes={amount * factor}\n".encode())
            else:
                reason = b"invalid number" if factor == 1 else b"overflow"
                expect(report, data=text, error=b"line 1: " + reason)
    print("CLI passed · path handling, output, first errors, CRLF and integer boundaries")


def check_package(package: Path, work: Path, release: bool, expected: dict) -> None:
    target = work / "target"
    env = dict(os.environ, CARGO_TARGET_DIR=str(target))
    profile = ["--release"] if release else []
    for command in (["test", "--all-targets"], ["test", "--doc"],
                    ["build", "--bins", "--examples"]):
        subprocess.run(["cargo", *command, *profile, "--quiet", "--offline", "--locked"],
                       cwd=package, env=env, check=True)
    build = target / ("release" if release else "debug")
    check_cli(build, work)
    cases = capture(package, build)
    verify_baselines(cases)
    assert cases == expected, "packaged results disagree with the reader"
    for name, printed in {
        "limits": "bytes=1500000 whole_mb=1",
        "buffers": "S01 records=2 bytes=1002",
        "typed": "could not read a record / invalid record: unknown unit",
        "ordered": "line 1: unknown unit",
        "retention": "S01 total=24750000",
        "ownership": "kilobytes=35 bytes=35000",
    }.items():
        output = subprocess.check_output([build / "examples" / name], text=True, timeout=10)
        assert output.rstrip() == printed, (name, output)
    changed = (package / "fixtures/zero.tsv").read_bytes().replace(b"1 kb", b"2 kb")
    result = subprocess.check_output([build / "manifest-tools"], input=changed, timeout=10)
    assert result == b"rows=2 bytes=2000\n"
    print("All nine comparison traces, standalone programs and modified input passed", flush=True)


def main():
    resources = json.loads((ROOT / "chapter.json").read_text())["resources"]
    expected = json.loads((ROOT / "src/results.json").read_text())
    with TemporaryDirectory(prefix="rust extraction ") as tmp:
        path = Path(tmp)
        with ZipFile(ROOT / resources["examples"]) as z:
            assert z.testzip() is None
            assert sorted(z.namelist()) == sorted(FILES)
            for member in z.namelist():
                assert z.read(member) == (ROOT / "examples" / member).read_bytes()
            z.extractall(path)
        package = path / "rust"
        diagnose(package, path)
        manifest = package / "Cargo.toml"
        for edition in ["2024", "2021"]:
            if edition == "2021":
                manifest.write_text(manifest.read_text().replace('edition = "2024"', 'edition = "2021"'))
            assert f'edition = "{edition}"' in manifest.read_text()
            for release in (False, True):
                profile = "release" if release else "debug"
                print(edition, profile, flush=True)
                work = path / f"{edition} {profile}"
                work.mkdir()
                check_package(package, work, release, expected)


if __name__ == "__main__":
    main()
