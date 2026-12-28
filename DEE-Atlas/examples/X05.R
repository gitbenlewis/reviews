# X05 · Read a developmental scale
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# What proportion of the SCN2A study had epilepsy?
check("M11", 100 * v[["scnEpi"]] / v[["scnAll"]])

# How far apart were the reported annual decline magnitudes?
check("M12", v[["scnMax"]] - v[["scnMin"]])
