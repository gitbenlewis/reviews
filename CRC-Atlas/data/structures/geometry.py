"""Distances to observed protein partners in the selected PDB assemblies."""

import hashlib
import math
import re
from itertools import groupby


def ranges(numbers):
    spans = []
    for _, group in groupby(enumerate(sorted(numbers)), lambda x: x[1] - x[0]):
        run = [n for _, n in group]
        spans.append(str(run[0]) if len(run) == 1 else f"{run[0]}–{run[-1]}")
    return ", ".join(spans)


def read_model(raw, model, chains):
    """Read assembly 1 of the five single-model entries. Exclude tags outside DBREF."""
    pdb = model["pdb"]
    if hashlib.sha256(raw).hexdigest() != model["sha256"]:
        raise ValueError(f"Verify changed {pdb} coordinates before using this model")
    lines = raw.decode("ascii").splitlines()
    selected = {c["chain"]: c for c in chains}
    labels, missing_atoms, parts = {ch: {} for ch in selected}, {}, {}
    bounds = {}
    first = False
    operators, assembly = [], set()
    for line in lines:
        if line.startswith("REMARK   2 RESOLUTION."):
            if float(line.split()[3]) != model["resolution"]:
                raise ValueError(f"Resolution differs for {pdb}")
        if line.startswith("REMARK 350 BIOMOLECULE:"):
            first = line.split()[-1] == "1"
        if first and line.startswith("REMARK 350 APPLY THE FOLLOWING TO CHAINS:"):
            assembly.update(line.split(":")[-1].strip().split(", "))
        if first and line.startswith("REMARK 350   BIOMT"):
            operators.append([float(n) for n in line.split()[4:]])
        if line.startswith("DBREF ") and line[12] in selected:
            fields = line.split()
            bounds[fields[2]] = (int(fields[3]), int(fields[4]), fields[6], int(fields[-2]))
        if re.match(r"REMARK (465|470)     [A-Z]{3} ", line) and line[19] in selected:
            ch, pos = line[19], int(line[20:26])
            if not selected[ch]["start"] <= pos <= selected[ch]["end"]:
                continue
            if line.startswith("REMARK 465"):
                labels[ch][pos] = line[15:18]
            else:
                missing_atoms[ch, pos] = line[26:].split()
        # The phosphorylated APC repeat includes phosphoserine and phosphothreonine.
        if not (line.startswith("ATOM  ") or
                (line.startswith("HETATM") and line[17:20] in ("SEP", "TPO"))):
            continue
        ch = line[21]
        if ch not in selected:
            continue
        pos, element = int(line[22:26]), line[76:78].strip()
        if not selected[ch]["start"] <= pos <= selected[ch]["end"] or element in ("D", "H"):
            continue
        if line[16] != " " or line[26] != " " or float(line[54:60]) != 1:
            raise ValueError(f"Review alternate positions, insertions or occupancy in {pdb}")
        labels[ch][pos] = line[17:20]
        atom = [line[12:16].strip(), element, float(line[30:38]), float(line[38:46]), float(line[46:54])]
        parts.setdefault((ch, pos), []).append(atom)

    identity = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]
    if operators != identity or not selected.keys() <= assembly:
        raise ValueError(f"Review assembly operators or chain selection for {pdb}")
    traces, summary = {}, []
    for ch, info in selected.items():
        start, end, accession, ref_start = bounds[ch]
        if (start, end, accession, ref_start) != (info["start"], info["end"], info["accession"], info["refStart"]):
            raise ValueError(f"Review {pdb} chain {ch} mapping")
        if set(labels[ch]) != set(range(start, end + 1)):
            raise ValueError(f"Review modeled and omitted residues for {pdb} chain {ch}")
        trace, observed, missing, partial = [], [], [], []
        for pos, label in sorted(labels[ch].items()):
            residue = parts.get((ch, pos))
            if not residue:
                missing.append(pos)
                continue
            ca = next(a[2:] for a in residue if a[0] == "CA")
            if not observed or pos != observed[-1] + 1 or math.dist(trace[-1][-1][2:], ca) > 4.5:
                trace.append([])
            trace[-1].append([pos, label, *ca])
            observed.append(pos)
            if (ch, pos) in missing_atoms:
                partial.append(f"{label.title()}{pos} ({', '.join(missing_atoms[ch, pos])})")
        traces[ch] = trace
        summary.append(dict(**info, modeled=len(observed), segments=ranges(observed),
                            missing=ranges(missing), incomplete=partial))
    subject = model["chain"]
    partners = [(atom[2:], ch, pos, atom[0]) for (ch, pos), atoms in parts.items() if ch != subject for atom in atoms]
    if not partners:
        raise ValueError(f"Missing contact partner in {pdb}")
    contacts, coords = [], {"traces": traces, "residues": {}}
    for (ch, pos), residue in parts.items():
        coords["residues"][f"{ch}{pos}"] = residue
    for pos, label in sorted(labels[subject].items()):
        residue = parts.get((subject, pos))
        nearest_atom, partner, number, atom, distance, partner_residue, other_missing = "", "", None, "", None, "", []
        if residue:
            # Take the minimum over the full set of heavy atoms before rounding.
            best, nearest_atom, partner, number, atom = min(
                (math.dist(point, other), a[0], ch, n, name)
                for a in residue for point in (a[2:],) for other, ch, n, name in partners)
            distance = round(best, 3)
            partner_residue = labels[partner][number].title()
            other_missing = missing_atoms.get((partner, number), [])
        partial = missing_atoms.get((subject, pos), [])
        state = "Unmodeled" if not residue else "Partial" if partial else "Modeled"
        contacts.append(dict(
            id=f"m-{pdb.lower()}-{pos}", pdb=pdb, chain=subject, position=pos,
            reference=pos + selected[subject]["refStart"] - selected[subject]["start"],
            residue=label.title(), state=state, missingAtoms=partial, proteinAtom=nearest_atom,
            partnerChain=partner, partnerPosition=number, partnerResidue=partner_residue,
            partnerMissing=other_missing, partnerAtom=atom, distance=distance, unit="Å", refs=model["refs"]))
    return coords, summary, contacts
