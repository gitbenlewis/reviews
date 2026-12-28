# X12 · Deconstruct an early headline
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# How many participants are represented in the release’s three groups?
check("M34", v[["ky12"]] + v[["ky6"]] + v[["ky3"]])

# By how many percentage points did seizure-free days change?
check("M35", v[["kyEnd"]] - v[["kyStart"]])

# What proportion reached at least a 50% reduction?
check("M36", 100 * v[["kyResp"]] / v[["kyN"]])

# What proportion had no countable seizures during available follow-up?
check("M37", 100 * v[["kyFull"]] / v[["kyN"]])

# What fraction had treatment-emergent adverse events?
check("M38", 100 * v[["kyAff"]] / v[["kyN"]])
