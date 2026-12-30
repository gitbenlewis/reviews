# X06 · Absolute difference in spasm control
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# Cessation with combination therapy
check("M13", 100 * v[["stopA"]] / v[["icA"]])

# Cessation with hormonal therapy alone
check("M14", 100 * v[["stopB"]] / v[["icB"]])

# Combination minus hormonal therapy
check("M15", 100 * (v[["stopA"]] / v[["icA"]] - v[["stopB"]] / v[["icB"]]))

# Infants hospitalized for serious reactions
check("M16", v[["saA"]] + v[["saB"]])
