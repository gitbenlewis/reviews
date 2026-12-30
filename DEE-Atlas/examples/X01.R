# X01 · DEE frequency in a selected group
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# DEE among selected participants
check("M01", 100 * v[["nzDEE"]] / v[["nzGroup"]])

# DEE without a named syndrome
check("M02", 100 * v[["nzUnknown"]] / v[["nzDEE"]])
