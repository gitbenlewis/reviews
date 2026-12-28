# X03 · Audit a seizure diary comparison
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# How many patients were in the three diagnostic groups?
check("M06", v[["lgsRep"]] + v[["drRep"]] + v[["elseRep"]])

# What share of these patients had LGS?
check("M07", 100 * v[["lgsRep"]] / sum(v[c("lgsRep", "drRep", "elseRep")]))

# How much larger was the electronic diary group than the overnight group in the spasms study?
check("M08", v[["diary"]] - v[["overnight"]])
