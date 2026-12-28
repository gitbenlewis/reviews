# X01 · How common among whom?
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# What fraction of the selected group had DEE?
check("M01", 100 * v[["nzDEE"]] / v[["nzGroup"]])

# What fraction of those with DEE lacked a named syndrome?
check("M02", 100 * v[["nzUnknown"]] / v[["nzDEE"]])
