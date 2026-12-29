# Recalculate the fictional exercises using base R and its standard stats package.
options(OutDec = ".")
args <- commandArgs(trailingOnly = TRUE)
ids <- c("1", "2", "4", "5", "6", "8")
if (length(args) > 1L || any(!args %in% ids)) stop("Choose 1, 2, 4, 5, 6 or 8.")
if (length(args)) ids <- args

script <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE))
folder <- dirname(normalizePath(script))
table_file <- function(name) {
    file <- file.path(folder, name)
    if (!file.exists(file) && name != "inputs.csv")
        file <- file.path(dirname(folder), "data", name)
    read.csv(file, stringsAsFactors = FALSE, na.strings = "")
}
emit <- function(lab, scenario, values, probability = FALSE) {
    out <- ifelse(is.na(values), "NA", sprintf(if (probability) "%.8f" else "%.0f", values))
    for (i in seq_along(out))
        cat(lab, "\tfictional_", scenario, "\t", names(values)[i], "\t", out[i], "\n", sep = "")
}

inputs <- table_file("inputs.csv")
v <- setNames(inputs$value, inputs$fictional_input)
if (any(ids %in% c(1, 2))) {
    n <- v[["templates"]]
    p <- v[["target_probability"]]
    stopifnot(n >= 0, n == floor(n), 0 <= p, p <= 1)
    zero <- dbinom(0, n, p)
    if (1 %in% ids)
        emit(1, "templates", c(zero = zero, one = dbinom(1, n, p),
                               at_least_two = pbinom(1, n, p, lower.tail = FALSE)), TRUE)
    if (2 %in% ids) for (r in c(1, 5, 20)) {
        emit(2, paste0(r, "x"), c(reads = n * r))
        emit(2, paste0(r, "x"), c(zero = zero), TRUE)
    }
}

if (any(ids %in% c(4, 6))) {
    events <- table_file("events.csv")
    draws <- table_file("draws.csv")
    stopifnot(!anyDuplicated(events$fictional_id),
              !anyDuplicated(draws[c("fictional_id", "planned_day")]),
              all(draws$fictional_id %in% events$fictional_id))
    positive <- c("detected", "below_quantification", "quantified")
}

if (4 %in% ids) {
    keep <- draws$fictional_id == "P01" & draws$evaluable == 1 &
            draws$status %in% positive & !is.na(draws$actual_day)
    first <- if (any(keep)) min(draws$actual_day[keep]) else NA
    scan <- events$recurrence_day[events$fictional_id == "P01"]
    stopifnot(length(scan) == 1)
    emit(4, "P01", c(first_detection_day = first, scan_minus_detection_days = scan - first))
}

if (5 %in% ids) {
    cases <- v[["recurrences"]]
    se <- v[["sensitivity_percent"]]
    sp <- v[["specificity_percent"]]
    stopifnot(se >= 0, se <= 100, sp >= 0, sp <= 100)
    for (scenario in c("common", "rare", "incomplete")) {
        total <- v[[if (scenario == "rare") "total_rare" else "total_common"]]
        unknown <- if (scenario == "incomplete") v[["unresolved_negatives"]] else 0
        tp <- cases * se / 100
        fn <- cases - tp
        fp <- (total - cases) * (100 - sp) / 100
        tn <- total - cases - fp - unknown
        cells <- c(TP = tp, FP = fp, FN = fn, known_TN = tn, unknown = unknown)
        stopifnot(all(cells >= 0), all(cells == floor(cells)))
        emit(5, scenario, cells)
        # Unknown outcomes among negatives could all be events or all non-events.
        negatives <- tn + fn + unknown
        lo <- if (negatives) tn / negatives else NA
        hi <- if (negatives) (tn + unknown) / negatives else NA
        emit(5, scenario, c(PPV = if (tp + fp) tp / (tp + fp) else NA,
                            NPV = if (unknown) NA else lo, low_NPV = lo, high_NPV = hi), TRUE)
    }
}

if (6 %in% ids) for (day in c(30, 150)) {
    # The event table defines the denominator, including people without a draw.
    visits <- draws[draws$planned_day == day, ]
    rows <- merge(events, visits, by = "fictional_id", all.x = TRUE)
    relapse <- rows$recurrence_day
    death <- rows$death_day
    early <- !is.na(relapse) & relapse <= day & (is.na(death) | relapse <= death)
    died <- !early & !is.na(death) & death <= day
    lost <- !early & !died & rows$last_day < day
    eligible <- !(early | died | lost)
    evaluable <- eligible & !is.na(rows$actual_day) & rows$actual_day <= day & rows$evaluable == 1
    emit(6, paste0("day_", day),
         c(prior_recurrence = sum(early), prior_death = sum(died), lost = sum(lost),
           eligible = sum(eligible), evaluable = sum(evaluable),
           positive = sum(evaluable & rows$status %in% positive)))
}

if (8 %in% ids) for (design in c("strategy", "selected")) {
    entered <- v[["entered"]]
    evaluable <- v[["evaluable"]]
    detected <- v[["detected"]]
    pool <- if (design == "strategy") entered else detected
    arms <- v[paste0(design, c("_a", "_b"))]
    randomized <- sum(arms)
    counts <- c(entered, evaluable, detected, arms)
    stopifnot(all(counts >= 0), all(counts == floor(counts)), detected <= evaluable,
              evaluable <= entered, randomized <= pool)
    emit(8, design, c(unevaluable = entered - evaluable, undetected = evaluable - detected,
                      assignment_pool = pool, randomized = randomized,
                      unassigned_in_pool = pool - randomized, not_randomized = entered - randomized))
}
