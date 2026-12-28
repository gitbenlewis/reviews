"""X05 · Read a developmental scale"""
from common import check, values

v = values()

# What proportion of the SCN2A study had epilepsy?
check("M11", 100 * v["scnEpi"] / v["scnAll"])

# How far apart were the reported annual decline magnitudes?
check("M12", v["scnMax"] - v["scnMin"])
