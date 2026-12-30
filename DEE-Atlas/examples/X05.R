# X05 · Developmental scale changes
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# Epilepsy in the SCN2A study
check("M11", 100 * v[["scnEpi"]] / v[["scnAll"]])

# Difference in annual decline magnitudes
check("M12", v[["scnMax"]] - v[["scnMin"]])
