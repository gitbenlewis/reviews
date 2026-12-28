# X11 · Safety and completion
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
source(file.path(dirname(normalizePath(script)), "common.R"))
v <- values()

# How many crossover entrants did not complete?
check("M31", v[["qTrial"]] - v[["qDone"]])

# What proportion of completers achieved the reduction threshold?
check("M32", 100 * v[["qHalf"]] / v[["qDone"]])

# How many ASO recipients had both seizure improvement and a ventricular safety observation?
stopifnot(v[["asoN"]] == v[["asoImp"]], v[["asoN"]] == v[["asoH"]])
check("M33", v[["asoN"]])
