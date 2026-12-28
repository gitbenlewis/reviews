"""X03 · Audit a seizure diary comparison"""
from common import check, values

v = values()

# How many patients were in the three diagnostic groups?
check("M06", v["lgsRep"] + v["drRep"] + v["elseRep"])

# What share of these patients had LGS?
check("M07", 100 * v["lgsRep"] / (v["lgsRep"] + v["drRep"] + v["elseRep"]))

# How much larger was the electronic diary group than the overnight group in the spasms study?
check("M08", v["diary"] - v["overnight"])
