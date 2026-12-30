"""X07 · Follow-up at 18 months"""
from common import check, values

v = values()

# Infants assessed at 18 months
check("M17", v["devA"] + v["devB"])

# Randomized infants outside the assessment
check("M18", v["icAll"] - v["devA"] - v["devB"])

# Epilepsy outcome denominator
check("M19", v["eA"] + v["eB"])

# Difference between assessment and epilepsy totals
check("M20", v["devA"] + v["devB"] - v["eA"] - v["eB"])

# Mean score contrast as reported
check("M21", v["scoreB"] - v["scoreA"])
