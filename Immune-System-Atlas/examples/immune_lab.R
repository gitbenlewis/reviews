# Run the six simulated exercises, or select one by number.
path <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE))
# Rscript can encode spaces in the --file argument on Unix.
if (!file.exists(path)) path <- gsub("~+~", " ", path, fixed = TRUE)
inputs <- file.path(dirname(normalizePath(path)), "inputs")

read_input <- function(name) {
  read.csv(file.path(inputs, name), na.strings = "", stringsAsFactors = FALSE)
}

emit <- function(exercise, group, measure, value, unit, numerator = "", denominator = "", basis = "") {
  result <- if (is.na(value)) "" else sub("\\.?0+$", "", sprintf("%.4f", value))
  if (is.na(numerator)) numerator <- ""
  if (is.na(denominator)) denominator <- ""
  cat(paste(exercise, group, measure, result, unit, numerator, denominator, basis,
            "simulated", sep = "\t"), "\n", sep = "")
}

counts <- function() {
  rows <- read_input("counts.csv")
  absolute <- rows$lymphocytes_per_ul * rows$b_percent / 100
  for (i in seq_len(nrow(rows))) {
    emit(1, rows$sample[i], "B cell count", absolute[i], "cells/uL")
  }
}

tissue <- function() {
  rows <- read_input("tissue.csv")
  for (site in unique(rows$tissue)) {
    samples <- rows[rows$tissue == site & rows$status == "measured", ]
    # A donor with two samples still contributes only one fraction.
    donors <- split(samples, samples$donor)
    total <- sum(samples$total)
    emit(2, site, "Measured samples", nrow(samples), "samples")
    emit(2, site, "Contributors", length(donors), "donors")
    emit(2, site, "Recovered cells", total, "cells")
    for (label in c("B", "T")) {
      field <- paste0(tolower(label), "_cells")
      cells <- sum(samples[[field]])
      fractions <- vapply(donors, function(group) {
        sum(group[[field]]) / sum(group$total)
      }, numeric(1))
      emit(2, site, paste(label, "cell pooled fraction"), 100 * cells / total, "%",
           cells, total, "recovered immune cells")
      emit(2, site, paste(label, "cell mean of donor fractions"), 100 * mean(fractions), "%",
           denominator = length(donors), basis = "donors")
    }
  }
}

age <- function() {
  rows <- read_input("age.csv")
  for (i in seq_len(nrow(rows))) {
    row <- rows[i, ]
    group <- paste(row$group, row$assay, sep = " / ")
    emit(3, group, "Coverage", 100 * row$measured / row$eligible, "%",
         row$measured, row$eligible, "eligible people")
    if (row$assay == "PBMC RNA") {
      emit(3, group, "B cell pooled fraction", 100 * row$b_cells / row$total, "%",
           row$b_cells, row$total, "recovered PBMCs")
    } else {
      emit(3, group, "Reported mean B cell count", row$absolute_per_ul, "cells/uL",
           denominator = row$measured, basis = "measured people")
    }
  }
}

vaccine <- function() {
  rows <- read_input("vaccine.csv")
  paired <- rows[complete.cases(rows[c("baseline_au", "day28_au")]), ]
  changes <- paired$day28_au - paired$baseline_au
  for (i in seq_len(nrow(paired))) {
    emit(4, paired$participant[i], "Antibody change", changes[i], "AU")
  }
  with_rna <- sum(!is.na(paired$day1_rna_log2))
  emit(4, "Cohort", "Antibody pairs", nrow(paired), "people",
       denominator = nrow(rows), basis = "enrolled people")
  emit(4, "Cohort", "Pairs with RNA", with_rna, "people",
       denominator = nrow(paired), basis = "people with antibody pairs")
  emit(4, "Cohort", "Mean antibody change", mean(changes), "AU",
       denominator = nrow(paired), basis = "people with antibody pairs")
}

decay <- function() {
  rows <- read_input("decay.csv")
  original <- rows$initial_au * 2^(-rows$day / rows$half_life_days)
  elapsed <- rows$day - rows$recall_day
  added <- ifelse(elapsed < 0, 0, rows$recall_au * 2^(-elapsed / rows$half_life_days))
  for (i in seq_len(nrow(rows))) {
    group <- paste("Day", rows$day[i])
    emit(5, group, "Initial contribution", original[i], "AU")
    emit(5, group, "Recall contribution", added[i], "AU")
    emit(5, group, "Combined signal", original[i] + added[i], "AU")
  }
}

risk <- function() {
  arms <- read_input("risk.csv")
  if (length(unique(arms$months)) != 1) stop("Compare risks at the same follow-up time.")
  risks <- setNames(arms$events / arms$people, arms$arm)
  for (i in seq_len(nrow(arms))) {
    emit(6, arms$arm[i], paste("Risk at", arms$months[i], "months"), 100 * risks[i], "%",
         arms$events[i], arms$people[i], "people followed")
  }
  reduction <- risks["Control"] - risks["Vaccine"]
  relative <- if (risks["Control"] == 0) NA_real_ else 100 * reduction / risks["Control"]
  emit(6, "Trial", "Absolute risk reduction", 100 * reduction, "percentage points")
  emit(6, "Trial", "Relative risk reduction", relative, "%", basis = "control risk")
}

exercises <- list(counts, tissue, age, vaccine, decay, risk)
args <- commandArgs(trailingOnly = TRUE)
if (length(args) > 1 || (length(args) == 1 && !args %in% as.character(1:6))) {
  stop("Usage: Rscript --vanilla immune_lab.R [1-6]")
}
cat("exercise\tgroup\tmeasure\tvalue\tunit\tnumerator\tdenominator\tbasis\torigin\n")
if (length(args)) {
  exercises[[as.integer(args)]]()
} else {
  for (exercise in exercises) exercise()
}
