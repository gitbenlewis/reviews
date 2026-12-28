"""Build atom contacts and broken backbone traces from the two frozen PDB entries."""

import hashlib
import itertools
import math
import re


def ranges(numbers):
    spans = []
    for _, group in itertools.groupby(enumerate(sorted(numbers)), lambda pair: pair[1] - pair[0]):
        values = [n for _, n in group]
        spans.append(str(values[0]) if len(values) == 1 else f"{values[0]}–{values[-1]}")
    return ", ".join(spans)


def nearest(residue, target):
    """Minimize before rounding. The last three atom fields are orthogonal coordinates in Å."""
    if not residue:
        return None, "", ""
    distance, a, b = min((math.dist(u[2:], v[2:]), u[0], v[0]) for u in residue for v in target)
    return round(distance, 3), a, b


def read_model(raw, model, chains):
    """Read the author numbering in single-model X-ray entries with identity assembly operators."""
    pdb = model["pdb"]
    if hashlib.sha256(raw).hexdigest() != model["sha256"]:
        raise ValueError(f"Coordinate digest differs from the cited {pdb} deposition")
    sequence = {ch["chain"]: {} for ch in chains}
    residues, omitted, atoms = {}, {}, {}
    target_key = model["componentChain"], model["componentNumber"]
    operators, bonds = [], set()
    for line in raw.decode("ascii").splitlines():
        if line.startswith("REMARK 350   BIOMT"):
            operators.append([float(n) for n in line.split()[4:]])
        elif line.startswith("REMARK   2 RESOLUTION."):
            if float(line.split()[3]) != model["resolution"]:
                raise ValueError(f"Resolution mismatch for {pdb}")
        elif re.match(r"REMARK (465|470)     [A-Z]{3} ", line):
            letter, number = line[19], int(line[20:26])
            if line.startswith("REMARK 465"):
                sequence[letter][number] = line[15:18]
            else:
                omitted[letter, number] = line[26:].split()
        elif line.startswith(("ATOM  ", "HETATM")):
            name, letter, number = line[17:20], line[21], int(line[22:26])
            element = line[76:78].strip()
            if name == "HOH" or element in ("D", "H"):
                continue
            if line[16] != " " or line[26] != " " or float(line[54:60]) != 1:
                raise ValueError(f"Review alternate positions, insertions or occupancy in {pdb}")
            key = letter, number
            if key == target_key and name != model["component"]:
                raise ValueError(f"Unexpected contact target in {pdb}")
            atom = [line[12:16].strip(), element, float(line[30:38]), float(line[38:46]), float(line[46:54])]
            if atom[0] == "CA":
                sequence[letter][number] = name
            residues.setdefault(key, []).append(atom)
            if key == target_key:
                atoms[int(line[6:11])] = atom[0]
        elif line.startswith("CONECT"):
            first, *neighbors = map(int, line[6:].split())
            for other in neighbors:
                if first in atoms and other in atoms:
                    bonds.add(tuple(sorted([atoms[first], atoms[other]])))
    if operators != [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]:
        raise ValueError(f"Review biological assembly for {pdb}")
    target = residues[target_key]
    if len(target) != model["componentAtoms"] or {a for edge in bonds for a in edge} != set(atoms.values()):
        raise ValueError(f"Review target atoms and connectivity in {pdb}")
    coords = {"traces": {}, "protein": {}, "target": target, "bonds": sorted(bonds)}
    summary, measurements = [], []
    for chain in chains:
        letter = chain["chain"]
        labels = sequence[letter]
        if set(labels) != set(range(chain["start"], chain["end"] + 1)):
            raise ValueError(f"Check modeled and omitted residues for {pdb} {letter}")
        trace, observed, missing, incomplete = [], [], [], []
        for number, label in sorted(labels.items()):
            key = letter, number
            part = residues.get(key, [])
            partial = omitted.get(key, [])
            if part:
                alpha = next(atom[2:] for atom in part if atom[0] == "CA")
                if (not observed or number != observed[-1] + 1
                        or math.dist(trace[-1][-1][2:], alpha) > 4.5):
                    trace.append([])
                trace[-1].append([number, label, *alpha])
                observed.append(number)
                if partial:
                    incomplete.append(f"{label.title()}{number} ({', '.join(partial)})")
            else:
                missing.append(number)
            if letter != model["chain"]:
                continue
            if part:
                coords["protein"][str(number)] = part
            distance, protein_atom, target_atom = nearest(part, target)
            state = "Unmodeled" if not part else "Partial" if partial else "Modeled"
            measurements.append(dict(id=f"m-{pdb.lower()}-{number}", pdb=pdb, chain=letter,
                                     position=number, residue=label.title(), state=state,
                                     missingAtoms=partial, proteinAtom=protein_atom,
                                     target=model["component"], targetAtom=target_atom,
                                     distance=distance, unit="Å", refs=model["refs"]))
        coords["traces"][letter] = trace
        summary.append(dict(**chain, modeled=len(observed), segments=ranges(observed),
                            missing=ranges(missing), incomplete=incomplete))
    return coords, summary, measurements
