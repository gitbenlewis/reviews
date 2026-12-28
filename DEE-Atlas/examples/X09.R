# X09 · Separate new and published cases
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# How many people are accounted for by the four phenotype groups?
check("M25", v[["ke"]] + v[["kOther"]] + v[["kShe"]] + v[["kElse"]])

# How do the publication strata reconcile?
check("M26", v[["kNew"]] + v[["kPrior"]])

# What fraction of new cases had EIMFS?
check("M27", 100 * v[["kNewE"]] / v[["kNew"]])
