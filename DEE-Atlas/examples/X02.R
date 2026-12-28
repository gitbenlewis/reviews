# X02 · Follow the diagnostic workup
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# How many causes were identified across both stages?
check("M03", v[["initial"]] + v[["further"]])

# What proportion of analyzed infants had a cause identified?
check("M04", 100 * v[["known"]] / v[["evaluated"]])

# What fraction of the initially unresolved group underwent genetic testing?
check("M05", 100 * v[["tested"]] / v[["unresolved"]])
