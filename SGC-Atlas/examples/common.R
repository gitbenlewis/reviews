# Run from the extracted examples directory. No packages are required.
read_table <- function(name) {
    read.csv(file.path("data", paste0(name, ".csv")), stringsAsFactors = FALSE,
             fileEncoding = "UTF-8", colClasses = "character", check.names = FALSE)
}

counts <- function() {
    x <- read_table("cohorts")
    setNames(as.integer(x$value), x$id)
}

pct <- function(n, d) {
    if (d == 0) return("undefined")
    sprintf("%.1f%%", 100 * n / d)
}
