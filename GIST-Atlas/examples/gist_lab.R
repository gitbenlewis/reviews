# Read the local GIST summaries. Write tab-separated results to standard output.
args <- commandArgs(trailingOnly = FALSE)
script <- sub("^--file=", "", grep("^--file=", args, value = TRUE))
if (!file.exists(script)) script <- gsub("~+~", " ", script, fixed = TRUE)
here <- dirname(normalizePath(script))
data_dir <- if (file.exists(file.path(here, "counts.csv"))) here else file.path(dirname(here), "output", "data")

read_table <- function(name) {
    read.csv(file.path(data_dir, paste0(name, ".csv")), stringsAsFactors = FALSE,
             fileEncoding = "UTF-8-BOM", colClasses = "character")
}

report <- function(exercise, group, gene, measure, n, total) {
    stopifnot(n >= 0, n <= total)
    percent <- if (total > 0) sprintf("%.4f", 100 * n / total) else "NA"
    cat(paste(exercise, group, gene, measure, n, total, percent, sep = "\t"), "\n", sep = "")
}

cat("exercise\tgroup\tgene\tmeasure\tnumerator\tdenominator\tpercent\n")
counts <- read_table("counts")
for (i in seq_len(nrow(counts))) {
    row <- counts[i, ]
    group <- row$subsetId
    gene <- row$gene
    report("unit", group, gene, "tumors", as.integer(row$detected), as.integer(row$tested))
    report("unit", group, gene, "people", as.integer(row$peopleDetected), as.integer(row$peopleTested))

    # The original fractional code is kept in a separate field.
    exact <- as.integer(row$deepLoss)
    portal <- exact + as.integer(row$fractional)
    stopifnot(portal == as.integer(row$portalLoss))
    report("copy", group, gene, "source_minus_two", exact, as.integer(row$paired))
    report("copy", group, gene, "portal_minus_two", portal, as.integer(row$paired))
}

groups <- read_table("subsets")
for (i in seq_len(nrow(groups))) {
    row <- groups[i, ]
    total <- as.integer(row$jointlyTested)
    # Compute the union by subtracting the overlap from the two marginal counts.
    both <- as.integer(row$both)
    kit <- as.integer(row$kitOnly) + both
    pdgfra <- as.integer(row$pdgfraOnly) + both
    either <- kit + pdgfra - both
    stopifnot(either == total - as.integer(row$neither))
    report("joint", row$id, "KIT+PDGFRA", "either", either, total)
}

plasma <- read_table("plasma")
n <- setNames(as.integer(plasma$people), plasma$id)
for (base in c("analyzed", "detectable", "randomized")) {
    report("plasma", "INTRIGUE", "KIT", base, n["e-kit"], n[paste0("e-", base)])
}
report("plasma", "INTRIGUE", "all", "unavailable", n["e-randomized"] - n["e-analyzed"], n["e-randomized"])
