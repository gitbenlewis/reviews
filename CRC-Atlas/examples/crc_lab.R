# Reproduce six CRC Atlas exercises with the extracted CSV files.
args <- commandArgs(trailingOnly = FALSE)
script <- sub("^--file=", "", grep("^--file=", args, value = TRUE))
if (!file.exists(script)) script <- gsub("~+~", " ", script, fixed = TRUE)
folder <- file.path(dirname(dirname(normalizePath(script))), "output", "data")

read_rows <- function(name) {
    # The first column is id. Keep blank draws distinct from undetected results.
    read.csv(file.path(folder, paste0(name, ".csv")), row.names = 1, encoding = "UTF-8",
             colClasses = "character", stringsAsFactors = FALSE, na.strings = NULL)
}

emit <- function(exercise, group, measure, value, unit, numerator = "", denominator = "", detail = "") {
    cat(paste(paste0("e-ex-", exercise), group, measure, value, unit, numerator, denominator,
              detail, sep = "\t"), "\n", sep = "")
}

percent <- function(exercise, group, measure, n, total, detail = "") {
    stopifnot(total > 0, n >= 0, n <= total)
    emit(exercise, group, measure, sprintf("%.4f", 100 * n / total), "percent", n, total, detail)
}

screening <- function() {
    rows <- read_rows("screening")
    for (key in c("e-screen-100-80-95", "e-screen-1000-80-95")) {
        row <- rows[key, ]
        n <- as.integer(row$population)
        cases <- as.integer(row$cancers)
        group <- paste(cases, "cancers among", n)
        tp <- cases * as.integer(row$sensitivity) / 100
        tn <- (n - cases) * as.integer(row$specificity) / 100
        stopifnot(tp %% 1 == 0, tn %% 1 == 0)
        fp <- n - cases - tn
        emit("screening", group, "True positive", tp, "people")
        emit("screening", group, "False positive", fp, "people")
        emit("screening", group, "False negative", cases - tp, "people")
        emit("screening", group, "True negative", tn, "people")
        percent("screening", group, "Positive predictive value", tp, tp + fp)
    }
}

overlap <- function() {
    cohorts <- read_rows("cohorts")
    assays <- read_rows("availability")
    pairs <- read_rows("overlaps")
    for (key in c("g-tcga-coad", "g-tcga-read")) {
        study <- cohorts[key, "study"]
        total <- as.integer(cohorts[key, "size"])
        rna <- as.integer(assays[paste0(key, "-rna"), "available"])
        maf <- as.integer(assays[paste0(key, "-maf"), "available"])
        pair <- pairs[paste0(key, "-rna-maf"), ]
        either <- as.integer(pair$either)
        both <- rna + maf - either
        cells <- c("Both" = both, "RNA only" = rna - both,
                   "Masked mutations only" = maf - both, "Neither" = total - either)
        recorded <- as.integer(pair[c("both", "leftOnly", "rightOnly", "neither")])
        if (!all(cells >= 0 & cells == recorded)) stop("Assay counts do not reconcile for ", study)
        for (label in names(cells)) emit("overlap", study, label, cells[label], "GDC cases")
        percent("overlap", study, "Both among all cases", both, total,
                paste(rna, "+", maf, "-", either, "=", both))
    }
}

selection <- function() {
    group <- read_rows("strata")["g-msk-all", ]
    mutations <- read_rows("mutations")
    samples <- as.integer(group$samples)
    for (gene in c("KRAS", "TCF7L2")) {
        row <- mutations[paste0("g-msk-all-", gene, "-any"), ]
        missing <- as.integer(row$noSequence)
        omitted <- as.integer(row$offPanel)
        eligible <- samples - missing - omitted
        if (eligible != as.integer(row$eligible)) stop("Specimen counts do not reconcile for ", gene)
        emit("selection", gene, "No sequence", missing, "specimens")
        emit("selection", gene, "Gene outside panel", omitted, "specimens")
        emit("selection", gene, "Positive with unspecified origin",
             as.integer(row$originUnspecified), "specimens")
        percent("selection", gene, "Positive specimens", as.integer(row$positive), eligible,
                paste(samples, "-", missing, "-", omitted, "=", eligible, "eligible"))
        people <- as.integer(row$people)
        percent("selection", gene, "Positive people", as.integer(row$positivePeople), people,
                paste(people, "of", group$people, "people eligible"))
    }
}

mixture <- function() {
    markers <- read_rows("mixture")
    fields <- c("epithelial", "stromal", "immune")
    for (shares in list(c(60, 25, 15), c(30, 55, 15))) {
        group <- paste(shares, collapse = "/")
        for (key in sort(rownames(markers), method = "radix")) {
            row <- markers[key, ]
            parts <- as.numeric(row[fields]) * shares / 100
            stopifnot(all(is.finite(parts)))
            detail <- paste(fields, sprintf("%.2f", parts), collapse = " + ")
            emit("mixture", group, row$marker, sprintf("%.2f", sum(parts)), row$unit, detail = detail)
        }
    }
}

blood <- function() {
    rows <- read_rows("landmarks")
    rows <- rows[order(rows$code, method = "radix"), ]
    end <- as.integer(rows$observedThrough)
    event <- as.integer(rows$eventWeek)
    event[rows$eventWeek == ""] <- Inf
    stopifnot(!anyNA(end), !anyNA(event))
    tally <- function(group, measure, selected) {
        emit("blood", group, measure, sum(selected), "people",
             detail = paste(rows$code[selected], collapse = ","))
    }
    for (week in c(4, 12)) {
        label <- paste("Week", week)
        draw <- rows[[paste0("week", week)]]
        stopifnot(all(draw %in% c("Detected", "Undetected", "")))
        prior <- event <= week
        lost <- !prior & end < week
        missed <- !prior & !lost & draw == ""
        included <- !(prior | lost | missed)
        tally(label, "Recurrence by landmark", prior)
        tally(label, "Observation ended earlier", lost)
        tally(label, "Missing draw", missed)
        tally(label, "Included", included)
        for (result in c("Detected", "Undetected")) {
            group <- paste(label, result)
            selected <- included & draw == result
            tally(group, "Later recurrence", selected & event <= 52)
            tally(group, "Event-free through week 52", selected & event > 52 & end >= 52)
            tally(group, "Unknown at week 52", selected & event > 52 & end < 52)
        }
    }
}

response <- function() {
    rows <- read_rows("response")
    for (key in c("e-response-icr", "e-response-inv")) {
        row <- rows[key, ]
        group <- row$assessor
        if (row$positive == "" || row$eligible == "") stop(group, " needs explicit response counts")
        k <- as.numeric(row$positive)
        n <- as.numeric(row$eligible)
        treated <- as.numeric(row$treated)
        stopifnot(all(c(k, n, treated) %% 1 == 0), k >= 0, n > 0, k <= n, n <= treated)
        emit("response", group, "Treated", treated, "people", detail = row$cutoff)
        emit("response", group, "Outside assessment denominator", treated - n, "people")
        percent("response", group, "cCR12", k, n, row$role)
        bounds <- binom.test(k, n, conf.level = 0.95)$conf.int
        names(bounds) <- c("lower", "upper")
        for (side in names(bounds)) {
            label <- as.integer(row[[side]])
            bound <- 100 * bounds[side]
            agrees <- if (round(bound) == label) "yes" else "no"
            emit("response", group, paste("Exact 95% CI", side), sprintf("%.4f", bound),
                 "percent", detail = sprintf("Table 13 %d%% | rounded match %s", label, agrees))
        }
        if (row$noticeLower != "") {
            emit("response", group, "FDA notice lower", as.integer(row$noticeLower), "percent")
        }
    }
}

cat("exercise\tgroup\tmeasure\tvalue\tunit\tnumerator\tdenominator\tdetail\n")
screening()
overlap()
selection()
mixture()
blood()
response()
