"""X06 · Absolute difference in spasm control"""
from common import check, values

v = values()

# Cessation with combination therapy
check("M13", 100 * v["stopA"] / v["icA"])

# Cessation with hormonal therapy alone
check("M14", 100 * v["stopB"] / v["icB"])

# Combination minus hormonal therapy
check("M15", 100 * (v["stopA"] / v["icA"] - v["stopB"] / v["icB"]))

# Infants hospitalized for serious reactions
check("M16", v["saA"] + v["saB"])
