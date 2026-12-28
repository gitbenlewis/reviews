# Use the path of the calling lab so Rscript can run it from any directory.
data_dir <- file.path(dirname(normalizePath(script)), "data")
table_for <- function(name) {
    read.csv(file.path(data_dir, paste0(name, ".csv")), stringsAsFactors = FALSE,
             fileEncoding = "UTF-8", check.names = FALSE)
}
values <- function() {
    records <- table_for("facts")
    setNames(records$value, records$id)
}
check <- function(key, result) {
    calcs <- table_for("calculations")
    row <- calcs[calcs$id == key, ]
    stopifnot(nrow(row) == 1, round(result, 1) == row$expected)
    cat(sprintf("%s\t%.1f\t%s\n", key, result, row$unit))
}
