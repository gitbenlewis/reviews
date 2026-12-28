"""X04 · Frequency versus responders"""
from common import check, values

v = values()

# How far apart were the published responder percentages?
check("M09", v["drActive"] - v["drControl"])

# How large is the drop between the two active-arm group medians?
check("M10", 100 * (v["drB"] - v["drT"]) / v["drB"])
