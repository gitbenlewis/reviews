"""Python loads SGC tables. Rust evaluates eligible groups, endpoints and fractions."""
import argparse
from common import counts, table

try:
    import reviews_sgc as lab
except ImportError as exc:
    raise SystemExit("Build reviews_sgc in your active environment. See README.md under Python + Rust.") from exc


def percent(value):
    return "undefined" if value is None else f"{value:.1f}%"


def follow_up(result):
    month, event = result
    return f"{month} months {'detected' if event else 'censored'}"


def solve(ids):
    if "X01" in ids:
        print(" / ".join(map(percent, lab.case_mix(counts()))))
    if "X02" in ids:
        rows = [(r["person"], r["primary"], r["phase"]) for r in table("specimens")]
        people, sites, missing, before, after = lab.specimens(rows)
        print(f"{people} people, {sites} known sites, {missing} unknown, {before} specimens -> {after} specimens")
    if "X03" in ids:
        calls = [(r["rna"], r["repeat"]) for r in table("testing")]
        a, n, b, m, untested, unresolved = lab.testing(calls)
        print(f"{a}/{n} confirmed -> {b}/{m} confirmed, {untested} untested, {unresolved} unresolved")
    if "X04" in ids:
        visits = [(int(r["month"]), r["distant"]) for r in table("visits")]
        print(follow_up(lab.endpoint(visits, 18)), "->", follow_up(lab.endpoint(visits, 24)))
    if "X05" in ids:
        rows = [(r["arm"], r["endpoint"], int(r["percent"])) for r in table("accOutcomes")]
        ax, obs, orr = lab.outcomes(rows)
        print(f"{ax}% vs {obs}% PFS, {orr}% axitinib ORR")
    if "X06" in ids:
        print(" / ".join(map(percent, lab.origins(counts()))))
    if "X07" in ids:
        profiles = [(int(r["hras"]), int(r["pik3ca"])) for r in table("profiles")]
        n, d, both, hras, pik3ca = lab.reverse(counts(), profiles)
        print(f"{n}/{d} published, {both}/{hras} vs {both}/{pik3ca} simulated")
    if "X08" in ids:
        reads = [(int(r["variant"]), int(r["depth"])) for r in table("reads")]
        print(" / ".join(map(percent, lab.read_fractions(reads))))
    if "X09" in ids:
        treated, evaluable, values = lab.responses(counts())
        pr, sd, combined = map(percent, values)
        print(f"{treated} treated, {evaluable} evaluable, {pr} PR, {sd} SD, {combined} PR + SD")
    if "X10" in ids:
        subset = next(r for r in table("cohorts") if r["id"] == "fits")
        plan = next(r for r in table("evidence") if r["id"] == "plan")
        n, d, h, he, chosen, sgc = lab.selected_cases(counts(), subset["parent"], plan["kind"])
        print(f"All {n} treated, {d} evaluable. HRAS {h} treated, {he} evaluable. "
              f"{chosen} selected, {sgc} salivary. SGC ORR unavailable.")


if __name__ == "__main__":
    exercises = ["X01", "X02", "X03", "X04", "X05", "X06", "X07", "X08", "X09", "X10"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="*", help="Choose from " + ", ".join(exercises))
    ids = parser.parse_args().exercise
    if any(item not in exercises for item in ids):
        parser.error("Choose from " + ", ".join(exercises))
    solve(ids or exercises)
