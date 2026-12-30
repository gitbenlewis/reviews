# X03 · Seizure diaries and overnight recordings
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# Patients across the diagnostic groups
check("M06", v[["lgsRep"]] + v[["drRep"]] + v[["elseRep"]])

# Proportion with LGS
check("M07", 100 * v[["lgsRep"]] / sum(v[c("lgsRep", "drRep", "elseRep")]))

# Excess enrollment in the electronic diary group relative to the overnight group
check("M08", v[["diary"]] - v[["overnight"]])
