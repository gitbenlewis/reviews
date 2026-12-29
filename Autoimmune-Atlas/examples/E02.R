# Why does simple division miss the survey estimate?
script <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE)[1])
inputs <- file.path(dirname(normalizePath(script)), "inputs")
data <- read.csv(file.path(inputs, "nhanes.csv"), colClasses = "character", encoding = "UTF-8")

for (i in seq_len(nrow(data))) {
  x <- data[i, ]
  crude <- 100 * as.numeric(x$positive) / as.numeric(x$tested)
  cat(sprintf("%s | crude %.1f%% | weighted %s%% (%s to %s)\n",
              x$ages, crude, x$weighted, x$low, x$high))
}
