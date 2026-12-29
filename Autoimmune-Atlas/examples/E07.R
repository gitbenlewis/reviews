# Are 43 and 72 annualized rates or percentages during follow-up?
script <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE)[1])
inputs <- file.path(dirname(normalizePath(script)), "inputs")
data <- read.csv(file.path(inputs, "diabetes.csv"), colClasses = "character", encoding = "UTF-8")

for (i in seq_len(nrow(data))) {
  x <- data[i, ]
  if (x$unit == "people") {
    active <- 100 * as.numeric(x$active) / as.numeric(x$activeTotal)
    placebo <- 100 * as.numeric(x$control) / as.numeric(x$controlTotal)
    cat(sprintf("%s observed %.1f%% vs %.1f%%\n", x$study, active, placebo))
  } else {
    cat(sprintf("%s %s | %s vs %s %s\n", x$study, x$measure, x$active, x$control, x$unit))
  }
}
cat("Do not annualize participant fractions or combine the studies.\n")
