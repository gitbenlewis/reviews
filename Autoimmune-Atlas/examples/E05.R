# Which marker appears in more than one disease comparison?
script <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE)[1])
inputs <- file.path(dirname(normalizePath(script)), "inputs")
data <- read.csv(file.path(inputs, "genetics.csv"), colClasses = "character", encoding = "UTF-8")

key <- paste(data$marker, data$allele)
for (i in seq_len(nrow(data))) {
  x <- data[i, ]
  cat(sprintf("%s %s | OR %s | %s to %s\n", key[i], x$condition, x$odds, x$low, x$high))
}
for (k in unique(key)) {
  n <- length(unique(data$condition[key == k]))
  cat(sprintf("%s | phenotypes in this selection %d\n", k, n))
}
