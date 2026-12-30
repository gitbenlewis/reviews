# X02 · Diagnostic yield across stages
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# Causes identified across both stages
check("M03", v[["initial"]] + v[["further"]])

# Infants with an identified cause
check("M04", 100 * v[["known"]] / v[["evaluated"]])

# Genetic testing after an unresolved assessment
check("M05", 100 * v[["tested"]] / v[["unresolved"]])
