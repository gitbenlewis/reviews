"""X12 · Early outcomes and adverse events"""
from common import check, values

v = values()

# Participants across the three reported groups
check("M34", v["ky12"] + v["ky6"] + v["ky3"])

# Change in seizure-free days
check("M35", v["kyEnd"] - v["kyStart"])

# At least 50% seizure reduction
check("M36", 100 * v["kyResp"] / v["kyN"])

# No countable seizures during follow-up
check("M37", 100 * v["kyFull"] / v["kyN"])

# Treatment-emergent adverse events
check("M38", 100 * v["kyAff"] / v["kyN"])
