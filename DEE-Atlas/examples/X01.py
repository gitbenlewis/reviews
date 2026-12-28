"""X01 · How common among whom?"""
from common import check, values

v = values()

# What fraction of the selected group had DEE?
check("M01", 100 * v["nzDEE"] / v["nzGroup"])

# What fraction of those with DEE lacked a named syndrome?
check("M02", 100 * v["nzUnknown"] / v["nzDEE"])
