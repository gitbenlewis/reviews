# X10 · Two definitions of response
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# How many of the 43 registry participants tried quinidine?
check("M28", 100 * v[["qUsed"]] / v[["qReg"]])

# What fraction of exposed registry participants exceeded 50% reduction?
check("M29", 100 * v[["qResp"]] / v[["qUsed"]])

# What share met the review’s wider benefit definition in EIMFS?
check("M30", 100 * v[["qBen"]] / v[["qRev"]])
