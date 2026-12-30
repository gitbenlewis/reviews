"""X01 · DEE frequency in a selected group"""
from common import check, values

v = values()

# DEE among selected participants
check("M01", 100 * v["nzDEE"] / v["nzGroup"])

# DEE without a named syndrome
check("M02", 100 * v["nzUnknown"] / v["nzDEE"])
