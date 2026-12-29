# How does each study define who could be counted?
script <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE)[1])
inputs <- file.path(dirname(normalizePath(script)), "inputs")
data <- read.csv(file.path(inputs, "population.csv"), colClasses = "character", encoding = "UTF-8")

for (i in seq_len(nrow(data))) {
  x <- data[i, ]
  cat(x$country, x$start, "to", x$end, "|", x$conditions, "conditions |", x$people,
      "people |", paste0(x$percent, "%\n"))
  cat(x$method, "\n", x$definition, "\n", sep = "")
}
