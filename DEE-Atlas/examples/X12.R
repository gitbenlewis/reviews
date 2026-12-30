# X12 · Early outcomes and adverse events
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# Participants across the three reported groups
check("M34", v[["ky12"]] + v[["ky6"]] + v[["ky3"]])

# Change in seizure-free days
check("M35", v[["kyEnd"]] - v[["kyStart"]])

# At least 50% seizure reduction
check("M36", 100 * v[["kyResp"]] / v[["kyN"]])

# No countable seizures during follow-up
check("M37", 100 * v[["kyFull"]] / v[["kyN"]])

# Treatment-emergent adverse events
check("M38", 100 * v[["kyAff"]] / v[["kyN"]])
