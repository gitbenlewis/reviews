# Run with Rscript --vanilla solve.R. Only base R is needed.
args <- commandArgs(trailingOnly = FALSE)
root <- dirname(normalizePath(sub("^--file=", "", grep("^--file=", args, value = TRUE))))
read_data <- function(name) read.csv(file.path(root, paste0(name, ".csv")), stringsAsFactors = FALSE)
emit <- function(lab, measure, value) cat(sprintf("%d,%s,%.6f\n", lab, measure, value), sep = "")
cat("exercise,measure,value\n")
flow <- read_data("flow")
n <- setNames(flow$count, flow$id)
for (key in c("attempted", "successful")) {
  emit(1, key, if (n[key] == 0) NA_real_ else n["positive"] / n[key])
}
g <- read_data("landscape")
for (i in which(!is.na(g$positive))) {
  emit(1, g$feature[i], if (g$cohort_size[i] == 0) NA_real_ else g$positive[i] / g$cohort_size[i])
}

profiles <- read_data("profiles")
tab <- with(profiles, table(factor(KRAS, levels = 0:1), factor(TP53, levels = 0:1)))
for (a in c("1", "0")) for (b in c("1", "0")) emit(2, paste0(a,b), tab[a,b])
x <- read_data("observations")
d <- function(k) x[x$lab == k, ]
with(d(3), emit(3, paste(item, "residual"), (as.numeric(a)+as.numeric(b))/2-as.numeric(c)))
with(d(4), {
  p <- as.numeric(a)
  emit(4, item, p * as.numeric(b) / (p * as.numeric(c) + 2 * (1-p)))
})
paired <- subset(d(5), a == "negative" & b %in% c("positive","negative"))
emit(5, "evaluable", nrow(paired))
emit(5, "additional", sum(paired$b == "positive"))
with(d(6), {
  p <- as.numeric(a)
  emit(6, item, p * as.numeric(b) + (1-p) * as.numeric(c))
})
with(d(7), {
  emit(7, "pooled", sum(as.numeric(a))/sum(as.numeric(b)))
  emit(7, "donor mean", mean(as.numeric(a)/as.numeric(b)))
})
time <- as.numeric(d(8)$a)
event <- as.numeric(d(8)$b)
surv <- 1
for (day in sort(unique(time[event == 1]))) {
  risk <- sum(time >= day)
  surv <- surv * (1 - sum(event[time == day])/risk)
  emit(8, paste("risk", day), risk)
  emit(8, paste("survival", day), surv)
}
with(d(9), emit(9, item, (1 - as.numeric(a))^as.numeric(b)))
detected <- subset(d(10), c == "covered" & b == "detected")
emit(10, detected$item, as.numeric(detected$a))
