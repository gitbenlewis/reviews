# Which outcomes were assessed for each disease after cell therapy?
script <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE)[1])
inputs <- file.path(dirname(normalizePath(script)), "inputs")
data <- read.csv(file.path(inputs, "cells.csv"), colClasses = "character", encoding = "UTF-8")

for (i in seq_len(nrow(data))) {
  x <- data[i, ]
  cat(sprintf("%s | %s | %s/%s %s | %s | %s\n", x$study, x$disease,
              x$met, x$eligible, x$outcome, x$followUp, x$role))
}
