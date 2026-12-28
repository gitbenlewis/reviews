"""X06 · Use the original fractions"""
from common import check, values

v = values()

# What was the combination-group cessation proportion?
check("M13", 100 * v["stopA"] / v["icA"])

# What was the hormonal-only cessation proportion?
check("M14", 100 * v["stopB"] / v["icB"])

# What is the combination minus hormonal-alone difference?
check("M15", 100 * (v["stopA"] / v["icA"] - v["stopB"] / v["icB"]))

# How many infants had serious reactions requiring hospitalization across arms?
check("M16", v["saA"] + v["saB"])
