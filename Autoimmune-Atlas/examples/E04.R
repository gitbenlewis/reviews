# Can the plotted cell count be reconciled with the source totals?
script <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE)[1])
inputs <- file.path(dirname(normalizePath(script)), "inputs")
data <- read.csv(file.path(inputs, "bins.csv"), colClasses = "character", encoding = "UTF-8")

plotted <- sum(as.numeric(data$cells))
sources <- read.csv(file.path(inputs, "origins.csv"), colClasses = "character", encoding = "UTF-8")
total <- sum(as.numeric(sources$cells))
cat(sprintf("Pooled grid %d\n", plotted))
for (i in seq_len(nrow(sources))) {
  cat(sprintf("%s %s\n", sources$origin[i], sources$cells[i]))
}
cat(sprintf("Discrepancy %d\n", plotted - total))
stopifnot(plotted == total)
