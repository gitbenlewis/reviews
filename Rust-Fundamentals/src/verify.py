"""Capture exact Rust outputs for the printed and interactive comparisons."""

from pathlib import Path
import json
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / "examples/rust"
CASES = ["samples", "damaged", "blank", "range", "convert", "total", "repeated", "rounded", "zero"]
DIAGNOSTICS = {
    "E0502": (4, "S01"), "E0382": (4, "S01 / S01"), "E0594": (2, "8"),
    "E0384": (3, "1"), "E0308": (1, "750000"), "E0004": (4, "1 1000"),
    "E0603": (6, "1000"), "E0432": (5, "2"), "edition": (3, "S01"),
}


def diagnose(package: Path, target: Path) -> None:
    for name, (line, output) in DIAGNOSTICS.items():
        for edition in ("2024", "2021"):
            for side in ("before", "after"):
                path = Path("diagnostics", name, side + ".rs")
                binary = target / "snippet"
                proc = subprocess.run(
                    ["rustc", f"--edition={edition}", "--error-format=json", path, "-o", binary],
                    cwd=package, capture_output=True, text=True, timeout=30)
                if side == "after" or (name, edition) == ("edition", "2021"):
                    assert proc.returncode == 0, (path, proc.stderr)
                    printed = subprocess.check_output([binary], text=True, timeout=10)
                    assert printed == output + "\n", (name, printed)
                    continue
                assert proc.returncode != 0, path
                records = [json.loads(s) for s in proc.stderr.splitlines()]
                failures = [r for r in records if r["level"] == "error" and r["spans"]]
                assert len(failures) == 1, (path, failures)
                reason = failures[0]
                if name != "edition":
                    assert reason["code"]["code"] == name, (path, reason)
                assert any(s["is_primary"] and s["line_start"] == line and
                           Path(s["file_name"]) == path for s in reason["spans"]), (path, reason)
    print("Rejected snippets, fixes and edition behavior verified")


def fixture(package: Path, name: str) -> bytes:
    if name == "damaged":
        return b"S01\t24 mb\n\xff\n"
    return (package / "fixtures" / f"{name}.tsv").read_bytes()


def compare(binary: Path, data: bytes) -> dict:
    results = {}
    text = subprocess.check_output([binary], input=data, timeout=10).decode()
    for row in text.splitlines():
        policy, status, *values = row.split("\t")
        if status == "Ok":
            results[policy] = {"rows": int(values[0]), "bytes": values[1]}
        else:
            # The host's UTF-8 error text may differ. The line and error class are stable.
            msg = values[0].split(": read error:")[0] + ": read error" if ": read error:" in values[0] else values[0]
            results[policy] = {"error": msg}
    assert results["loop"] == results["try_fold"]
    return results


def capture(package: Path, target: Path) -> dict:
    """Replay each short prefix separately. Never infer a subtotal from a failed call."""
    binary = target / "examples/compare"
    samples = {}
    for name in CASES:
        data = fixture(package, name)
        results = compare(binary, data)
        trace, prefix, stopped = [], bytearray(), False
        for raw in data.splitlines(keepends=True):
            prefix.extend(raw)
            step = {"line": raw.rstrip(b"\r\n").decode(errors="backslashreplace")}
            if stopped:
                step["skipped"] = True
            else:
                step.update(compare(binary, bytes(prefix))["loop"])
                stopped = "error" in step
                if raw.strip() and raw != b"\xff\n":
                    amount = compare(binary, raw)["loop"].get("bytes")
                    if amount is not None:
                        step["amount"] = amount
            trace.append(step)
        samples[name] = {**results, "trace": trace}
    return samples


def verify_baselines(cases: dict) -> None:
    for name, (rows, total) in {
        "samples": (2, 24_750_000), "repeated": (2, 1002), "rounded": (2, 1_500_000), "zero": (2, 1000)
    }.items():
        assert cases[name]["loop"] == {"rows": rows, "bytes": str(total)}
    for name, error in {
        "damaged": "line 2: read error", "blank": "line 3: unknown unit", "range": "line 1: invalid number",
        "convert": "line 1: overflow", "total": "line 2: total overflow",
    }.items():
        assert cases[name]["loop"] == {"error": error}
    for name, c in cases.items():
        expected = {"rows": 1, "bytes": "24000000"} if name == "damaged" else c["loop"]
        assert c["map_while"] == expected
    assert cases["blank"]["trace"][3]["skipped"]
    assert cases["total"]["trace"][0]["bytes"] == str(2**64 - 1)


def generate() -> str:
    with TemporaryDirectory(prefix="rust evidence ") as tmp:
        dest = Path(tmp)
        subprocess.run(["cargo", "build", "-q", "--locked", "--offline", "--examples",
                        "--target-dir", dest], cwd=PACKAGE, check=True)
        cases = capture(PACKAGE, dest / "debug")
        verify_baselines(cases)
        diagnose(PACKAGE, dest)
    return json.dumps(cases, indent=2, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    snapshot = ROOT / "src/results.json"
    contents = generate()
    if args.check:
        assert contents == snapshot.read_text(), "Rust outputs changed"
    else:
        snapshot.write_text(contents)
    print("Rust comparison results verified")
