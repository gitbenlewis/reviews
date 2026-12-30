"""X09 · New and previously published cases"""
from common import check, values

v = values()

# Total across four phenotypes
check("M25", v["ke"] + v["kOther"] + v["kShe"] + v["kElse"])

# Total across publication strata
check("M26", v["kNew"] + v["kPrior"])

# EIMFS among new cases
check("M27", 100 * v["kNewE"] / v["kNew"])
