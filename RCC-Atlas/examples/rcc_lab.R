# Reproduce five RCC Atlas exercises from the extracted evidence tables.
args <- commandArgs(trailingOnly = FALSE)
script <- sub("^--file=", "", grep("^--file=", args, value = TRUE))
if (!file.exists(script)) script <- gsub("~+~", " ", script, fixed = TRUE)
folder <- file.path(dirname(dirname(normalizePath(script))), "output", "data")

read_rows <- function(name) {
    # Index by the first column (id). Preserve blank calls and literal gene symbols.
    read.csv(file.path(folder, paste0(name, ".csv")), row.names = 1, encoding = "UTF-8",
             colClasses = "character", na.strings = NULL, stringsAsFactors = FALSE)
}

emit <- function(exercise, group, measure, value, unit = "", numerator = "", denominator = "", detail = "") {
    cat(paste(exercise, group, measure, value, unit, numerator, denominator, detail, sep = "\t"),
        "\n", sep = "")
}

proportion <- function(exercise, group, measure, n, total) {
    stopifnot(total > 0, n >= 0, n <= total)
    fraction <- n / total
    emit(exercise, group, measure, sprintf("%.4f", 100 * fraction), "percent", n, total)
    fraction
}

eligibility <- function() {
    mutations <- read_rows("mutations")
    selected <- mutations[mutations$groupId == "g-hist-clear" & mutations$gene == "VHL", ]
    rownames(selected) <- selected$selection
    for (selection in c("maf", "joint")) {
        row <- selected[selection, ]
        eligible <- as.integer(row$eligible)
        included <- as.integer(row$included)
        listed <- as.integer(row$annotated)
        stopifnot(included <= eligible, eligible == as.integer(selected["maf", "eligible"]))
        proportion("e-eligibility", selection, "Listed VHL", listed, included)
        emit("e-eligibility", selection, "Unlisted", included - listed, "tumors")
        emit("e-eligibility", selection, "Excluded", eligible - included, "tumors")
    }
    labels <- c(included = "Tumors removed", annotated = "Listed events removed")
    for (key in names(labels)) {
        removed <- as.integer(selected["maf", key]) - as.integer(selected["joint", key])
        emit("e-eligibility", "maf to joint", labels[key], removed, "tumors")
    }
}

sampling_units <- function() {
    obs <- read_rows("observations")
    for (key in c("people", "tumors", "regions")) {
        row <- obs[paste0("g-ob-", key), ]
        emit("e-units", "Primary", row$measurement, row$count, row$unit)
    }
    regions <- as.integer(obs["g-ob-regions", "count"])
    tumors <- as.integer(obs["g-ob-tumors", "count"])
    emit("e-units", "Primary", "Mean sampling", sprintf("%.4f", regions / tumors),
         "regions per tumor", regions, tumors)
    for (key in c("g-ob-vhl", "g-ob-pathway")) {
        row <- obs[key, ]
        stopifnot(row$unit == "tumors", as.integer(row$eligible) == tumors)
        proportion("e-units", "Primary", row$measurement, as.integer(row$count), tumors)
    }
    extra <- as.integer(obs["g-ob-pathway", "count"]) - as.integer(obs["g-ob-vhl", "count"])
    emit("e-units", "Primary", "Added by the pathway definition", extra, "tumors")
    # The companion series reuses participants from the primary study.
    for (suffix in c("people", "primary", "pairs", "secondary")) {
        row <- obs[paste0("g-ob-matched-", suffix), ]
        label <- gsub("\u2013", "-", row$measurement, fixed = TRUE)
        emit("e-units", "Matched spread", label, row$count, row$unit)
    }
}

classify <- function(detected, absent, failed) {
    if (length(failed)) {
        if (length(detected) && length(absent)) return("Regional variation, exclusivity unresolved")
        return("Incomplete testing")
    }
    if (!length(detected)) return("No detections")
    if (!length(absent)) return("Shared across sampled regions")
    if (length(detected) == 1) return(paste("Private to", detected))
    "Shared by some regions"
}

branches <- function() {
    samples <- read_rows("sampling")
    regions <- sort(unique(samples$region), method = "radix")
    features <- sort(unique(samples$feature), method = "radix")
    for (feature in features) {
        rows <- samples[samples$feature == feature, ]
        stopifnot(!anyDuplicated(rows$region), setequal(rows$region, regions),
                  all(rows$call %in% c("1", "0", "")))
        calls <- rows$call[match(regions, rows$region)]
        sites <- list(Detected = regions[calls == "1"], "Assessed absent" = regions[calls == "0"],
                      Failed = regions[calls == ""])
        for (status in names(sites)) {
            emit("e-branches", feature, status, length(sites[[status]]), "regions",
                 detail = paste(sites[[status]], collapse = ","))
        }
        pattern <- classify(sites$Detected, sites[["Assessed absent"]], sites$Failed)
        emit("e-branches", feature, "Observed pattern", "", detail = pattern)
    }
    # Reveal the model only after all inferences from the observed tests.
    for (feature in features) {
        sites <- sort(samples$region[samples$feature == feature & samples$truth == "1"], method = "radix")
        emit("e-branches", feature, "Fictional truth", length(sites), "regions",
             detail = paste(sites, collapse = ","))
    }
}

summarize_pairs <- function() {
    genes <- read_rows("pairs")
    stopifnot(!anyDuplicated(genes$symbol))
    membership <- strsplit(genes$programs, " | ", fixed = TRUE)
    tissues <- c(tumorRho = "Tumor", normalRho = "Adjacent kidney")
    for (program in c("All genes", "Glycolysis", "Oxidative phosphorylation")) {
        selected <- if (program == "All genes") genes else {
            genes[vapply(membership, function(x) program %in% x, logical(1)), ]
        }
        emit("e-pairs", program, "Genes included", nrow(selected), "genes")
        for (field in names(tissues)) {
            coefficients <- as.numeric(selected[[field]])
            stopifnot(length(coefficients) > 0, all(abs(coefficients) <= 1))
            emit("e-pairs", program, tissues[field], sprintf("%.2f", median(coefficients)),
                 "median Spearman rho")
        }
    }
}

endpoints <- function() {
    trials <- read_rows("trials")
    fractions <- vapply(c("c-ls005-response", "c-ls005-control"), function(key) {
        arm <- trials[key, ]
        if (arm$positive == "" || arm$total == "") stop(key, " needs explicit response counts")
        proportion("e-endpoints", arm$regimen, arm$endpoint,
                   as.integer(arm$positive), as.integer(arm$total))
    }, numeric(1))
    difference <- 100 * (fractions[1] - fractions[2])
    emit("e-endpoints", "LITESPARK-005", "Belzutifan minus everolimus",
         sprintf("%.1f", difference), "percentage points")
}

emit("exercise", "group", "measure", "value", "unit", "numerator", "denominator", "detail")
eligibility()
sampling_units()
branches()
summarize_pairs()
endpoints()
