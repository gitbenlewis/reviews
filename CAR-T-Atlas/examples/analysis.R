# Base R only. Run from any directory. The optional argument replaces data/.
options(OutDec = ".")
args <- commandArgs(trailingOnly = TRUE)
script <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE))
folder <- if (length(args)) args[1] else file.path(dirname(normalizePath(script)), "data")
input <- function(name) read.csv(file.path(folder, paste0(name, ".csv")), na.strings = "",
                                 stringsAsFactors = FALSE)
ratio <- function(n, total) if (total) n / total else NA_real_
emit <- function(number, label, value) {
    result <- if (is.na(value)) "NA" else sprintf("%.6f", value)
    cat(number, "\t", label, "\t", result, "\n", sep = "")
}
cat("exercise\tmetric\tvalue\n")
r <- input("remission")
for (i in seq_len(nrow(r))) emit(1, r$population[i], ratio(r$n[i], r$N[i]))

r <- input("reports")
emit(2, "reports", length(unique(r$report)))
emit(2, "studies", length(unique(r$study)))
emit(2, "survey_reports", length(unique(r$report[r$population == "survey"])))

r <- unique(input("features")[c("variant", "feature")])
emit(3, "variants", length(unique(r$variant)))
emit(3, "memberships", nrow(r))
for (label in c("two_targets", "one_receptor", "two_populations")) {
    emit(3, label, sum(r$feature == label))
}

r <- input("flow")
for (start in c("referral", "enrollment", "collection")) {
    days <- na.omit(r$infusion - r[[start]])
    emit(4, paste0(start, "_to_infusion"), ratio(length(days), sum(!is.na(r[[start]]))))
    emit(4, paste0(start, "_days_among_treated"), median(days))
}

# Events precede censorings at ties. Stop when follow-up runs out.
r <- input("km")
r <- r[!is.na(r$months), ]
known <- r$months >= 12 | r$status == "event"
ok <- r$months > 12 | (r$months == 12 & r$status == "censored")
emit(5, "observed_at_12", ratio(sum(ok), sum(known)))
times <- sort(unique(r$months[r$months <= 12 & r$status == "event"]))
km <- 1
for (t in times) {
    risk <- sum(r$months >= t)
    events <- sum(r$months == t & r$status == "event")
    km <- km * (1 - events / risk)
}
if (km > 0 && !any(r$months >= 12)) km <- NA_real_
emit(5, "km_at_12", km)

r <- input("surveys")
changes <- na.omit(r$month3 - r$baseline)
emit(6, "pairs", length(changes))
emit(6, "difference_in_means", mean(r$month3, na.rm = TRUE) - mean(r$baseline, na.rm = TRUE))
emit(6, "paired_change", mean(changes))
