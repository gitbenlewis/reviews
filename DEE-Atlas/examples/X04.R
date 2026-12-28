# X04 · Frequency versus responders
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# How far apart were the published responder percentages?
check("M09", v[["drActive"]] - v[["drControl"]])

# How large is the drop between the two active-arm group medians?
check("M10", 100 * (v[["drB"]] - v[["drT"]]) / v[["drB"]])
