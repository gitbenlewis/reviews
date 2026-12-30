"""X04 · Frequency versus responders"""
from common import check, values

v = values()

# Difference in responder percentages
check("M09", v["drActive"] - v["drControl"])

# Relative decline between active-arm medians
check("M10", 100 * (v["drB"] - v["drT"]) / v["drB"])
