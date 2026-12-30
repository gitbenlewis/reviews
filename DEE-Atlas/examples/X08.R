# X08 · EIMFS and KCNT1 ascertainment
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# KCNT1 among all EIMFS cases
check("M22", 100 * v[["ek"]] / v[["eim"]])

# KCNT1 among genetically explained EIMFS
check("M23", 100 * v[["ek"]] / v[["solved"]])

# EIMFS among KCNT1 cases
check("M24", 100 * v[["ke"]] / v[["kAll"]])
