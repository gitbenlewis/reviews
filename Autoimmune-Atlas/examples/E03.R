# How many independent participants supplied the lupus samples?
script <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE)[1])
inputs <- file.path(dirname(normalizePath(script)), "inputs")
data <- read.csv(file.path(inputs, "arrays.csv"), colClasses = "character", encoding = "UTF-8")

arrays <- setNames(as.numeric(data$arrays), data$group)
cat(sprintf("Lupus participants %s\n", data$people[data$group == "Lupus"]))
cat(sprintf("Biological samples %d\n", arrays["Lupus"] + arrays["Healthy"]))
cat(sprintf("Technical repeats %d\n", arrays["Technical repeats"]))
cat(sprintf("All array records %d\n", sum(arrays)))
