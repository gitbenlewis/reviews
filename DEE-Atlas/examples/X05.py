"""X05 · Developmental scale changes"""
from common import check, values

v = values()

# Epilepsy in the SCN2A study
check("M11", 100 * v["scnEpi"] / v["scnAll"])

# Difference in annual decline magnitudes
check("M12", v["scnMax"] - v["scnMin"])
