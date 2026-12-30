"""X11 · Safety and completion"""
from common import check, values

v = values()

# Participants who did not complete the trial
check("M31", v["qTrial"] - v["qDone"])

# Completers reaching the response threshold
check("M32", 100 * v["qHalf"] / v["qDone"])

# How many ASO recipients had both seizure improvement and a ventricular safety observation?
if v["asoN"] != v["asoImp"] or v["asoN"] != v["asoH"]:
    raise ValueError("Marginals alone do not identify the overlap")
check("M33", v["asoN"])
