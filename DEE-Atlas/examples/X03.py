"""X03 · Seizure diaries and overnight recordings"""
from common import check, values

v = values()

# Patients across the diagnostic groups
check("M06", v["lgsRep"] + v["drRep"] + v["elseRep"])

# Proportion with LGS
check("M07", 100 * v["lgsRep"] / (v["lgsRep"] + v["drRep"] + v["elseRep"]))

# Excess enrollment in the electronic diary group relative to the overnight group
check("M08", v["diary"] - v["overnight"])
