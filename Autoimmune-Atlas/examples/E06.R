# Can you recover a reported effect from the response counts alone?
script <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE)[1])
inputs <- file.path(dirname(normalizePath(script)), "inputs")
data <- read.csv(file.path(inputs, "tulip.csv"), colClasses = "character", encoding = "UTF-8")

for (i in seq_len(nrow(data))) {
  x <- data[i, ]
  active <- 100 * as.numeric(x$active) / as.numeric(x$total)
  placebo <- 100 * as.numeric(x$control) / as.numeric(x$placebo)
  cat(sprintf(paste0("%s %s %s | %.1f%% vs %.1f%% | crude %.1f pp ",
                     "| reported %.1f pp (%.1f to %.1f)\n"),
              x$trial, x$measure, x$role, active, placebo, active - placebo,
              as.numeric(x$difference), as.numeric(x$low), as.numeric(x$high)))
}
