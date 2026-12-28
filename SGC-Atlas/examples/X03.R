# X03 | Simulated | Trace the testing sequence
# Change the second RNA test. Which specimens have a conclusive result for a named fusion?
source("common.R")
x <- read_table("testing")
conclusive <- function(calls) {
    n <- sum(calls == "ETV6::NTRK3")
    sprintf("%d/%d confirmed", n, n + sum(calls == "Negative"))
}
cat(sprintf("%s -> %s, %d untested, %d unresolved\n",
            conclusive(x$rna), conclusive(x[["repeat"]]),
            sum(x[["repeat"]] == "Not tested"), sum(x[["repeat"]] == "Unresolved")))
