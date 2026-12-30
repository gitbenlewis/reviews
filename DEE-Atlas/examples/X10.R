# X10 · Two definitions of response
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# Quinidine exposure in the registry
check("M28", 100 * v[["qUsed"]] / v[["qReg"]])

# Exposed participants with more than 50% reduction
check("M29", 100 * v[["qResp"]] / v[["qUsed"]])

# Broader benefit definition in EIMFS
check("M30", 100 * v[["qBen"]] / v[["qRev"]])
