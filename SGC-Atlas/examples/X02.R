# X02 | Simulated | Count people and specimens
# Add a second biopsy. How many people, primary sites and specimens does it add?
source("common.R")
x <- read_table("specimens")
first <- subset(x, phase != "Repeat biopsy at recurrence")
summarize <- function(z) {
    list(unique(z$person), setdiff(z$primary, "Unknown"),
         unique(z$person[z$primary == "Unknown"]))
}
stopifnot(identical(summarize(first), summarize(x)))
s <- lengths(summarize(first))
cat(sprintf("%d people, %d known sites, %d unknown, %d specimens -> %d specimens\n",
            s[1], s[2], s[3], nrow(first), nrow(x)))
