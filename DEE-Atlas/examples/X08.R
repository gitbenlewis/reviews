# X08 · Turn the question around
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# Among people selected for EIMFS, what fraction had a KCNT1 cause?
check("M22", 100 * v[["ek"]] / v[["eim"]])

# Among those with a genetic cause, what fraction had KCNT1 involvement?
check("M23", 100 * v[["ek"]] / v[["solved"]])

# In the KCNT1 series, how common was EIMFS?
check("M24", 100 * v[["ke"]] / v[["kAll"]])
