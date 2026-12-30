# X04 · Frequency versus responders
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# Difference in responder percentages
check("M09", v[["drActive"]] - v[["drControl"]])

# Relative decline between active-arm medians
check("M10", 100 * (v[["drB"]] - v[["drT"]]) / v[["drB"]])
