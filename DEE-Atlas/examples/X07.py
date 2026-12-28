"""X07 · Who returned at 18 months?"""
from common import check, values

v = values()

# How many infants were assessed at 18 months?
check("M17", v["devA"] + v["devB"])

# How many randomized infants were outside that total?
check("M18", v["icAll"] - v["devA"] - v["devB"])

# What was the denominator for the epilepsy outcome?
check("M19", v["eA"] + v["eB"])

# How much smaller was the epilepsy analysis than the assessment total?
check("M20", v["devA"] + v["devB"] - v["eA"] - v["eB"])

# What was the mean score contrast in the paper’s direction?
check("M21", v["scoreB"] - v["scoreA"])
